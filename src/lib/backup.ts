import { get } from "svelte/store";
import { account, blankAccount, change, now, replaceAccount } from "$lib/account";
import type { Account } from "$lib/types";

// Everything lives in this browser, so a backup file is the only way to move
// to another computer or recover from cleared browser data. The migration
// script for teachers leaving the old hosted version writes this same file.
export type Backup = { app: "fact-friends"; kind: "backup"; version: 1; savedAt: string; account: Account };

// Remind the teacher once it has been this long since their last backup.
const remindAfterDays = 14;

export function downloadBackup() {
  const backup: Backup = { app: "fact-friends", kind: "backup", version: 1, savedAt: now(), account: get(account) };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `fact-friends-backup-${backup.savedAt.slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
  change((data) => (data.settings.lastBackupAt = backup.savedAt));
}

// Read a backup file, or say why it can't be used.
export function readBackup(text: string): { ok: true; account: Account } | { ok: false; message: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, message: "This file isn't a Fact Friends backup." };
  }
  const backup = parsed as Partial<Backup>;
  if (backup?.app !== "fact-friends" || backup.kind !== "backup" || !backup.account) {
    return { ok: false, message: "This file isn't a Fact Friends backup." };
  }
  if (backup.version !== 1) return { ok: false, message: "This backup was made by a newer version of Fact Friends. Refresh the page and try again." };
  const blank = blankAccount();
  const saved = backup.account;
  const lists = ["classes", "students", "quizzes", "paths", "enrollments", "attempts"] as const;
  if (lists.some((list) => !Array.isArray(saved[list]))) return { ok: false, message: "This backup is damaged and can't be restored." };
  return { ok: true, account: { ...blank, ...saved, settings: { ...blank.settings, ...saved.settings, setupDone: true, lastBackupAt: backup.savedAt ?? null } } };
}

export function restoreBackup(restored: Account) {
  replaceAccount(restored);
}

export function backupIsDue(data: Account, at = Date.now()): boolean {
  if (!data.classes.length) return false;
  const last = data.settings.lastBackupAt ? Date.parse(data.settings.lastBackupAt) : Date.parse(data.classes[0].createdAt);
  return at - last > remindAfterDays * 24 * 60 * 60 * 1000;
}
