import { change, newId } from "$lib/account";
import type { Attempt, Response } from "$lib/types";

// Students' places on learning paths, and the attempts that move them along.

// Put students on paths, starting at the first step. Pairs that already exist
// are left alone, so assigning twice never resets anybody's progress.
export function enroll(studentIds: string[], pathIds: string[]): { assigned: number; skipped: number } {
  return change((data) => {
    let assigned = 0;
    let skipped = 0;
    for (const pathId of pathIds) {
      const path = data.paths.find((held) => held.id === pathId);
      if (!path?.steps.length) continue;
      for (const studentId of studentIds) {
        if (data.enrollments.some((held) => held.pathId === pathId && held.studentId === studentId)) {
          skipped++;
          continue;
        }
        data.enrollments.push({ id: newId(), pathId, studentId, stepId: path.steps[0].id, status: "active", released: path.selfPaced });
        assigned++;
      }
    }
    return { assigned, skipped };
  });
}

export function unenroll(enrollmentId: string) {
  change((data) => {
    data.enrollments = data.enrollments.filter((enrollment) => enrollment.id !== enrollmentId);
  });
}

// Grant one attempt at the step each of these students is on.
export function release(enrollmentIds: string[]) {
  change((data) => {
    for (const enrollment of data.enrollments) {
      if (enrollmentIds.includes(enrollment.id) && enrollment.status === "active") enrollment.released = true;
    }
  });
}

// Send students to one step of a path: the one never on it gets a place there,
// the one partway along jumps to it, and the one who had finished is made
// active again. Moving grants the release. Steps passed over are simply never
// sat, and no attempt already in their history is removed.
export function moveToStep(studentIds: string[], pathId: string, stepId: string): number {
  return change((data) => {
    for (const studentId of studentIds) {
      const enrollment = data.enrollments.find((held) => held.pathId === pathId && held.studentId === studentId);
      if (enrollment) Object.assign(enrollment, { stepId, status: "active", released: true });
      else data.enrollments.push({ id: newId(), pathId, studentId, stepId, status: "active", released: true });
    }
    return studentIds.length;
  });
}

export type FinishedQuiz = {
  // Made by the student's device, so a result sent twice is recorded once.
  id: string;
  studentId: string;
  pathId: string;
  stepId: string;
  correct: number;
  total: number;
  completedAt: string;
  secondsRemaining: number;
  responses: Response[];
};

export type Outcome = { passed: boolean; leveledUp: boolean; finishedPath: boolean; nextQuizTitle: string };

// Record a finished quiz. Reaching the pass mark moves the student to the next
// step; falling short is recorded but changes nothing, so they stay put. A
// result for a step the student is no longer on goes into their history
// without moving them.
export function recordAttempt(finished: FinishedQuiz): Outcome {
  return change((data) => {
    const path = data.paths.find((held) => held.id === finished.pathId);
    const enrollment = data.enrollments.find((held) => held.pathId === finished.pathId && held.studentId === finished.studentId);
    const index = path ? path.steps.findIndex((step) => step.id === finished.stepId) : -1;
    const step = path?.steps[index];
    const percentage = finished.total ? Math.round((finished.correct / finished.total) * 100) : 0;
    const passed = finished.total > 0 && percentage >= (path?.passPercentage ?? 80);
    const current = Boolean(enrollment && enrollment.status === "active" && enrollment.stepId === finished.stepId);
    const nextStep = passed && current && path ? path.steps[index + 1] : undefined;
    const outcome: Outcome = {
      passed,
      leveledUp: Boolean(nextStep),
      finishedPath: passed && current && !nextStep,
      nextQuizTitle: data.quizzes.find((quiz) => quiz.id === nextStep?.quizId)?.title ?? "",
    };
    if (data.attempts.some((attempt) => attempt.id === finished.id)) return outcome;

    const attempt: Attempt = {
      ...finished,
      quizId: step?.quizId ?? "",
      quizTitle: data.quizzes.find((quiz) => quiz.id === step?.quizId)?.title ?? "Quiz",
      passed,
      leveledUp: outcome.leveledUp,
    };
    data.attempts.push(attempt);

    if (enrollment && current && path) {
      // Teacher-paced paths use up their release with each attempt; self-paced
      // ones make the retry or next step available straight away.
      enrollment.released = path.selfPaced && !outcome.finishedPath;
      if (nextStep) enrollment.stepId = nextStep.id;
      if (outcome.finishedPath) enrollment.status = "completed";
    }
    return outcome;
  });
}
