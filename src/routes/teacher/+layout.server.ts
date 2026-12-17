// Tells every teacher page who is signed in, so the layout can keep a copy of
// their data in this browser.
export function load({ locals }) {
  return { signedInTeacherId: locals.teacher?.id ?? null };
}
