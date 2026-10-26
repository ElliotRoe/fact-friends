import { answerFor, symbolFor, type Problem } from "$lib/quizProblems";
import type { Response } from "$lib/types";

// Mark a handed-in sheet. Each response keeps its own operator, so the record
// still reads correctly even if the quiz is edited afterwards.
export function markAnswers(problems: Problem[], answers: string[]): { correct: number; total: number; responses: Response[] } {
  const responses = problems.map((problem, index): Response => {
    const typed = String(answers[index] ?? "").replace(/\D/g, "");
    return { top: problem.top, bottom: problem.bottom, op: problem.op, answer: typed, correct: typed !== "" && Number(typed) === answerFor(problem) };
  });
  return { correct: responses.filter((response) => response.correct).length, total: problems.length, responses };
}

// What to study: the questions missed, with the right answer beside what was written.
export function missedQuestions(responses: Response[]) {
  return responses
    .filter((response) => !response.correct)
    .map((response) => ({ top: response.top, bottom: response.bottom, symbol: symbolFor(response.op), answer: response.answer, correctAnswer: answerFor(response) }));
}
