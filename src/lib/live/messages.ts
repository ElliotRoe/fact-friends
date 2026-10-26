import type { Problem } from "$lib/quizProblems";
import type { FinishedQuiz, Outcome } from "$lib/progress";

// What a student's device and the teacher's computer say to each other during a
// session. The teacher's computer is the only record; a student's device
// only ever holds the work in front of it. See docs/adr/0003.

// One learning path a student is on, with everything their device needs to
// show the quiz for their current step.
export type Work = {
  pathId: string;
  pathName: string;
  icon: string;
  shade: string;
  stepId: string;
  position: number;
  totalSteps: number;
  status: "active" | "completed";
  // The student may sit their current step now.
  released: boolean;
  passPercentage: number;
  oneAtATime: boolean;
  showAnswers: boolean;
  quiz: { title: string; problems: Problem[]; timeLimitSeconds: number; showScore: boolean; passMessage: string };
};

export type ToTeacher =
  // `studentId` is set when this device already knows who it is, so a student
  // who comes back does not have to type their name again.
  | { type: "hello"; name: string; studentId?: string }
  // Finished quizzes, including any saved on this device while the teacher's
  // computer couldn't be reached. Each has its own id, so one sent twice is
  // recorded once.
  | { type: "results"; results: FinishedQuiz[] }
  // The student opened a quiz, or left it, so the teacher's board can say so.
  | { type: "quiz"; taking: boolean }
  | { type: "ping" };

export type ToStudent =
  | {
      type: "welcome";
      studentId: string;
      studentName: string;
      className: string;
      extraTimeMinutes: number;
      allowIncompleteAnswers: boolean;
      work: Work[];
    }
  // The name wasn't on any class list, and the teacher is deciding what to do.
  | { type: "asking-teacher" }
  // The name is on more than one class list. The student picks theirs, and
  // says hello again with that student's id.
  | { type: "which-class"; choices: { studentId: string; className: string }[] }
  | { type: "turned-away"; message: string }
  | { type: "recorded"; outcomes: Record<string, Outcome> }
  | { type: "ping" };
