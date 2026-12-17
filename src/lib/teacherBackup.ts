// A teacher's own copies of their data: one kept in this browser, refreshed
// once each time they open Fact Friends, and a file they can download with the
// Export button. Each attempt is noted on the server, worked or not, so we know
// who already has their data before it stops living there.

// One copy per teacher, so two teachers sharing a computer keep both.
export const localCopyPrefix = "fact-friends.server-export.";
const savedThisVisitKey = "fact-friends.server-export-saved";

type Kind = "local-save" | "export";

function note(kind: Kind, ok: boolean, bytes: number, detail = "") {
  // The note is only for us; never bother the teacher if it doesn't arrive.
  fetch("/api/backup-events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, ok, bytes, detail }),
  }).catch(() => {});
}

function reason(caught: unknown) {
  return caught instanceof Error ? `${caught.name}: ${caught.message}` : String(caught);
}

async function fetchExport() {
  const response = await fetch("/api/export", { cache: "no-store" });
  const text = await response.text();
  if (!response.ok) throw new Error(JSON.parse(text || "{}").message || `The server answered ${response.status}.`);
  return text;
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
    text = await fetchExport();
    localStorage.setItem(localCopyPrefix + teacherId, text);
    note("local-save", true, text.length);
  } catch (caught) {
    note("local-save", false, text.length, reason(caught));
  }
}

export async function downloadExport() {
  let text = "";
  try {
    text = await fetchExport();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    link.download = `fact-friends-export-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
    note("export", true, text.length);
    return link.download;
  } catch (caught) {
    note("export", false, text.length, reason(caught));
    throw caught;
  }
}
