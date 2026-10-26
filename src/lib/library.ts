import { change, newId } from "$lib/account";
import { appearanceOf } from "$lib/appearance";
import type { ProgressionRecord, QuizRecord } from "$lib/exportRecord";
import type { Account, LearningPath, Quiz } from "$lib/types";

// The teacher's quizzes and learning paths. Both belong to the teacher, not to
// a class, so an edit reaches every class using them. See docs/adr/0001 and 0005.

export type QuizFields = Omit<Quiz, "id" | "starter">;
export type PathFields = Omit<LearningPath, "id" | "starter" | "steps">;

function quizFrom(fields: QuizRecord | QuizFields): QuizFields {
  return {
    title: fields.title,
    problems: fields.problems,
    timeLimitSeconds: fields.timeLimitSeconds,
    showScore: fields.showScore,
    passMessage: fields.passMessage,
    ...appearanceOf(fields),
  };
}

export function createQuiz(fields: QuizRecord | QuizFields): string {
  return change((data) => {
    const id = newId();
    data.quizzes.push({ id, starter: "", ...quizFrom(fields) });
    return id;
  });
}

export function updateQuiz(quizId: string, fields: QuizFields) {
  change((data) => {
    const quiz = data.quizzes.find((held) => held.id === quizId);
    if (quiz) Object.assign(quiz, quizFrom(fields));
  });
}

// A plain, independent copy with no link back to the original.
export function duplicateQuiz(quizId: string): string {
  return change((data) => {
    const original = data.quizzes.find((held) => held.id === quizId);
    if (!original) return "";
    const copy: Quiz = { ...structuredClone(original), id: newId(), starter: "", title: `${original.title} (copy)` };
    data.quizzes.push(copy);
    return copy.id;
  });
}

// Deleting a quiz takes it out of every path using it. Attempts already sat on
// it stay in students' history, which keeps the quiz's title.
export function deleteQuiz(quizId: string) {
  change((data) => {
    for (const path of data.paths) {
      if (path.steps.some((step) => step.quizId === quizId)) setSteps(data, path, path.steps.filter((step) => step.quizId !== quizId).map((step) => step.quizId));
    }
    data.quizzes = data.quizzes.filter((quiz) => quiz.id !== quizId);
  });
}

// Lay a path's steps out as these quizzes, in this order. A quiz staying in the
// path keeps its step, so everyone on it stays on the same quiz however the
// path is reordered. Students on a step that was removed move to the step now
// in its place; past attempts stay in their history.
function setSteps(data: Account, path: LearningPath, quizIds: string[]) {
  const before = path.steps;
  path.steps = quizIds.map((quizId) => before.find((step) => step.quizId === quizId) ?? { id: newId(), quizId });
  const kept = new Set(path.steps.map((step) => step.id));
  for (const enrollment of data.enrollments) {
    if (enrollment.pathId !== path.id || kept.has(enrollment.stepId)) continue;
    // The first surviving step that came after the removed one, or the last step.
    const removedAt = before.findIndex((step) => step.id === enrollment.stepId);
    const next = before.slice(removedAt + 1).find((step) => kept.has(step.id)) ?? path.steps[path.steps.length - 1];
    if (next) enrollment.stepId = next.id;
  }
}

function pathFrom(fields: PathFields): PathFields {
  return {
    name: fields.name.trim(),
    description: fields.description.trim(),
    passPercentage: Math.min(100, Math.max(1, Math.round(fields.passPercentage) || 80)),
    oneAtATime: fields.oneAtATime,
    showAnswers: fields.showAnswers,
    selfPaced: fields.selfPaced,
    ...appearanceOf(fields),
  };
}

export function createPath(fields: PathFields, quizIds: string[]): string {
  return change((data) => {
    const path: LearningPath = { id: newId(), starter: "", ...pathFrom(fields), steps: [] };
    setSteps(data, path, quizIds);
    data.paths.push(path);
    return path.id;
  });
}

export function updatePath(pathId: string, fields: PathFields, quizIds: string[]) {
  change((data) => {
    const path = data.paths.find((held) => held.id === pathId);
    if (!path) return;
    Object.assign(path, pathFrom(fields));
    setSteps(data, path, quizIds);
    // Turning on self-paced should help students already waiting, not only
    // students put on the path after this change.
    if (path.selfPaced) {
      for (const enrollment of data.enrollments) if (enrollment.pathId === pathId && enrollment.status === "active") enrollment.released = true;
    }
  });
}

// Deleting a path takes every student's place on it, and their attempts on it,
// but never a quiz.
export function deletePath(pathId: string) {
  change((data) => {
    data.paths = data.paths.filter((path) => path.id !== pathId);
    data.enrollments = data.enrollments.filter((enrollment) => enrollment.pathId !== pathId);
    data.attempts = data.attempts.filter((attempt) => attempt.pathId !== pathId);
  });
}

// An imported path brings its own quizzes, which join the library as new ones.
export function importPath(record: ProgressionRecord): string {
  const quizIds = record.quizzes.map((quiz) => createQuiz(quiz));
  return createPath({ ...record, icon: record.icon ?? "", shade: record.shade ?? "" }, quizIds);
}

// Where an edit reaches: the classes with students on paths using this quiz.
export function quizReach(data: Account, quizId: string) {
  const paths = data.paths.filter((path) => path.steps.some((step) => step.quizId === quizId));
  return { paths: paths.length, classes: classesOnPaths(data, paths.map((path) => path.id)) };
}

// The names of the classes with at least one student on any of these paths.
export function classesOnPaths(data: Account, pathIds: string[]): string[] {
  const studentIds = new Set(data.enrollments.filter((enrollment) => pathIds.includes(enrollment.pathId)).map((enrollment) => enrollment.studentId));
  const classIds = new Set(data.students.filter((student) => studentIds.has(student.id)).map((student) => student.classId));
  return data.classes.filter((classRoom) => classIds.has(classRoom.id)).map((classRoom) => classRoom.name).sort((a, b) => a.localeCompare(b));
}

export function setPathAppearance(pathId: string, icon: string, shade: string) {
  change((data) => {
    const path = data.paths.find((held) => held.id === pathId);
    if (path) Object.assign(path, appearanceOf({ icon, shade }));
  });
}
