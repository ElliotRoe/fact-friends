// One-time export for teachers leaving the old hosted Fact Friends.
//
// Reads a copy of the old PocketBase database and writes one backup file per
// teacher, in the same format Settings → Restore a backup reads. Each teacher
// is sent their own file and restores it in the new version. See docs/adr/0003.
//
//   bun scripts/export-teacher-backups.ts path/to/pb_data/data.db out-folder
//
// Work on a copy of data.db, never the live file. The output holds students'
// names and work, so treat the folder as private and delete it once every
// teacher has their file.
import { Database } from "bun:sqlite";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readProblems } from "../src/lib/quizProblems.ts";
import { resolveTimeLimitSeconds } from "../src/lib/timeLimit.ts";
import type { Account, Attempt, ClassRoom, Enrollment, LearningPath, Quiz, Response, Student } from "../src/lib/types.ts";

type Row = Record<string, unknown>;

const [databasePath, outFolder] = process.argv.slice(2);
if (!databasePath || !outFolder) {
  console.error("Usage: bun scripts/export-teacher-backups.ts path/to/data.db out-folder");
  process.exit(1);
}

const db = new Database(databasePath, { readonly: true });
const rows = (table: string): Row[] => db.query(`SELECT * FROM ${table}`).all() as Row[];
const text = (value: unknown) => (typeof value === "string" ? value : "");
const bool = (value: unknown) => value === 1 || value === true || value === "1" || value === "true";
const json = (value: unknown): Row => {
  if (value && typeof value === "object") return value as Row;
  try {
    return (JSON.parse(text(value) || "{}") ?? {}) as Row;
  } catch {
    return {};
  }
};
// PocketBase writes dates as "2026-08-04 14:30:00.000Z".
const isoDate = (value: unknown) => {
  const when = new Date(text(value).replace(" ", "T"));
  return Number.isNaN(when.getTime()) ? new Date().toISOString() : when.toISOString();
};
const shades = ["purple", "blue", "orange", "pink"] as const;
const shadeOf = (value: unknown): Quiz["shade"] => (shades.includes(value as (typeof shades)[number]) ? (value as Quiz["shade"]) : "");
// Paths made before colors could be picked took their color from their operation.
const operationShade: Record<string, Quiz["shade"]> = { multiplication: "purple", division: "blue", addition: "orange", subtraction: "pink" };

const teachers = rows("teachers");
const classes = rows("classes");
const students = rows("students");
const quizzes = rows("quizzes");
const progressions = rows("progressions");
const steps = rows("progression_steps");
const enrollments = rows("progression_enrollments");
const attempts = rows("quiz_attempts");

mkdirSync(outFolder, { recursive: true });
const savedAt = new Date().toISOString();

for (const teacher of teachers) {
  const teacherId = text(teacher.id);
  const myClasses = classes.filter((row) => row.teacher === teacherId).sort((a, b) => text(a.created).localeCompare(text(b.created)));
  const classIds = new Set(myClasses.map((row) => text(row.id)));
  const myStudents = students.filter((row) => classIds.has(text(row.class)));
  const studentIds = new Set(myStudents.map((row) => text(row.id)));

  // Each class used to have its own code and sign-up rule. Now there is one
  // session for the teacher (ADR 0006): it takes the first class's code, so
  // links already handed out for that class keep working.
  const firstClass = myClasses[0];
  const account: Account = {
    version: 1,
    settings: {
      allowIncompleteAnswers: bool(teacher.allowIncompleteAnswers),
      setupDone: true,
      lastBackupAt: savedAt,
      sessionCode: firstClass ? text(firstClass.classCode).padStart(6, "0") : String(Math.floor(100000 + Math.random() * 900000)),
      joiningRule: firstClass && json(firstClass.levelFormats).signupMode === "closed" ? "class-lists" : "ask",
    },
    classes: myClasses.map((row): ClassRoom => ({
      id: text(row.id),
      name: text(row.name) || "Class",
      createdAt: isoDate(row.created),
    })),
    students: myStudents.map((row): Student => ({
      id: text(row.id),
      classId: text(row.class),
      name: text(row.name),
      loginName: text(row.loginName) || text(row.name).toLowerCase().replace(/[^a-z]/g, ""),
      extraTimeMinutes: Math.min(60, Math.max(0, Math.round(Number(json(row.accommodations).extraTimeMinutes)) || 0)),
    })),
    quizzes: quizzes
      .filter((row) => row.teacher === teacherId)
      .map((row): Quiz => {
        const data = json(row.data);
        return {
          id: text(row.id),
          starter: text(row.starter),
          title: text(data.title) || "Quiz",
          problems: readProblems(data.problems),
          timeLimitSeconds: resolveTimeLimitSeconds(data),
          showScore: data.showScore !== false,
          passMessage: text(data.passMessage) || "Great work! You finished this quiz.",
          icon: text(data.icon),
          shade: shadeOf(data.shade),
        };
      }),
    paths: [],
    enrollments: [],
    attempts: [],
  };

  // Paths used to belong to one class, so a teacher with four classes often
  // has four copies of the same path. Copies with the same name, settings and
  // quizzes become one teacher path (ADR 0005); any that differ stay apart.
  // A quiz given out on its own was a hidden one-step path: those are now
  // practice links (ADR 0004), so they aren't brought across.
  const stepIdFor = new Map<string, string>();
  const pathIdFor = new Map<string, string>();
  const samePath = new Map<string, LearningPath>();
  for (const row of progressions.filter((held) => classIds.has(text(held.class)) && !bool(held.standalone))) {
    const ordered = steps.filter((step) => step.progression === row.id).sort((a, b) => Number(a.position) - Number(b.position));
    const path: LearningPath = {
      id: text(row.id),
      starter: "",
      name: text(row.name) || "Learning path",
      description: text(row.description),
      passPercentage: Math.min(100, Math.max(1, Number(row.passPercentage) || 80)),
      oneAtATime: bool(row.oneAtATime),
      showAnswers: bool(row.showAnswers),
      selfPaced: bool(row.selfPaced),
      icon: text(row.icon),
      shade: shadeOf(row.shade) || operationShade[text(row.operation)] || "",
      steps: ordered.map((step) => ({ id: text(step.id), quizId: text(step.quiz) })),
    };
    const { id: _id, steps: pathSteps, ...settings } = path;
    const key = JSON.stringify([settings, pathSteps.map((step) => step.quizId)]);
    const survivor = samePath.get(key);
    if (survivor) {
      pathIdFor.set(path.id, survivor.id);
      pathSteps.forEach((step, index) => stepIdFor.set(step.id, survivor.steps[index].id));
      continue;
    }
    samePath.set(key, path);
    pathIdFor.set(path.id, path.id);
    for (const step of pathSteps) stepIdFor.set(step.id, step.id);
    account.paths.push(path);
  }

  for (const row of enrollments.filter((held) => studentIds.has(text(held.student)) && pathIdFor.has(text(held.progression)))) {
    const pathId = pathIdFor.get(text(row.progression)) ?? "";
    const path = account.paths.find((held) => held.id === pathId);
    const stepId = stepIdFor.get(text(row.currentStep)) ?? path?.steps[0]?.id;
    if (!stepId) continue;
    const enrollment: Enrollment = {
      id: text(row.id),
      pathId,
      studentId: text(row.student),
      stepId,
      status: row.status === "completed" ? "completed" : "active",
      released: bool(row.released),
    };
    account.enrollments.push(enrollment);
  }

  const enrollmentPath = new Map(enrollments.map((row) => [text(row.id), text(row.progression)]));
  const quizTitle = new Map(account.quizzes.map((quiz) => [quiz.id, quiz.title]));
  account.attempts = attempts
    .filter((row) => studentIds.has(text(row.student)))
    .map((row): Attempt => ({
      id: text(row.id),
      studentId: text(row.student),
      pathId: pathIdFor.get(enrollmentPath.get(text(row.progressionEnrollment)) ?? "") ?? "",
      stepId: stepIdFor.get(text(row.progressionStep)) ?? "",
      quizId: text(row.quiz),
      quizTitle: quizTitle.get(text(row.quiz)) ?? "Quiz",
      correct: Number(row.correct) || 0,
      total: Number(row.total) || 0,
      passed: bool(row.passed),
      leveledUp: bool(row.leveledUp),
      completedAt: isoDate(row.completedAt),
      secondsRemaining: Number(row.secondsRemaining) || 0,
      responses: (JSON.parse(text(row.responses) || "[]") as Response[]).map((response) => ({ ...response, op: response.op ?? "multiplication" })),
    }));

  const backup = { app: "fact-friends", kind: "backup", version: 1, savedAt, account };
  const fileName = `${text(teacher.email).toLowerCase().replace(/[^a-z0-9]+/g, "-") || teacherId}.json`;
  writeFileSync(join(outFolder, fileName), JSON.stringify(backup, null, 2));
  console.log(
    `${fileName}: ${account.classes.length} classes, ${account.students.length} students, ${account.quizzes.length} quizzes, ${account.paths.length} paths, ${account.attempts.length} attempts`,
  );
}
