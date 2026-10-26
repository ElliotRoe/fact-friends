import { change, freshSessionCode, loginName, newId, now } from "$lib/account";
import type { Account, Enrollment, JoiningRule, Student } from "$lib/types";

export function createClass(name: string, studentNames: string[]): string {
  return change((data) => {
    const id = newId();
    data.classes.push({ id, name: name.trim(), createdAt: now() });
    for (const studentName of studentNames) data.students.push(newStudent(id, studentName));
    return id;
  });
}

export function renameClass(classId: string, name: string) {
  change((data) => {
    const classRoom = data.classes.find((held) => held.id === classId);
    if (classRoom && name.trim()) classRoom.name = name.trim();
  });
}

// A new code turns away anyone using the old one.
export function newSessionCode() {
  change((data) => {
    let code = data.settings.sessionCode;
    while (code === data.settings.sessionCode) code = freshSessionCode();
    data.settings.sessionCode = code;
  });
}

export function setJoiningRule(rule: JoiningRule) {
  change((data) => (data.settings.joiningRule = rule));
}

// Deleting a class takes its students and everything they did with it. Quizzes
// and learning paths belong to the teacher, so they stay.
export function deleteClass(classId: string) {
  change((data) => {
    const leaving = new Set(data.students.filter((student) => student.classId === classId).map((student) => student.id));
    data.classes = data.classes.filter((classRoom) => classRoom.id !== classId);
    data.students = data.students.filter((student) => !leaving.has(student.id));
    data.enrollments = data.enrollments.filter((enrollment) => !leaving.has(enrollment.studentId));
    data.attempts = data.attempts.filter((attempt) => !leaving.has(attempt.studentId));
  });
}

function newStudent(classId: string, name: string): Student {
  return { id: newId(), classId, name: name.trim(), loginName: loginName(name), extraTimeMinutes: 0 };
}

// Why these names can't be added, or "" when they all can.
export function studentNamesProblem(data: Account, classId: string, names: string[]): string {
  if (!names.length) return "Add at least one student name.";
  if (names.some((name) => name.length > 120)) return "Student names must be 120 characters or fewer.";
  if (names.some((name) => !loginName(name))) return "Each student name needs at least one letter.";
  const keys = names.map(loginName);
  const repeated = names.find((_, index) => keys.indexOf(keys[index]) !== index);
  if (repeated) return `${repeated} appears more than once in this list.`;
  const onRoster = new Set(data.students.filter((student) => student.classId === classId).map((student) => student.loginName));
  const already = names.find((name) => onRoster.has(loginName(name)));
  return already ? `${already} is already on this roster.` : "";
}

export function addStudents(classId: string, names: string[]): Student[] {
  return change((data) => {
    const added = names.map((name) => newStudent(classId, name));
    data.students.push(...added);
    return added;
  });
}

// Move students into a class, or back to New students with "". Anyone whose
// name is already on that list stays put, so a class never has two of one name.
export function moveToClass(studentIds: string[], classId: string): { moved: number; clashes: string[] } {
  return change((data) => {
    const clashes: string[] = [];
    let moved = 0;
    for (const student of data.students.filter((held) => studentIds.includes(held.id))) {
      if (student.classId === classId) continue;
      const clash = data.students.some((held) => held.classId === classId && held.loginName === student.loginName);
      if (clash) clashes.push(student.name);
      else {
        student.classId = classId;
        moved++;
      }
    }
    return { moved, clashes };
  });
}

export function setExtraTime(studentId: string, minutes: number) {
  change((data) => {
    const student = data.students.find((held) => held.id === studentId);
    if (student) student.extraTimeMinutes = Math.min(60, Math.max(0, Math.round(minutes) || 0));
  });
}

// How far along an enrollment is: a finished path beats any step.
function progress(data: Account, enrollment: Enrollment): number {
  if (enrollment.status === "completed") return Number.MAX_SAFE_INTEGER;
  const path = data.paths.find((held) => held.id === enrollment.pathId);
  return path ? path.steps.findIndex((step) => step.id === enrollment.stepId) : 0;
}

// Remove a student from their class, optionally merging their work into
// another student in the same class first (for a duplicate student). For each
// learning path the duplicate is on:
// - the kept student is not on it: the duplicate's place moves across.
// - both are on it: whichever place is further along survives. A tie keeps the
//   kept student's.
// Every attempt moves across. The kept student's name and accommodations are
// never touched.
export function removeStudent(studentId: string, mergeIntoId = "") {
  change((data) => {
    const kept = data.students.find((student) => student.id === mergeIntoId);
    if (kept) {
      for (const enrollment of data.enrollments.filter((held) => held.studentId === studentId)) {
        const keptEnrollment = data.enrollments.find((held) => held.studentId === kept.id && held.pathId === enrollment.pathId);
        if (!keptEnrollment) enrollment.studentId = kept.id;
        else if (progress(data, enrollment) > progress(data, keptEnrollment)) Object.assign(keptEnrollment, { stepId: enrollment.stepId, status: enrollment.status, released: enrollment.released });
      }
      for (const attempt of data.attempts) if (attempt.studentId === studentId) attempt.studentId = kept.id;
    }
    data.students = data.students.filter((student) => student.id !== studentId);
    data.enrollments = data.enrollments.filter((enrollment) => enrollment.studentId !== studentId);
    data.attempts = data.attempts.filter((attempt) => attempt.studentId !== studentId);
  });
}
