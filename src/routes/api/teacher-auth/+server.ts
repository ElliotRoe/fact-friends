import { json } from "@sveltejs/kit";
import { pocketBaseRequest } from "$lib/server/pocketbase";
import { fillEmptyStarterLibrary } from "$lib/server/starterPaths";

type Authentication = { token: string; record: { id: string } };

export async function POST({ request, cookies }) {
  // Sign-in only. New accounts stopped ahead of January 10th, when accounts
  // are deleted (see the 1760000015 migration).
  const { email, password } = await request.json();
  const identity = String(email || "").trim().toLowerCase();

  try {
    const result = await pocketBaseRequest<Authentication>(
      "/api/collections/teachers/auth-with-password",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identity, password }),
        errorMessage: "That email address and password do not match.",
      },
    );
    cookies.set("teacher_session", result.token, { path: "/", httpOnly: true, sameSite: "lax", secure: false, maxAge: 60 * 60 * 24 * 30 });
    // Not worth failing a sign-in over: starting a class on a ready-made path
    // adds any of its quizzes that are still missing.
    await fillEmptyStarterLibrary(`Bearer ${result.token}`, result.record.id).catch(() => {});
    return json({ ok: true });
  } catch (caught) {
    return json({ message: caught instanceof Error ? caught.message : "We could not complete that request." }, { status: 400 });
  }
}

export function DELETE({ cookies }) {
  cookies.delete("teacher_session", { path: "/" });
  return json({ ok: true });
}
