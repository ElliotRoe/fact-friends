import { readProgressionRecord, readQuizRecord } from "$lib/exportRecord";
import { renderProgressionPdf, renderQuizPdf } from "$lib/quizPdf";
import type { Account, LearningPath, Quiz } from "$lib/types";

// Turn a title into something safe to hand a filesystem, so the download lands
// as "multiply-by-2.pdf" rather than anything with a slash in it.
export function fileNameFor(title: string, extension = "pdf"): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || "export"}.${extension}`;
}

export function saveFile(bytes: Uint8Array, fileName: string, type = "application/pdf") {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(link.href);
}

// A printable quiz, with the quiz itself attached so it can be imported again.
export async function downloadQuizPdf(quiz: Quiz) {
  const record = readQuizRecord(quiz);
  if (record) saveFile(await renderQuizPdf(record), fileNameFor(record.title));
}

// A whole path and all its quizzes, in step order, as one PDF.
export async function downloadPathPdf(data: Account, path: LearningPath) {
  const quizzes = path.steps.map((step) => data.quizzes.find((quiz) => quiz.id === step.quizId)).filter(Boolean);
  const record = readProgressionRecord({ ...path, quizzes });
  if (record) saveFile(await renderProgressionPdf(record), fileNameFor(record.name));
}
