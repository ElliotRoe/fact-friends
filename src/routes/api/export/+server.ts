import { error, json } from "@sveltejs/kit";
import { pocketBaseError, teacherAuthorization } from "$lib/server/pocketbase";
import { teacherExport } from "$lib/server/teacherExport";

// All of the signed-in teacher's data, for the Export button and for the copy
// kept in their browser.
export async function GET({ locals, cookies }) {
  if (!locals.teacher) error(401, "Please sign in again.");
  try {
    return json(await teacherExport(teacherAuthorization(cookies), locals.teacher.id), { headers: { "Cache-Control": "no-store" } });
  } catch (caught) {
    const { message, status } = pocketBaseError(caught, "We could not gather your data.");
    return json({ message }, { status });
  }
}
