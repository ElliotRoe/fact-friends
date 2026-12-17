import { pocketBaseRequest } from "$lib/server/pocketbase";

// Everything a teacher has in Fact Friends, as one file they can keep. Each
// collection's own list rule decides what is theirs, so this asks PocketBase
// with the teacher's sign-in and takes whatever comes back. The records are
// kept as PocketBase stores them, so nothing is lost in translation; the
// local-first version reads this file when the teacher brings it across.
const collections = [
  "classes",
  "students",
  "quizzes",
  "progressions",
  "progression_steps",
  "progression_enrollments",
  "quiz_attempts",
  "quiz_assignments",
  "app_state",
] as const;

type Page = { items: unknown[]; totalPages: number };

async function everyRecord(authorization: string, collection: string) {
  const records: unknown[] = [];
  for (let page = 1; ; page += 1) {
    const result = await pocketBaseRequest<Page>(
      `/api/collections/${collection}/records?page=${page}&perPage=500&sort=id`,
      { headers: { Authorization: authorization }, errorMessage: `We could not read your ${collection.replace(/_/g, " ")}.` },
    );
    records.push(...result.items);
    if (page >= result.totalPages) return records;
  }
}

export async function teacherExport(authorization: string, teacherId: string) {
  const teacher = await pocketBaseRequest(`/api/collections/teachers/records/${teacherId}`, {
    headers: { Authorization: authorization },
    errorMessage: "We could not read your account.",
  });
  const lists = await Promise.all(collections.map((collection) => everyRecord(authorization, collection)));
  return {
    app: "fact-friends",
    kind: "server-export",
    version: 1,
    exportedAt: new Date().toISOString(),
    teacher,
    collections: Object.fromEntries(collections.map((collection, index) => [collection, lists[index]])),
  };
}
