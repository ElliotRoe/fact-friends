<script lang="ts">
  import { account, change } from "$lib/account";
  import NetworkCheck from "$lib/connection/NetworkCheck.svelte";
  import { newSessionCode, setJoiningRule } from "$lib/roster";
  import type { JoiningRule } from "$lib/types";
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

  const rules: { id: JoiningRule; label: string; detail: string }[] = [
    { id: "class-lists", label: "Class lists only", detail: "Only names on one of your class lists can join. Anyone else is turned away." },
    { id: "ask", label: "Ask me first", detail: "A name that isn't on a class list pops up for you to add or turn away." },
    { id: "anyone", label: "Let anyone in", detail: "New names join straight away. If Home is on the projector, a silly name shows up there too." },
  ];

  function changeCode() {
    if (!confirm("Get a new session code? The old code and link stop working, so share the new ones with your students.")) return;
    newSessionCode();
  }
</script>

<svelte:head><title>Settings · Fact Friends</title></svelte:head>

<section class="workspace-page settings-page">
  <header class="workspace-heading"><div><p class="eyebrow">SETTINGS</p><h1>Settings</h1><p>Fact Friends keeps your classes, quizzes and students' progress on this computer only. Nothing is stored anywhere else.</p></div></header>

  <section class="student-accommodations" aria-labelledby="session-title">
    <div class="student-detail-section-heading">
      <div><h2 id="session-title">Sessions</h2><p>Students join your session from their devices with your session code. Start a session from Home.</p></div>
    </div>
    <div class="accommodation-row">
      <div class="accommodation-label">
        <span class="accommodation-icon"><Icon name="link" size={18} /></span>
        <div><strong>Session code <code>{$account.settings.sessionCode}</code></strong><small>It stays the same every day, so you can leave it up on the board.</small></div>
      </div>
      <button class="ghost-btn" type="button" on:click={changeCode}>New code</button>
    </div>
    <fieldset class="joining-rules">
      <legend>When someone types a name that isn't on a class list</legend>
      {#each rules as rule (rule.id)}
        <label class:chosen={$account.settings.joiningRule === rule.id}>
          <input type="radio" name="joining-rule" value={rule.id} checked={$account.settings.joiningRule === rule.id} on:change={() => setJoiningRule(rule.id)} />
          <span><strong>{rule.label}</strong><small>{rule.detail}</small></span>
        </label>
      {/each}
    </fieldset>
  </section>

  <section class="student-accommodations" id="network" aria-labelledby="network-title">
    <div class="student-detail-section-heading">
      <div><h2 id="network-title">Network check</h2><p>During a session, students' devices connect straight to this computer. Some school networks block that, so check it from your school's Wi-Fi.</p></div>
    </div>
    <NetworkCheck />
  </section>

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
