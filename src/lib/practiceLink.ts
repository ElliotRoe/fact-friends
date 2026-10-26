import { operations, readProblems, type Operation, type Problem } from "$lib/quizProblems";
import { MAX_TIME_LIMIT_SECONDS } from "$lib/timeLimit";
import type { Quiz } from "$lib/types";

// A practice link carries the whole quiz after the # in the link, so it works
// without the teacher's computer and nothing about the quiz or the student is
// ever sent anywhere. See docs/adr/0004.

export type PracticeQuiz = {
  title: string;
  problems: Problem[];
  timeLimitSeconds: number;
  passMessage: string;
  oneAtATime: boolean;
  showAnswers: boolean;
};

// Questions travel as "7x8 12/3 4+5 9-2", which keeps a long quiz's link short.
const symbols: Record<Operation, string> = { multiplication: "x", division: "/", addition: "+", subtraction: "-" };

function writeProblems(problems: Problem[]): string {
  return problems.map((problem) => `${problem.top}${symbols[problem.op]}${problem.bottom}`).join(" ");
}

function readQuestions(text: unknown): Problem[] {
  if (typeof text !== "string") return [];
  const parsed = text.split(" ").map((token) => {
    const match = /^(\d+)([x/+-])(\d+)$/.exec(token);
    const op = operations.find((each) => symbols[each] === match?.[2]);
    return match && op ? { op, top: Number(match[1]), bottom: Number(match[3]) } : null;
  });
  return readProblems(parsed.filter(Boolean));
}

// Deflate, then base64 that is safe in a link.
async function squeeze(text: string): Promise<string> {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

async function unsqueeze(packed: string): Promise<string> {
  const binary = atob(packed.replaceAll("-", "+").replaceAll("_", "/"));
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Response(stream).text();
}

export async function practiceLink(quiz: Quiz, options: { oneAtATime: boolean; showAnswers: boolean }): Promise<string> {
  const packed = await squeeze(
    JSON.stringify({
      v: 1,
      t: quiz.title,
      q: writeProblems(quiz.problems),
      s: quiz.timeLimitSeconds,
      m: quiz.passMessage,
      o: options.oneAtATime ? 1 : 0,
      a: options.showAnswers ? 1 : 0,
    }),
  );
  return `${window.location.origin}/practice#${packed}`;
}

// The quiz a practice link carries, or null when the link is cut short or damaged.
export async function readPracticeLink(hash: string): Promise<PracticeQuiz | null> {
  try {
    const raw = JSON.parse(await unsqueeze(hash.replace(/^#/, "")));
    const problems = readQuestions(raw.q);
    if (raw.v !== 1 || !problems.length) return null;
    return {
      title: String(raw.t || "Practice quiz").slice(0, 120),
      problems,
      timeLimitSeconds: Math.min(MAX_TIME_LIMIT_SECONDS, Math.max(0, Number(raw.s) || 0)),
      passMessage: String(raw.m || "Great work! You finished this quiz.").slice(0, 120),
      oneAtATime: raw.o === 1,
      showAnswers: raw.a === 1,
    };
  } catch {
    return null;
  }
}
