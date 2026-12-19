// A teacher's own copies of their data: one kept in this browser, refreshed
// once each time they open Fact Friends, and a file they can download with the
// Export button. Each attempt is noted on the server, worked or not, so we know
// who already has their data before it stops living there.

// One copy per teacher, so two teachers sharing a computer keep both.
export const localCopyPrefix = "fact-friends.server-export.";
// How this tab's save went: { teacherId, state: "saving" | "saved" | "failed", at }.
const visitKey = "fact-friends.server-export-saved";

// A dropped connection gets one more try a few seconds later. If that fails
// too, the next page the teacher opens tries again, once this long has passed.
const retryDelayMs = 5_000;
const tryAgainAfterMs = 60_000;
// A save still marked "saving" after this long was cut off by a reload.
const savingGivesUpAfterMs = 120_000;

type Visit = { teacherId: string; state: "saving" | "saved" | "failed"; at: number };

function readVisit(): Visit | null {
  try {
    return JSON.parse(sessionStorage.getItem(visitKey) ?? "null");
  } catch {
    return null;
  }
}

function writeVisit(teacherId: string, state: Visit["state"]) {
  try {
    sessionStorage.setItem(visitKey, JSON.stringify({ teacherId, state, at: Date.now() }));
  } catch {
    // Without sessionStorage it just saves on every page that asks.
  }
}

function shouldSave(teacherId: string) {
  const visit = readVisit();
  if (visit?.teacherId !== teacherId) return true;
  const age = Date.now() - visit.at;
  if (visit.state === "saved") return false;
  if (visit.state === "saving") return age > savingGivesUpAfterMs;
  return age > tryAgainAfterMs;
}

type Kind = "local-save" | "export";

function note(kind: Kind, ok: boolean, bytes: number, detail = "") {
  // The note is only for us; never bother the teacher if it doesn't arrive.
  // keepalive lets it reach us even when the teacher is leaving the page.
  fetch("/api/backup-events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, ok, bytes, detail }),
    keepalive: true,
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

// fetch only throws a TypeError when the connection itself failed.
function connectionDropped(caught: unknown) {
  return caught instanceof TypeError;
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

// Once per visit (per tab), keep a fresh copy of everything in this browser.
export async function saveLocalCopy(teacherId: string) {
  if (!shouldSave(teacherId)) return;
  writeVisit(teacherId, "saving");

  // What the browser knew when a try failed, so we can tell a teacher who
  // left the page from a bad network from a slow server.
  let wentHidden = document.visibilityState === "hidden";
  let leaving = false;
  const onVisibility = () => (wentHidden ||= document.visibilityState === "hidden");
  const onLeave = () => (leaving = true);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", onLeave);
  const circumstances = (startedAt: number) =>
    [
      `${((Date.now() - startedAt) / 1000).toFixed(1)}s`,
      navigator.onLine ? "online" : "offline",
      `tab ${document.visibilityState}${wentHidden && document.visibilityState === "visible" ? " (was hidden)" : ""}`,
      ...(leaving ? ["leaving page"] : []),
    ].join(", ");

  const failures: string[] = [];
  try {
    for (let attempt = 1; attempt <= 2; attempt++) {
      const startedAt = Date.now();
      let text = "";
      try {
        text = await fetchExport();
        localStorage.setItem(localCopyPrefix + teacherId, text);
        writeVisit(teacherId, "saved");
        note("local-save", true, text.length, failures.length ? `Worked on try ${attempt}. Before: ${failures.join("; ")}` : "");
        return;
      } catch (caught) {
        failures.push(`Try ${attempt}: ${reason(caught)} (${circumstances(startedAt)})`);
        if (attempt === 1 && connectionDropped(caught) && !leaving) {
          await wait(retryDelayMs);
          continue;
        }
        writeVisit(teacherId, "failed");
        note("local-save", false, text.length, failures.join("; "));
        return;
      }
    }
  } finally {
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pagehide", onLeave);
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
