import { get, writable } from "svelte/store";
import type { DataConnection, Peer } from "peerjs";
import { account, classNameOf, loginName, placeOf } from "$lib/account";
import { sessionPrefix, createPeer, keepAlive } from "$lib/peer";
import { recordAttempt, type Outcome } from "$lib/progress";
import { addStudents } from "$lib/roster";
import type { Account } from "$lib/types";
import type { ToStudent, ToTeacher, Work } from "$lib/live/messages";

// The teacher's side of a session. While a session runs, this tab answers at
// the session code's address, and students' devices connect straight to it.
// Students from any class can join. See docs/adr/0003 and docs/adr/0006.

export type LiveState = {
  // off: no session. starting: claiming the address. open: students can
  // connect. taken: another tab or teacher holds this session code. trouble:
  // the matchmaking server can't be reached right now, and it keeps trying.
  status: "off" | "starting" | "open" | "taken" | "trouble";
  connected: number;
};

export const live = writable<LiveState>({ status: "off", connected: 0 });

// The students who have joined, and whether each has a quiz open right now.
export type Here = { studentId: string; taking: boolean };
export const here = writable<Here[]>([]);

// Someone typed a name that isn't on any class list, and is waiting for the
// teacher to decide.
export type Knock = { id: string; name: string };
export const knocks = writable<Knock[]>([]);

// Each device can hold its own connection, and the teacher's browser has to
// answer every one, so a session is capped.
const maxDevices = 40;
const liveKey = "fact-friends.live";

let peer: Peer | null = null;
// Who each connection belongs to, once the teacher's computer knows.
const devices = new Map<DataConnection, { studentId: string | null; taking: boolean }>();
const waiting = new Map<string, DataConnection>();

function send(connection: DataConnection, message: ToStudent) {
  if (connection.open) connection.send(message);
}

function workFor(data: Account, studentId: string): Work[] {
  return data.enrollments
    .filter((enrollment) => enrollment.studentId === studentId)
    .flatMap((enrollment): Work[] => {
      const place = placeOf(data, enrollment);
      if (!place.path || !place.step || !place.quiz) return [];
      return [{
        pathId: place.path.id,
        pathName: place.path.name,
        icon: place.path.icon,
        shade: place.path.shade,
        stepId: place.step.id,
        position: place.position,
        totalSteps: place.totalSteps,
        status: enrollment.status,
        released: enrollment.released,
        passPercentage: place.path.passPercentage,
        oneAtATime: place.path.oneAtATime,
        showAnswers: place.path.showAnswers,
        quiz: {
          title: place.quiz.title,
          problems: place.quiz.problems,
          timeLimitSeconds: place.quiz.timeLimitSeconds,
          showScore: place.quiz.showScore,
          passMessage: place.quiz.passMessage,
        },
      }];
    });
}

function welcome(connection: DataConnection, studentId: string) {
  const data = get(account);
  const student = data.students.find((held) => held.id === studentId);
  if (!student) return;
  if (devices.get(connection)?.studentId !== studentId) {
    devices.set(connection, { studentId, taking: false });
    countDevices();
  }
  send(connection, {
    type: "welcome",
    studentId,
    studentName: student.name,
    className: classNameOf(data, student.classId),
    extraTimeMinutes: student.extraTimeMinutes,
    allowIncompleteAnswers: data.settings.allowIncompleteAnswers,
    work: workFor(data, studentId),
  });
}

function hello(connection: DataConnection, name: string, studentId?: string) {
  const data = get(account);
  const known = data.students.find((student) => student.id === studentId);
  if (known) return welcome(connection, known.id);
  const named = data.students.filter((student) => student.loginName === loginName(name));
  if (named.length === 1) return welcome(connection, named[0].id);
  if (named.length > 1) {
    const choices = named.map((student) => ({ studentId: student.id, className: classNameOf(data, student.classId) }));
    return send(connection, { type: "which-class", choices: choices.sort((a, b) => a.className.localeCompare(b.className)) });
  }
  if (!loginName(name)) return send(connection, { type: "turned-away", message: "Type your name using letters." });
  const rule = data.settings.joiningRule;
  if (rule === "class-lists") {
    return send(connection, { type: "turned-away", message: "We couldn't find that name on your class list. Check the spelling, or ask your teacher." });
  }
  if (rule === "anyone") return welcome(connection, addStudents("", [name.trim().slice(0, 120)])[0].id);
  const id = crypto.randomUUID();
  waiting.set(id, connection);
  knocks.update((list) => [...list, { id, name: name.trim().slice(0, 120) }]);
  send(connection, { type: "asking-teacher" });
}

// The teacher's answer to someone whose name wasn't on any class list: add
// them to New students, say who they really are, or turn them away.
export function answerKnock(knockId: string, answer: { kind: "add" } | { kind: "same"; studentId: string } | { kind: "away" }) {
  const knock = get(knocks).find((held) => held.id === knockId);
  const connection = waiting.get(knockId);
  knocks.update((list) => list.filter((held) => held.id !== knockId));
  waiting.delete(knockId);
  if (!knock || !connection) return;
  if (answer.kind === "away") return send(connection, { type: "turned-away", message: "Your teacher didn't let this name in. Check with them, then try again." });
  const studentId = answer.kind === "same" ? answer.studentId : addStudents("", [knock.name])[0].id;
  welcome(connection, studentId);
}

function results(connection: DataConnection, finished: Extract<ToTeacher, { type: "results" }>["results"]) {
  const data = get(account);
  if (!Array.isArray(finished)) return;
  const outcomes: Record<string, Outcome> = {};
  for (const result of finished.slice(0, 50)) {
    const student = data.students.find((held) => held.id === result?.studentId);
    // A result for someone who has since been removed is acknowledged anyway,
    // so the device that holds it can let it go.
    outcomes[result.id] = student ? recordAttempt(result) : { passed: false, leveledUp: false, finishedPath: false, nextQuizTitle: "" };
  }
  send(connection, { type: "recorded", outcomes });
}

function receive(connection: DataConnection, message: ToTeacher) {
  if (message?.type === "hello") hello(connection, String(message.name ?? ""), message.studentId);
  else if (message?.type === "results") results(connection, message.results);
  else if (message?.type === "quiz") taking(connection, message.taking === true);
}

function accept(connection: DataConnection) {
  connection.on("open", () => {
    if (devices.size >= maxDevices) {
      send(connection, { type: "turned-away", message: "Too many devices are connected to this class right now. Try again in a minute." });
      setTimeout(() => connection.close(), 1000);
      return;
    }
    devices.set(connection, { studentId: null, taking: false });
    keepAlive(connection);
    countDevices();
  });
  connection.on("data", (message) => receive(connection, message as ToTeacher));
  connection.on("close", () => {
    devices.delete(connection);
    for (const [id, held] of waiting) {
      if (held !== connection) continue;
      waiting.delete(id);
      knocks.update((list) => list.filter((knock) => knock.id !== id));
    }
    countDevices();
  });
}

function taking(connection: DataConnection, open: boolean) {
  const device = devices.get(connection);
  if (!device?.studentId) return;
  device.taking = open;
  countDevices();
}

// A student on two devices counts once, and is taking a quiz if either is.
function countDevices() {
  const students = new Map<string, boolean>();
  for (const device of devices.values()) {
    if (device.studentId) students.set(device.studentId, Boolean(students.get(device.studentId)) || device.taking);
  }
  here.set([...students].map(([studentId, open]) => ({ studentId, taking: open })));
  live.update((state) => ({ ...state, connected: students.size }));
}

function shutDown() {
  for (const connection of devices.keys()) connection.close();
  devices.clear();
  waiting.clear();
  knocks.set([]);
  here.set([]);
  peer?.destroy();
  peer = null;
}

export async function startSession() {
  const code = get(account).settings.sessionCode;
  shutDown();
  lastCode = code;
  live.set({ status: "starting", connected: 0 });
  try {
    sessionStorage.setItem(liveKey, "on");
  } catch {
    // Only lets a reload pick up where it was.
  }
  const opening = await createPeer(sessionPrefix + code);
  // The teacher may have stopped, or changed the code, while this was opening.
  if (get(live).status === "off" || lastCode !== code) return opening.destroy();
  peer = opening;
  opening.on("open", () => live.update((state) => ({ ...state, status: "open" })));
  opening.on("connection", accept);
  opening.on("error", (error) => {
    if (opening !== peer) return;
    const taken = (error as { type?: string }).type === "unavailable-id";
    live.update((state) => ({ ...state, status: taken ? "taken" : "trouble" }));
  });
  opening.on("disconnected", () => live.update((state) => (state.status === "open" ? { ...state, status: "trouble" } : state)));
}

export function stopSession() {
  shutDown();
  live.set({ status: "off", connected: 0 });
  try {
    sessionStorage.removeItem(liveKey);
  } catch {
    // Nothing to forget.
  }
}

// After a reload, a session that was running carries on.
export function resumeSession() {
  let running = "";
  try {
    running = sessionStorage.getItem(liveKey) ?? "";
  } catch {
    return;
  }
  if (running && get(live).status === "off") startSession();
}

// Whenever anything changes on the teacher's side (a release, an edited
// quiz, a new path), everyone connected sees it straight away. A new session
// code moves the session to it.
let lastCode = "";
account.subscribe((data) => {
  if (get(live).status === "off") return;
  if (data.settings.sessionCode !== lastCode) return void startSession();
  for (const [connection, device] of devices) if (device.studentId) welcome(connection, device.studentId);
});
