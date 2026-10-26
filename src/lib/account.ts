import { get, writable } from "svelte/store";
import type { Account, ClassRoom, Enrollment, LearningPath, Quiz, Student } from "$lib/types";
import { starterLibrary } from "$lib/starterPaths";

// The teacher's whole Account, kept in this browser's local storage. There is
// no server: this object is the record. Every change goes through `change`,
// which saves straight away. See docs/adr/0003.
const storageKey = "fact-friends.account";

export function newId(): string {
  return crypto.randomUUID().replaceAll("-", "").slice(0, 15);
}

export function now(): string {
  return new Date().toISOString();
}

export function freshSessionCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

// A brand-new teacher starts with the ready-made paths and their quizzes
// already in their library.
export function blankAccount(): Account {
  const { quizzes, paths } = starterLibrary();
  return {
    version: 1,
    settings: { allowIncompleteAnswers: false, setupDone: false, lastBackupAt: null, sessionCode: freshSessionCode(), joiningRule: "ask" },
    classes: [],
    students: [],
    quizzes,
    paths,
    enrollments: [],
    attempts: [],
  };
}

// Saved data from before sessions had each class live on its own code, with
// its own sign-up rule. The first class's code becomes the session code, so
// links already handed out for it keep working. See docs/adr/0006.
type OlderClass = { classCode?: string; signupMode?: "open" | "closed" };

export function upgradeAccount(saved: Partial<Account>): Account {
  const blank = blankAccount();
  const next = { ...blank, ...saved, settings: { ...blank.settings, ...saved.settings } } as Account;
  const first = (saved.classes?.[0] ?? {}) as OlderClass;
  if (!saved.settings?.sessionCode && first.classCode) next.settings.sessionCode = first.classCode;
  if (!saved.settings?.joiningRule && first.signupMode) next.settings.joiningRule = first.signupMode === "closed" ? "class-lists" : "ask";
  next.classes = next.classes.map(({ id, name, createdAt }) => ({ id, name, createdAt }));
  return next;
}

function load(): Account {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) return upgradeAccount(JSON.parse(saved));
  } catch {
    // Storage blocked or unreadable: start empty rather than not at all.
  }
  return blankAccount();
}

const browser = typeof window !== "undefined";

export const account = writable<Account>(browser ? load() : blankAccount());

// Every change to the Account comes through here: it runs on the live object,
// then the whole thing is saved.
export function change<T>(edit: (account: Account) => T): T {
  const current = get(account);
  const result = edit(current);
  account.set(current);
  try {
    localStorage.setItem(storageKey, JSON.stringify(current));
  } catch {
    // Storage full or blocked. The change still shows; a backup is the way out.
  }
  return result;
}

// Replaces everything, as restoring a backup does.
export function replaceAccount(next: Account) {
  change((current) => {
    for (const key of Object.keys(current)) delete current[key as keyof Account];
    Object.assign(current, next);
  });
}

// Teachers often have Fact Friends open in more than one tab. Each save writes
// the whole Account, so a tab working from an old copy would undo the others'
// changes. When another tab saves, this one takes its copy straight away.
if (browser) {
  window.addEventListener("storage", (event) => {
    if (event.key === storageKey && event.newValue !== null) account.set(load());
  });
}

// Lookups. Each takes the Account so pages can call them inside `$:`.

export function findClass(data: Account, id: string | undefined): ClassRoom | undefined {
  return data.classes.find((classRoom) => classRoom.id === id);
}

export function findStudent(data: Account, id: string | undefined): Student | undefined {
  return data.students.find((student) => student.id === id);
}

export function findQuiz(data: Account, id: string | undefined): Quiz | undefined {
  return data.quizzes.find((quiz) => quiz.id === id);
}

export function findPath(data: Account, id: string | undefined): LearningPath | undefined {
  return data.paths.find((path) => path.id === id);
}

// Students not yet in a class have classId "", and pages reach them at this
// address in place of a class id.
export const newStudentsId = "new-students";

export function classNameOf(data: Account, classId: string): string {
  return classId ? (findClass(data, classId)?.name ?? "") : "New students";
}

export function studentsIn(data: Account, classId: string): Student[] {
  return data.students.filter((student) => student.classId === classId).sort((a, b) => a.name.localeCompare(b.name));
}

// Where a student is on a path: their step's 1-based position, and its quiz.
export function placeOf(data: Account, enrollment: Enrollment) {
  const path = findPath(data, enrollment.pathId);
  const index = path ? Math.max(0, path.steps.findIndex((step) => step.id === enrollment.stepId)) : 0;
  const step = path?.steps[index];
  return { path, step, position: index + 1, totalSteps: path?.steps.length ?? 0, quiz: findQuiz(data, step?.quizId) };
}

export function loginName(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z]/g, "");
}
