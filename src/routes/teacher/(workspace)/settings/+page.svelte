<script lang="ts">
  import { account, change } from "$lib/account";
  import { downloadBackup, readBackup, restoreBackup } from "$lib/backup";
  import Icon from "$lib/Icon.svelte";
  import { pushToast } from "$lib/toasts";

  let fileInput: HTMLInputElement;

  function whenSaved(at: string | null) {
    if (!at) return "You haven't downloaded a backup yet.";
    return `Last backup ${new Date(at).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}.`;
  }

  async function restore(event: Event) {
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    fileInput.value = "";
    if (!file) return;
    const result = readBackup(await file.text());
    if (!result.ok) {
      pushToast("error", "That backup couldn't be restored.", result.message);
      return;
    }
    const { classes, students } = result.account;
    const summary = `${classes.length} ${classes.length === 1 ? "class" : "classes"} and ${students.length} ${students.length === 1 ? "student" : "students"}`;
    if (!confirm(`Restore this backup? It has ${summary}.\n\nEverything Fact Friends has on this computer now will be replaced by it.`)) return;
    restoreBackup(result.account);
    pushToast("success", "Backup restored.", `Your ${summary} are back.`);
  }

  function setAllowBlanks(on: boolean) {
    change((data) => (data.settings.allowIncompleteAnswers = on));
  }
</script>

<svelte:head><title>Settings · Fact Friends</title></svelte:head>

<section class="workspace-page settings-page">
  <header class="workspace-heading"><div><p class="eyebrow">SETTINGS</p><h1>Settings</h1><p>Fact Friends keeps your classes, quizzes and students' progress on this computer only. Nothing is stored anywhere else.</p></div></header>

  <section class="student-accommodations" aria-labelledby="backup-title">
    <div class="student-detail-section-heading">
      <div><h2 id="backup-title">Backup</h2><p>{whenSaved($account.settings.lastBackupAt)} A backup file is the only way to move to another computer, or to get your work back if this browser's data is cleared.</p></div>
    </div>
    <div class="accommodation-row">
      <div class="accommodation-label">
        <span class="accommodation-icon"><Icon name="download" size={18} /></span>
        <div><strong>Download a backup</strong><small>Saves everything to one file. Keep it somewhere safe, like your school drive.</small></div>
      </div>
      <button class="primary-action" type="button" on:click={downloadBackup}>Download backup</button>
    </div>
    <div class="accommodation-row">
      <div class="accommodation-label">
        <span class="accommodation-icon"><Icon name="upload" size={18} /></span>
        <div><strong>Restore a backup</strong><small>Replaces what's on this computer with a backup file, including one sent to you when Fact Friends moved off accounts.</small></div>
      </div>
      <label class="ghost-btn settings-file-button">Choose backup file<input bind:this={fileInput} type="file" accept=".json,application/json" on:change={restore} /></label>
    </div>
  </section>

  <section class="student-accommodations" aria-labelledby="quiz-settings-title">
    <div class="student-detail-section-heading">
      <div><h2 id="quiz-settings-title">Quizzes</h2><p>Applies to every quiz your students take.</p></div>
    </div>
    <div class="accommodation-row">
      <div class="accommodation-label">
        <span class="accommodation-icon"><Icon name="clipboard-list" size={18} /></span>
        <div><strong>Hand in with blanks</strong><small>{$account.settings.allowIncompleteAnswers ? "Students can hand in a quiz with questions left blank." : "Students answer every question before handing in."}</small></div>
      </div>
      <button type="button" class="bar-toggle" class:on={$account.settings.allowIncompleteAnswers} role="switch" aria-checked={$account.settings.allowIncompleteAnswers} on:click={() => setAllowBlanks(!$account.settings.allowIncompleteAnswers)}>
        {$account.settings.allowIncompleteAnswers ? "Allowed" : "Not allowed"}
      </button>
    </div>
  </section>
</section>
