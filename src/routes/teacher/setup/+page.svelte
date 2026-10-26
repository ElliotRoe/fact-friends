<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { change } from "$lib/account";
  import { readBackup, restoreBackup } from "$lib/backup";
  import { checkConnection, connection } from "$lib/connection/check.svelte";
  import Icon from "$lib/Icon.svelte";
  import { pushToast } from "$lib/toasts";

  // First-time setup. It starts with where everything lives (this computer),
  // offers a backup for teachers moving from the old hosted Fact Friends, and
  // ends by checking the school network can run sessions, so nobody finds
  // out in front of a class.
  const stage = $derived(page.url.searchParams.get("stage") === "network" ? "network" : "welcome");
  let onSchoolWifi = $state<boolean | null>(null);

  async function restore(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    const result = readBackup(await file.text());
    if (!result.ok) {
      pushToast("error", "That backup couldn't be restored.", result.message);
      return;
    }
    restoreBackup(result.account);
    pushToast("success", "Welcome back! Your classes are here.");
    goto("/teacher/setup?stage=network");
  }

  function answerWifi(yes: boolean) {
    onSchoolWifi = yes;
    if (yes) void checkConnection();
  }

  function finish() {
    change((data) => (data.settings.setupDone = true));
    goto("/teacher");
  }
</script>

<svelte:head><title>Welcome · Fact Friends</title></svelte:head>

<main class="setup-page">
  <a class="brand" href="/"><span class="brand-mark">+</span><span>Fact Friends</span></a>
  <section class="class-setup welcome-setup" aria-labelledby="setup-title">
    {#if stage === "welcome"}
      <p class="eyebrow">WELCOME</p>
      <h1 id="setup-title">Let's get your class practicing</h1>
      <p class="intro">There's no account to make. Fact Friends keeps your classes, quizzes and students' progress <b>on this computer only</b>, so no student data is stored anywhere else.</p>

      <section class="setup-section">
        <div class="mode-grid">
          <a class="setup-choice" href="/teacher/classes/new"><strong><Icon name="plus" size={16} /> Start fresh</strong><small>Make your first class. Ready-made learning paths for all four operations are already in your library.</small></a>
          <label class="setup-choice"><strong><Icon name="upload" size={16} /> Restore a backup</strong><small>Moving from the old Fact Friends, or from another computer? Choose the backup file you were sent.</small><input class="sr-only" type="file" accept=".json,application/json" onchange={restore} /></label>
        </div>
      </section>
    {:else}
      <p class="eyebrow">ONE LAST THING</p>
      <h1 id="setup-title">Will sessions work at your school?</h1>
      <p class="intro">During a session, students' devices connect straight to this computer. Some school networks block that, so it's worth checking before you try it with a class. Practice links work either way.</p>

      <section class="setup-section">
        <h2>Are you on your school's Wi-Fi right now?</h2>
        <div class="mode-grid">
          <button type="button" class:chosen={onSchoolWifi === true} aria-pressed={onSchoolWifi === true} onclick={() => answerWifi(true)}><strong>Yes, I'm at school</strong><small>Check this network now.</small></button>
          <button type="button" class:chosen={onSchoolWifi === false} aria-pressed={onSchoolWifi === false} onclick={() => answerWifi(false)}><strong>No, I'm somewhere else</strong><small>Check once you're at school.</small></button>
        </div>
      </section>

      {#if onSchoolWifi === false}
        <aside class="network-result">
          <span class="light" aria-hidden="true"></span>
          <div><strong>Check again at school</strong><p>When you're on your school's Wi-Fi, open Settings in Fact Friends and look under Network check. It tells you whether sessions will work there.</p></div>
        </aside>
      {:else if onSchoolWifi && (connection.running || !connection.verdict)}
        <aside class="network-result"><span class="light checking" aria-hidden="true"></span><div><strong>Checking your school network…</strong><p>This takes a few seconds.</p></div></aside>
      {:else if onSchoolWifi && connection.verdict}
        {@const verdict = connection.verdict}
        <aside class="network-result {verdict.level}">
          <span class="light {verdict.level}" aria-hidden="true"></span>
          <div>
            <strong>{verdict.level === "good" ? "Sessions will work here." : verdict.level === "partial" ? "Sessions should work here, mostly." : "Your school network blocks sessions."}</strong>
            <p>{verdict.level === "good" ? "Students on this network can join your session from their devices." : verdict.level === "partial" ? "Most students will connect. If a few can't, the network check in Settings has a report to send your IT team." : "Practice links still work. The network check in Settings has a report you can send your IT team so they can unblock it."}</p>
            {#if verdict.advice}<p class="network-advice">{verdict.advice}</p>{/if}
          </div>
        </aside>
      {/if}

      <button class="create-class" type="button" disabled={onSchoolWifi === null} onclick={finish}>Go to Home <span><Icon name="arrow-right" size={17} /></span></button>
    {/if}
  </section>
</main>
