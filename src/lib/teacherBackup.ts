// A copy of the teacher's data kept in their own browser, refreshed once each
// time they open Fact Friends. Each attempt is noted on the server, worked or
// not, so we know who already has their data before it stops living there.

// One copy per teacher, so two teachers sharing a computer keep both.
export const localCopyPrefix = "fact-friends.server-export.";
const savedThisVisitKey = "fact-friends.server-export-saved";

function note(ok: boolean, bytes: number, detail = "") {
  // The note is only for us; never bother the teacher if it doesn't arrive.
  fetch("/api/backup-events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "local-save", ok, bytes, detail }),
  }).catch(() => {});
}

function reason(caught: unknown) {
  return caught instanceof Error ? `${caught.name}: ${caught.message}` : String(caught);
}

// Once per visit (per tab), keep a fresh copy of everything in this browser.
export async function saveLocalCopy(teacherId: string) {
  try {
    if (sessionStorage.getItem(savedThisVisitKey) === teacherId) return;
    sessionStorage.setItem(savedThisVisitKey, teacherId);
  } catch {
    // Without sessionStorage it just saves on every page that asks.
  }
  let text = "";
  try {
    const response = await fetch("/api/export", { cache: "no-store" });
    text = await response.text();
    if (!response.ok) throw new Error(JSON.parse(text || "{}").message || `The server answered ${response.status}.`);
    localStorage.setItem(localCopyPrefix + teacherId, text);
    note(true, text.length);
  } catch (caught) {
    note(false, text.length, reason(caught));
  }
}
