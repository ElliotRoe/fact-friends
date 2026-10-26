// The address students open to join a session. Typing the code on the front
// page leads to the same place.
export function sessionLink(code: string): string {
  return `${window.location.origin}/join/${code}`;
}

// Copies the link, and says whether it worked.
export async function copySessionLink(code: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(sessionLink(code));
    return true;
  } catch {
    return false;
  }
}
