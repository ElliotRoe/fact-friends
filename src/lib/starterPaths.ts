import addition from "../../addition-0-to-12-progression.json";
import subtraction from "../../subtraction-0-to-12-progression.json";
import multiplication from "../../multiplication-0-to-12-progression.json";
import division from "../../division-1-to-12-progression.json";
import { readProgressionRecord } from "$lib/exportRecord";
import type { ShadeId } from "$lib/shades";
import type { LearningPath, Quiz } from "$lib/types";

const files = { multiplication, division, addition, subtraction };
type StarterPath = keyof typeof files;

// Each ready-made path keeps the colour its operation has always had.
const shadeOf: Record<StarterPath, ShadeId> = { multiplication: "purple", division: "blue", addition: "orange", subtraction: "pink" };

function id(): string {
  return crypto.randomUUID().replaceAll("-", "").slice(0, 15);
}

// Every new teacher's library holds the four ready-made paths, each built from
// ready-made quizzes marked with where they came from ("multiplication:3").
export function starterLibrary(): { quizzes: Quiz[]; paths: LearningPath[] } {
  const quizzes: Quiz[] = [];
  const paths: LearningPath[] = [];
  for (const key of Object.keys(files) as StarterPath[]) {
    const record = readProgressionRecord(files[key]);
    if (!record) continue;
    const pathQuizzes: Quiz[] = record.quizzes.map((quiz, index) => ({
      id: id(),
      starter: `${key}:${index + 1}`,
      title: quiz.title,
      problems: quiz.problems,
      timeLimitSeconds: quiz.timeLimitSeconds,
      showScore: quiz.showScore,
      passMessage: quiz.passMessage,
      icon: quiz.icon ?? "",
      shade: quiz.shade ?? shadeOf[key],
    }));
    quizzes.push(...pathQuizzes);
    paths.push({
      id: id(),
      starter: key,
      name: record.name,
      description: record.description,
      passPercentage: record.passPercentage,
      oneAtATime: record.oneAtATime,
      showAnswers: record.showAnswers,
      selfPaced: true,
      icon: record.icon ?? "",
      shade: record.shade ?? shadeOf[key],
      steps: pathQuizzes.map((quiz) => ({ id: id(), quizId: quiz.id })),
    });
  }
  return { quizzes, paths };
}
