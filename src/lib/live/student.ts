import type { DataConnection, Peer } from "peerjs";
import { sessionPrefix, createPeer, keepAlive } from "$lib/peer";
import type { FinishedQuiz } from "$lib/progress";
import type { ToStudent, ToTeacher } from "$lib/live/messages";

// A student's side of a session. The device connects straight to the
// teacher's computer; if it can't, finished quizzes wait here until it can.
// See docs/adr/0003.

// --- Who is on this device ---
// "Remember me" keeps it after the browser closes; otherwise it lasts only as
// long as the tab, which suits a shared Chromebook cart.
export type Identity = { sessionCode: string; studentId: string; name: string };
const identityKey = "fact-friends.student";

export function rememberedIdentity(sessionCode: string): Identity | null {
  for (const storage of [sessionStorage, localStorage]) {
    try {
      const saved = JSON.parse(storage.getItem(identityKey) ?? "null") as Identity | null;
      if (saved?.sessionCode === sessionCode && saved.studentId) return saved;
    } catch {
      // Unreadable: ask for the name again.
    }
  }
  return null;
}

export function rememberIdentity(identity: Identity, keep: boolean) {
  forgetIdentity();
  try {
    (keep ? localStorage : sessionStorage).setItem(identityKey, JSON.stringify(identity));
  } catch {
    // They will just type their name next time.
  }
}

export function forgetIdentity() {
  try {
    sessionStorage.removeItem(identityKey);
    localStorage.removeItem(identityKey);
  } catch {
    // Nothing to forget.
  }
}

// --- Results waiting to reach the teacher ---
// Kept per session code. Any student joining that session on this device
// sends them, so work done on a shared device still arrives.
type Waiting = { sessionCode: string; result: FinishedQuiz };
const outboxKey = "fact-friends.outbox";

function readOutbox(): Waiting[] {
  try {
    return JSON.parse(localStorage.getItem(outboxKey) ?? "[]");
  } catch {
    return [];
  }
}

function writeOutbox(waiting: Waiting[]) {
  try {
    localStorage.setItem(outboxKey, JSON.stringify(waiting));
  } catch {
    // Storage full or blocked; the result is still sent if connected.
  }
}

export function holdResult(sessionCode: string, result: FinishedQuiz) {
  writeOutbox([...readOutbox(), { sessionCode, result }]);
}

export function waitingResults(sessionCode: string): FinishedQuiz[] {
  return readOutbox().filter((held) => held.sessionCode === sessionCode).map((held) => held.result);
}

export function letGo(ids: string[]) {
  writeOutbox(readOutbox().filter((held) => !ids.includes(held.result.id)));
}

// --- The connection ---
// connecting: dialling. connected: talking to the teacher's computer.
// unreachable: there's no session running right now, or the network is in the way;
// it keeps trying.
export type LinkStatus = "connecting" | "connected" | "unreachable";

export type SessionLink = { send: (message: ToTeacher) => void; close: () => void };

export async function connectToSession(
  sessionCode: string,
  handlers: { onStatus: (status: LinkStatus) => void; onMessage: (message: ToStudent) => void },
): Promise<SessionLink> {
  let peer: Peer | null = null;
  let connection: DataConnection | null = null;
  let closed = false;
  let retry = 0;

  function tryAgainSoon() {
    if (closed) return;
    handlers.onStatus("unreachable");
    clearTimeout(retry);
    retry = window.setTimeout(dial, 5000);
  }

  function dial() {
    if (closed || !peer || peer.destroyed) return;
    if (peer.disconnected) {
      peer.reconnect();
      return tryAgainSoon();
    }
    connection?.close();
    const opening = peer.connect(sessionPrefix + sessionCode, { reliable: true });
    connection = opening;
    // A connection that never opens is as good as refused.
    const giveUp = window.setTimeout(() => {
      if (!opening.open) tryAgainSoon();
    }, 10_000);
    opening.on("open", () => {
      clearTimeout(giveUp);
      keepAlive(opening);
      handlers.onStatus("connected");
    });
    opening.on("data", (message) => handlers.onMessage(message as ToStudent));
    opening.on("close", () => {
      clearTimeout(giveUp);
      if (connection === opening) tryAgainSoon();
    });
  }

  handlers.onStatus("connecting");
  peer = await createPeer();
  peer.on("open", dial);
  // "peer-unavailable" means nobody is answering at the session's address: the
  // teacher hasn't started a session, or their tab is closed.
  peer.on("error", () => tryAgainSoon());

  return {
    send(message) {
      if (connection?.open) connection.send(message);
    },
    close() {
      closed = true;
      clearTimeout(retry);
      connection?.close();
      peer?.destroy();
    },
  };
}
