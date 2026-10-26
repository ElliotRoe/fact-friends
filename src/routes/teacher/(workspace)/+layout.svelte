<script lang="ts">
  import { page } from "$app/state";
  import { account, findClass } from "$lib/account";
  import Icon from "$lib/Icon.svelte";
  import { backupIsDue, downloadBackup } from "$lib/backup";
  import ConnectionStatus from "$lib/connection/ConnectionStatus.svelte";
  import Knocks from "$lib/live/Knocks.svelte";
  import { live, resumeLive } from "$lib/live/host";
  import { onMount } from "svelte";

  let { children } = $props();

  // The class the dropdown shows: the one being looked at, or else the last
  // one opened, so Quizzes and Learning paths still know where "back" is.
  const lastClassKey = "fact-friends.lastClass";
  let remembered = $state(readLastClass());
  function readLastClass() {
    try {
      return localStorage.getItem(lastClassKey) ?? "";
    } catch {
      return "";
    }
  }
  $effect(() => {
    const viewing = page.params.id;
    if (!viewing) return;
    remembered = viewing;
    try {
      localStorage.setItem(lastClassKey, viewing);
    } catch {
      // Only a convenience.
    }
  });

  const current = $derived(findClass($account, page.params.id ?? remembered) ?? $account.classes[0]);
  const path = $derived(page.url.pathname);
  let menuOpen = $state(false);
  let showingHelp = $state(false);

  // A class left live before a reload carries on.
  onMount(resumeLive);

  // Students' quizzes come to this tab while a class is live, so closing it asks first.
  function askBeforeLeaving(event: BeforeUnloadEvent) {
    if (!$live.classId) return;
    event.preventDefault();
    event.returnValue = "";
  }

  function closeMenuOutside(node: HTMLElement) {
    const handleClick = (event: MouseEvent) => {
      if (menuOpen && !node.contains(event.target as Node)) menuOpen = false;
    };
    document.addEventListener("click", handleClick);
    return { destroy: () => document.removeEventListener("click", handleClick) };
  }

  function closeWithEscape(event: KeyboardEvent) {
    if (event.key !== "Escape") return;
    menuOpen = false;
    showingHelp = false;
  }
</script>

<svelte:window onkeydown={closeWithEscape} onbeforeunload={askBeforeLeaving} />

<div class="class-workspace">
  <aside class="class-sidebar">
    <a class="workspace-brand" href="/teacher"><span class="brand-mark">+</span> Fact Friends</a>
    <div class="class-picker" use:closeMenuOutside>
      <button class="class-switcher" type="button" aria-haspopup="menu" aria-expanded={menuOpen} onclick={() => (menuOpen = !menuOpen)}>
        <span>{current?.name[0] ?? "+"}</span>
        <div><strong>{current?.name ?? "No classes yet"}</strong><small>{current ? `Class code ${current.classCode}` : "Make your first class"}</small></div>
        <Icon name="chevron-down" size={16} />
      </button>
      {#if menuOpen}
        <div class="class-picker-menu" role="menu">
          {#each $account.classes as classRoom (classRoom.id)}
            <a role="menuitem" href={`/teacher/classes/${classRoom.id}`} class:active={classRoom.id === current?.id} onclick={() => (menuOpen = false)}>
              <span>{classRoom.name[0]}</span>{classRoom.name}
            </a>
          {/each}
          <a role="menuitem" class="class-picker-new" href="/teacher/classes/new" onclick={() => (menuOpen = false)}><Icon name="plus" size={15} /> New class</a>
        </div>
      {/if}
    </div>
    <nav aria-label="Teacher pages">
      {#if current}
        <a class:active={path.startsWith(`/teacher/classes/${current.id}`)} href={`/teacher/classes/${current.id}`}><span><Icon name="users" size={17} /></span> Roster</a>
      {/if}
      <a class:active={path.startsWith("/teacher/paths")} href="/teacher/paths"><span><Icon name="route" size={17} /></span> Learning paths</a>
      <a class:active={path.startsWith("/teacher/quizzes")} href="/teacher/quizzes"><span><Icon name="clipboard-list" size={17} /></span> Quizzes</a>
    </nav>
    <div class="sidebar-bottom">
    <ConnectionStatus />
    <nav class="sidebar-foot" aria-label="Settings and help">
      <a class:active={path.startsWith("/teacher/settings")} href="/teacher/settings"><span><Icon name="settings" size={17} /></span> Settings</a>
      <button class="sidebar-help" type="button" aria-label="Help" aria-haspopup="dialog" onclick={() => (showingHelp = true)}><Icon name="circle-question-mark" size={22} /></button>
    </nav>
    </div>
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
