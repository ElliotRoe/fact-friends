import { error, json } from "@sveltejs/kit";
import { pocketBaseError, teacherPocketBaseRequest } from "$lib/server/pocketbase";

// Notes that a teacher's browser saved its copy of their data, or failed to,
// or that they downloaded it with the Export button. See the backup_events
// migration.
export async function POST({ locals, cookies, request }) {
  if (!locals.teacher) error(401, "Please sign in again.");
  const body = await request.json().catch(() => ({}));
  if (body.kind !== "local-save" && body.kind !== "export") return json({ message: "Unknown kind of backup." }, { status: 400 });
  try {
    await teacherPocketBaseRequest(cookies, "/api/collections/backup_events/records", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        teacher: locals.teacher.id,
        kind: body.kind,
        ok: body.ok === true,
        detail: String(body.detail ?? "").slice(0, 300),
        bytes: Math.max(0, Math.round(Number(body.bytes) || 0)),
      }),
    });
    return json({ ok: true });
  } catch (caught) {
    const { message, status } = pocketBaseError(caught, "We could not note this backup.");
    return json({ message }, { status });
  }
}
