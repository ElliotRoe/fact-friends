import { get, writable } from "svelte/store";
import type { DataConnection, Peer } from "peerjs";
import { account, findClass, loginName, placeOf } from "$lib/account";
import { classPrefix, createPeer, keepAlive } from "$lib/peer";
import { recordAttempt, type Outcome } from "$lib/progress";
import { addStudents } from "$lib/roster";
import type { Account } from "$lib/types";
import type { ToStudent, ToTeacher, Work } from "$lib/live/messages";

// The teacher's side of a live class. While a class is live, this tab answers
// at the class code's address, and students' devices connect straight to it.
// Only one class is live at a time. See docs/adr/0003.

export type LiveState = {
  classId: string | null;
  // off: nothing live. starting: claiming the address. open: students can
  // connect. taken: another tab or teacher holds this class code. trouble:
  // the matchmaking server can't be reached right now, and it keeps trying.
  status: "off" | "starting" | "open" | "taken" | "trouble";
  connected: number;
};

export const live = writable<LiveState>({ classId: null, status: "off", connected: 0 });

// Someone typed a name that isn't on the roster of an open class, and is
// waiting for the teacher to decide.
export type Knock = { id: string; name: string };
export const knocks = writable<Knock[]>([]);

// Each device can hold its own connection, and the teacher's browser has to
// answer every one, so a class is capped.
const maxDevices = 40;
const liveKey = "fact-friends.live";

let peer: Peer | null = null;
// Who each connection belongs to, once the teacher's computer knows.
const devices = new Map<DataConnection, { studentId: string | null }>();
const waiting = new Map<string, DataConnection>();

function send(connection: DataConnection, message: ToStudent) {
  if (connection.open) connection.send(message);
}

function liveClass(data: Account) {
  return findClass(data, get(live).classId ?? "");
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
  const classRoom = liveClass(data);
  if (!student || !classRoom) return;
  if (devices.get(connection)?.studentId !== studentId) {
    devices.set(connection, { studentId });
    countDevices();
  }
  send(connection, {
    type: "welcome",
    studentId,
    studentName: student.name,
    className: classRoom.name,
    extraTimeMinutes: student.extraTimeMinutes,
    allowIncompleteAnswers: data.settings.allowIncompleteAnswers,
    work: workFor(data, studentId),
  });
}

function hello(connection: DataConnection, name: string, studentId?: string) {
  const data = get(account);
  const classRoom = liveClass(data);
  if (!classRoom) return;
  const roster = data.students.filter((student) => student.classId === classRoom.id);
  const known = roster.find((student) => student.id === studentId) ?? roster.find((student) => student.loginName === loginName(name));
  if (known) return welcome(connection, known.id);
  if (!loginName(name)) return send(connection, { type: "turned-away", message: "Type your name using letters." });
  if (classRoom.signupMode === "closed") {
    return send(connection, { type: "turned-away", message: "We couldn't find that name on your class list. Check the spelling, or ask your teacher." });
  }
  const id = crypto.randomUUID();
  waiting.set(id, connection);
  knocks.update((list) => [...list, { id, name: name.trim().slice(0, 120) }]);
  send(connection, { type: "asking-teacher" });
}

// The teacher's answer to someone whose name wasn't on the roster: add them,
// say who they really are, or turn them away.
export function answerKnock(knockId: string, answer: { kind: "add" } | { kind: "same"; studentId: string } | { kind: "away" }) {
  const knock = get(knocks).find((held) => held.id === knockId);
  const connection = waiting.get(knockId);
  knocks.update((list) => list.filter((held) => held.id !== knockId));
  waiting.delete(knockId);
  const classRoom = liveClass(get(account));
  if (!knock || !connection || !classRoom) return;
  if (answer.kind === "away") return send(connection, { type: "turned-away", message: "Your teacher didn't let this name in. Check with them, then try again." });
  const studentId = answer.kind === "same" ? answer.studentId : addStudents(classRoom.id, [knock.name])[0].id;
  welcome(connection, studentId);
}

function results(connection: DataConnection, finished: Extract<ToTeacher, { type: "results" }>["results"]) {
  const data = get(account);
  const classRoom = liveClass(data);
  if (!classRoom || !Array.isArray(finished)) return;
  const outcomes: Record<string, Outcome> = {};
  for (const result of finished.slice(0, 50)) {
    const student = data.students.find((held) => held.id === result?.studentId && held.classId === classRoom.id);
    // A result for someone no longer in this class is acknowledged anyway, so
    // the device that holds it can let it go.
    outcomes[result.id] = student ? recordAttempt(result) : { passed: false, leveledUp: false, finishedPath: false, nextQuizTitle: "" };
  }
  send(connection, { type: "recorded", outcomes });
}

function receive(connection: DataConnection, message: ToTeacher) {
  if (message?.type === "hello") hello(connection, String(message.name ?? ""), message.studentId);
  else if (message?.type === "results") results(connection, message.results);
}

function accept(connection: DataConnection) {
  connection.on("open", () => {
    if (devices.size >= maxDevices) {
      send(connection, { type: "turned-away", message: "Too many devices are connected to this class right now. Try again in a minute." });
      setTimeout(() => connection.close(), 1000);
      return;
    }
    devices.set(connection, { studentId: null });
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

function countDevices() {
  live.update((state) => ({ ...state, connected: [...devices.values()].filter((device) => device.studentId).length }));
}

function shutDown() {
  for (const connection of devices.keys()) connection.close();
  devices.clear();
  waiting.clear();
  knocks.set([]);
  peer?.destroy();
  peer = null;
}

export async function goLive(classId: string) {
  const classRoom = findClass(get(account), classId);
  if (!classRoom) return;
  shutDown();
  lastCode = classRoom.classCode;
  live.set({ classId, status: "starting", connected: 0 });
  try {
    sessionStorage.setItem(liveKey, classId);
  } catch {
    // Only lets a reload pick up where it was.
  }
  const opening = await createPeer(classPrefix + classRoom.classCode);
  // The teacher may have switched classes, or stopped, while this was opening.
  if (get(live).classId !== classId) return opening.destroy();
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

export function stopLive() {
  shutDown();
  live.set({ classId: null, status: "off", connected: 0 });
  try {
    sessionStorage.removeItem(liveKey);
  } catch {
    // Nothing to forget.
  }
}

// After a reload, the class that was live stays live.
export function resumeLive() {
  let classId = "";
  try {
    classId = sessionStorage.getItem(liveKey) ?? "";
  } catch {
    return;
  }
  if (classId && !get(live).classId) goLive(classId);
}

// Whenever anything changes on the teacher's side (a release, an edited
// quiz, a new path), everyone connected sees it straight away. A class that
// is deleted, or whose code changes, stops or moves its address.
let lastCode = "";
account.subscribe((data) => {
  const state = get(live);
  if (!state.classId) return;
  const classRoom = findClass(data, state.classId);
  if (!classRoom) return stopLive();
  if (classRoom.classCode !== lastCode) return void goLive(classRoom.id);
  for (const [connection, device] of devices) if (device.studentId) welcome(connection, device.studentId);
});
