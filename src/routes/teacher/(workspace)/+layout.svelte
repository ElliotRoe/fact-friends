<script lang="ts">
  import { page } from "$app/state";
  import { account, newStudentsId, studentsIn } from "$lib/account";
  import Icon from "$lib/Icon.svelte";
  import { backupIsDue, downloadBackup } from "$lib/backup";
  import Knocks from "$lib/live/Knocks.svelte";
  import StatusBox from "$lib/live/StatusBox.svelte";
  import { live, resumeSession } from "$lib/live/host";
  import { onMount } from "svelte";

  let { children } = $props();

  // The class last opened, so the learning path page can start filtered to it.
  $effect(() => {
    const viewing = page.params.id;
    if (!viewing || viewing === newStudentsId) return;
    try {
      localStorage.setItem("fact-friends.lastClass", viewing);
    } catch {
      // Only a convenience.
    }
  });

  const path = $derived(page.url.pathname);
  const newStudents = $derived(studentsIn($account, "").length);
  let classesOpen = $state(true);
  let showingHelp = $state(false);

  // A session left running before a reload carries on.
  onMount(resumeSession);

  // Students' quizzes come to this tab during a session, so closing it asks first.
  function askBeforeLeaving(event: BeforeUnloadEvent) {
    if ($live.status === "off") return;
    event.preventDefault();
    event.returnValue = "";
  }

  function closeWithEscape(event: KeyboardEvent) {
    if (event.key === "Escape") showingHelp = false;
  }
</script>

<svelte:window onkeydown={closeWithEscape} onbeforeunload={askBeforeLeaving} />

<div class="class-workspace">
  <aside class="class-sidebar">
    <a class="workspace-brand" href="/teacher"><span class="brand-mark">+</span> Fact Friends</a>
    <StatusBox />
    <nav aria-label="Teacher pages">
      <a class:active={path === "/teacher"} href="/teacher"><span><Icon name="house" size={17} /></span> Home</a>
      <button class="nav-toggle" type="button" aria-expanded={classesOpen} onclick={() => (classesOpen = !classesOpen)}>
        <span><Icon name="users" size={17} /></span> Classes <i class="nav-chevron"><Icon name="chevron-down" size={15} /></i>
      </button>
      {#if classesOpen}
        <div class="nav-sub">
          {#each $account.classes as classRoom (classRoom.id)}
            <a class:active={path.startsWith(`/teacher/classes/${classRoom.id}`)} href={`/teacher/classes/${classRoom.id}`}>{classRoom.name}</a>
          {/each}
          {#if newStudents || path.startsWith(`/teacher/classes/${newStudentsId}`)}
            <a class:active={path.startsWith(`/teacher/classes/${newStudentsId}`)} href={`/teacher/classes/${newStudentsId}`}>New students <b class="nav-count">{newStudents}</b></a>
          {/if}
          <a class="nav-add" href="/teacher/classes/new"><Icon name="plus" size={14} /> New class</a>
        </div>
      {/if}
      <a class:active={path.startsWith("/teacher/paths")} href="/teacher/paths"><span><Icon name="route" size={17} /></span> Learning paths</a>
      <a class:active={path.startsWith("/teacher/quizzes")} href="/teacher/quizzes"><span><Icon name="clipboard-list" size={17} /></span> Quizzes</a>
    </nav>
    <nav class="sidebar-foot" aria-label="Settings and help">
      <a class:active={path.startsWith("/teacher/settings")} href="/teacher/settings"><span><Icon name="settings" size={17} /></span> Settings</a>
      <button class="sidebar-help" type="button" aria-label="Help" aria-haspopup="dialog" onclick={() => (showingHelp = true)}><Icon name="circle-question-mark" size={22} /></button>
    </nav>
  </aside>
  <main class="workspace-content">
    {#if backupIsDue($account)}
      <aside class="backup-reminder">
        <Icon name="download" size={18} />
        <p>Everything you've made lives only on this computer. It's been a while since your last backup, so download one in case this browser's data is ever cleared.</p>
        <button class="ghost-btn" type="button" onclick={downloadBackup}>Download backup</button>
      </aside>
    {/if}
    {@render children()}
  </main>
</div>

<Knocks />

{#if showingHelp}
  <div class="help-dialog-backdrop" role="presentation" onclick={(event) => event.target === event.currentTarget && (showingHelp = false)}>
    <div class="help-dialog" role="dialog" aria-modal="true" aria-labelledby="help-dialog-title" tabindex="-1">
      <header><h2 id="help-dialog-title">Need a hand?</h2><button type="button" aria-label="Close help" onclick={() => (showingHelp = false)}><Icon name="x" size={18} /></button></header>
      <p>If you are running into trouble or have suggestions, email us at <a href="mailto:support@teacher.dev?subject=Fact%20Friends%20help">support@teacher.dev</a>.</p>
    </div>
  </div>
{/if}
