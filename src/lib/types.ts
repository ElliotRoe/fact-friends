import type { Operation, Problem } from "$lib/quizProblems";
import type { ShadeId } from "$lib/shades";

// Everything a teacher has, kept in their own browser. There is no server: this
// is the record. See docs/adr/0003-student-data-lives-only-on-the-teachers-computer.md.
export type Account = {
  version: 1;
  settings: Settings;
  classes: ClassRoom[];
  students: Student[];
  quizzes: Quiz[];
  paths: LearningPath[];
  enrollments: Enrollment[];
  attempts: Attempt[];
};

export type Settings = {
  // Whether a quiz can be handed in with blanks.
  allowIncompleteAnswers: boolean;
  // Set once first-time setup is finished, so it is never shown again.
  setupDone: boolean;
  lastBackupAt: string | null;
  // Six digits students type to join a session. It stays the same from day
  // to day until the teacher asks for a new one. See docs/adr/0006.
  sessionCode: string;
  joiningRule: JoiningRule;
};

// What happens when a student types a name that isn't on any class list.
// class-lists: they're turned away. ask: the teacher adds them or turns them
// away. anyone: they're added straight away.
export type JoiningRule = "class-lists" | "ask" | "anyone";

// A class is a roster: a name and the students on it.
export type ClassRoom = {
  id: string;
  name: string;
  createdAt: string;
};

export type Student = {
  id: string;
  // "" for New students: added during a session and not yet in a class.
  classId: string;
  name: string;
  // The name squashed to lowercase letters, so "Maya R." and "maya r" match.
  loginName: string;
  // Accommodations follow the student into every quiz they sit.
  extraTimeMinutes: number;
};

export type Quiz = {
  id: string;
  // Marks one of the ready-made quizzes ("multiplication:3"), or "".
  starter: string;
  title: string;
  problems: Problem[];
  timeLimitSeconds: number;
  showScore: boolean;
  passMessage: string;
  icon: string;
  shade: ShadeId | "";
};

// A learning path belongs to the teacher, not a class: see
// docs/adr/0005-learning-paths-belong-to-the-teacher.md.
export type LearningPath = {
  id: string;
  starter: string;
  name: string;
  description: string;
  passPercentage: number;
  // Students meet the questions one at a time rather than as a sheet.
  oneAtATime: boolean;
  // Students get their wrong answers back to study after a quiz.
  showAnswers: boolean;
  // Attempts unlock automatically without a teacher release.
  selfPaced: boolean;
  icon: string;
  shade: ShadeId | "";
  // In order. A step has its own id so a student's place survives reordering.
  steps: Step[];
};

export type Step = { id: string; quizId: string };

export type Enrollment = {
  id: string;
  pathId: string;
  studentId: string;
  stepId: string;
  status: "active" | "completed";
  // The student may sit their current step now.
  released: boolean;
};

// One question as the student answered it. Each records its own operator, so
// editing the quiz afterwards never rewrites what the student was asked.
export type Response = { top: number; bottom: number; op: Operation; answer: string; correct: boolean };

export type Attempt = {
  id: string;
  studentId: string;
  pathId: string;
  stepId: string;
  quizId: string;
  // Kept with the attempt so history still reads right after the quiz is
  // renamed or deleted.
  quizTitle: string;
  correct: number;
  total: number;
  passed: boolean;
  leveledUp: boolean;
  completedAt: string;
  secondsRemaining: number;
  responses: Response[];
};
