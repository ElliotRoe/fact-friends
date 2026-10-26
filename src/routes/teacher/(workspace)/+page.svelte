<script lang="ts">
  import { goto } from "$app/navigation";
  import { onMount } from "svelte";
  import { account } from "$lib/account";
  import Icon from "$lib/Icon.svelte";
  import Mascot from "$lib/mascots/Mascot.svelte";
  import { copySessionLink } from "$lib/live/sessionLink";
  import { here, live, startSession, stopSession } from "$lib/live/host";
  import { release } from "$lib/progress";
  import { setJoiningRule } from "$lib/roster";
  import type { Account, JoiningRule } from "$lib/types";

  // Home is the session board: the code to join with, and a card for each
  // student who has joined. It can go up on the projector, so a card says
  // what the student is doing and never which step or level they're on.

  onMount(() => {
    if (!$account.settings.setupDone) goto("/teacher/setup", { replaceState: true });
  });

  type Card = "quiz" | "waiting" | "ready" | "done" | "nothing";
  const cardText: Record<Card, string> = {
    quiz: "Taking a quiz",
    waiting: "Waiting for you",
    ready: "Ready",
    done: "All done",
    nothing: "Nothing assigned",
  };

  // Steps the teacher hasn't released yet, on paths that wait for the teacher.
  function waitingFor(data: Account, studentId: string) {
    return data.enrollments.filter((enrollment) => {
      if (enrollment.studentId !== studentId || enrollment.status !== "active" || enrollment.released) return false;
      const path = data.paths.find((held) => held.id === enrollment.pathId);
      return Boolean(path?.steps.length && !path.selfPaced);
    });
  }

  function cardOf(data: Account, studentId: string, taking: boolean): Card {
    if (taking) return "quiz";
    if (waitingFor(data, studentId).length) return "waiting";
    const mine = data.enrollments.filter((enrollment) => enrollment.studentId === studentId);
    if (mine.some((enrollment) => enrollment.status === "active")) return "ready";
    return mine.length ? "done" : "nothing";
  }

  const cards = $derived(
    $here.flatMap(({ studentId, taking }) => {
      const student = $account.students.find((held) => held.id === studentId);
      return student ? [{ id: student.id, name: student.name, card: cardOf($account, student.id, taking) }] : [];
    }),
  );
  const waitingIds = $derived(cards.flatMap((card) => waitingFor($account, card.id).map((enrollment) => enrollment.id)));
  const running = $derived($live.status !== "off");
  const headings = { off: "NO SESSION", starting: "STARTING…", open: "SESSION IS LIVE", taken: "COULDN'T START", trouble: "RECONNECTING…" };
  const lights = { off: "", starting: "checking", open: "good", taken: "bad", trouble: "checking" };

  function releaseStudent(studentId: string) {
    release(waitingFor($account, studentId).map((enrollment) => enrollment.id));
  }

  let copied = $state(false);
  async function copy() {
    copied = await copySessionLink($account.settings.sessionCode);
    if (copied) setTimeout(() => (copied = false), 1800);
  }

  const rules: { id: JoiningRule; label: string }[] = [
    { id: "class-lists", label: "Class lists only" },
    { id: "ask", label: "Ask me first" },
    { id: "anyone", label: "Let anyone in" },
  ];

  // Full screen hides the sidebar so the board can go on the projector.
  let full = $state(false);
  function enterFullScreen() {
    full = true;
    document.documentElement.requestFullscreen?.().catch(() => {
      // Some browsers refuse; the board still fills the window.
    });
  }
  function leaveFullScreen() {
    full = false;
    if (document.fullscreenElement) void document.exitFullscreen();
  }
  function fullScreenChanged() {
    if (!document.fullscreenElement) full = false;
  }
</script>

<svelte:head><title>Home · Fact Friends</title></svelte:head>
<svelte:window onkeydown={(event) => event.key === "Escape" && full && leaveFullScreen()} />
<svelte:document onfullscreenchange={fullScreenChanged} />

<section class="session-board" class:full aria-labelledby="board-title">
  <header class="board-head">
    <div>
      <p class="board-eyebrow"><span class="light {lights[$live.status]}" aria-hidden="true"></span>{headings[$live.status]}</p>
      <h1 id="board-title">{running ? `${$live.connected} ${$live.connected === 1 ? "student" : "students"} here` : "Home"}</h1>
    </div>
    <div class="board-actions">
      {#if !full}
        {#if running}
          <button type="button" class="board-button quiet" onclick={stopSession}>Stop session</button>
        {:else}
          <button type="button" class="board-button" onclick={startSession}><Icon name="play" size={15} /> Start session</button>
        {/if}
      {/if}
      <button type="button" class="board-button quiet" onclick={full ? leaveFullScreen : enterFullScreen}>
        <Icon name={full ? "minimize" : "maximize"} size={15} />{full ? "Exit full screen" : "Full screen"}
      </button>
    </div>
  </header>

  <div class="board-code">
    <p>Go to <b>{location.host}</b> and type</p>
    <p class="board-code-number">{$account.settings.sessionCode}</p>
    {#if !full}
      <div class="board-code-tools">
        <button type="button" class="board-button quiet" onclick={copy}><Icon name={copied ? "check" : "copy"} size={15} />{copied ? "Link copied" : "Copy link"}</button>
        <label class="board-rule">
          New names
          <select value={$account.settings.joiningRule} onchange={(event) => setJoiningRule(event.currentTarget.value as JoiningRule)}>
            {#each rules as rule (rule.id)}<option value={rule.id}>{rule.label}</option>{/each}
          </select>
        </label>
      </div>
    {/if}
  </div>

  {#if $live.status === "taken"}
    <div class="board-empty"><p>Code {$account.settings.sessionCode} is already in use, by another Fact Friends tab on this computer or by another teacher. Close other Fact Friends tabs and start again, or get a new code in <a href="/teacher/settings">Settings</a>.</p></div>
  {:else if $live.status === "trouble"}
    <div class="board-empty"><p>This computer lost touch with the matchmaking server. It keeps trying, and students already here may carry on.</p></div>
  {/if}

  {#if !running}
    <div class="board-empty">
      <span class="board-mascots" aria-hidden="true"><Mascot kind="plus" size={56} /><Mascot kind="minus" size={56} /><Mascot kind="times" size={56} /><Mascot kind="divide" size={56} /></span>
      <p>Start a session when you're ready for students to join. Their quizzes come to this computer, so keep this tab open while it runs.</p>
    </div>
  {:else if !cards.length}
    <div class="board-empty"><p>Waiting for students to join…</p></div>
  {:else}
    <div class="board-release">
      <button type="button" class="board-button release-all" disabled={!waitingIds.length} onclick={() => release(waitingIds)}>
        <Icon name="unlock" size={16} /> Release all{waitingIds.length ? ` (${cards.filter((card) => card.card === "waiting").length})` : ""}
      </button>
      <span>{waitingIds.length ? "Or press a waiting student to release just them." : "Nobody is waiting for you right now."}</span>
    </div>
    <ul class="board-cards">
      {#each cards as card (card.id)}
        <li class="board-card {card.card}">
          {#if card.card === "waiting"}
            <button type="button" onclick={() => releaseStudent(card.id)} title={`Release ${card.name}`}>
              <strong>{card.name}</strong><span><Icon name="lock" size={13} /> {cardText[card.card]}</span>
            </button>
          {:else}
            <div><strong>{card.name}</strong><span>{cardText[card.card]}</span></div>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

{#if !$account.classes.length && !full}
  <aside class="board-hint">
    <Icon name="users" size={18} />
    <p>Add your class list so students can join by name. With no list, new names go to New students.</p>
    <a class="ghost-btn" href="/teacher/classes/new">Make a class</a>
  </aside>
{/if}

<style>
  .session-board {
    position: relative;
    display: grid;
    width: min(1040px, 100%);
    max-width: none;
    margin: 0 auto;
    gap: 22px;
    padding: 26px clamp(20px, 3vw, 34px) 30px;
    overflow: hidden;
    border-radius: 18px;
    background: linear-gradient(130deg, #7054dc, #9271eb);
    color: white;
  }

  .session-board.full {
    position: fixed;
    z-index: 50;
    inset: 0;
    width: auto;
    align-content: start;
    padding: 34px clamp(24px, 5vw, 70px);
    overflow-y: auto;
    border-radius: 0;
  }

  .board-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 14px;
  }

  .board-eyebrow {
    display: flex;
    align-items: center;
    gap: 9px;
    margin: 0 0 6px;
    color: #ddd4ff;
    font-size: 0.75rem;
    font-weight: 900;
    letter-spacing: 0.12em;
  }

  h1 {
    margin: 0;
    font-family: Fraunces, Georgia, serif;
    font-size: clamp(1.8rem, 3vw, 2.4rem);
  }

  .board-actions,
  .board-code-tools {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }

  .board-button {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    width: auto;
    margin: 0;
    padding: 10px 16px;
    border: 0;
    border-radius: 10px;
    background: white;
    box-shadow: 0 4px 0 rgba(44, 27, 111, 0.25);
    color: #4d399b;
    font: inherit;
    font-size: 0.9rem;
    font-weight: 800;
    cursor: pointer;
  }

  .board-button.quiet {
    border: 1px solid rgba(255, 255, 255, 0.3);
    background: rgba(255, 255, 255, 0.12);
    box-shadow: none;
    color: white;
  }

  .board-button:hover {
    transform: none;
    filter: brightness(1.05);
  }

  .board-button:disabled {
    opacity: 0.55;
    cursor: default;
  }

  .board-code {
    display: grid;
    justify-items: center;
    text-align: center;
  }

  .board-code p {
    margin: 0;
    color: #eee9ff;
  }

  .board-code-number {
    margin: 8px 0 16px !important;
    color: #ffbd70 !important;
    font-family: "DM Mono", monospace;
    font-size: clamp(3.6rem, 11vw, 8rem);
    font-weight: 500;
    letter-spacing: 0.08em;
    line-height: 0.9;
  }

  .full .board-code-number {
    font-size: clamp(4.5rem, 15vw, 11rem);
  }

  .board-rule {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: #eee9ff;
    font-size: 0.85rem;
    font-weight: 800;
  }

  .board-rule select {
    width: auto;
    padding: 8px 10px;
    border: 0;
    border-radius: 8px;
    font: inherit;
    font-size: 0.85rem;
  }

  .board-empty {
    display: grid;
    justify-items: center;
    gap: 12px;
    padding: 18px;
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.1);
    text-align: center;
  }

  .board-empty p {
    max-width: 34rem;
    margin: 0;
    color: #eee9ff;
    line-height: 1.5;
  }

  .board-empty a {
    color: white;
  }

  .board-mascots {
    display: flex;
    gap: 12px;
  }

  .board-release {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    color: #eee9ff;
    font-size: 0.88rem;
  }

  .release-all {
    padding: 12px 20px;
    font-size: 1rem;
  }

  .board-cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .board-card > * {
    display: grid;
    gap: 6px;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 14px 16px;
    border: 0;
    border-radius: 14px;
    background: white;
    box-shadow: none;
    color: #26233a;
    font: inherit;
    text-align: left;
  }

  .board-card strong {
    overflow: hidden;
    font-size: 1.05rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .board-card span {
    display: inline-flex;
    margin: 0;
    align-items: center;
    gap: 5px;
    justify-self: start;
    padding: 3px 9px;
    border-radius: 99px;
    background: #f1eef7;
    color: #625d72;
    font-size: 0.78rem;
    font-weight: 800;
  }

  .board-card.quiz span {
    background: #e5f4fb;
    color: #1f6a96;
  }

  .board-card.waiting > button {
    box-shadow: 0 0 0 3px #ffbd70;
    cursor: pointer;
  }

  .board-card.waiting > button:hover {
    transform: none;
    background: #fff7ea;
  }

  .board-card.waiting span {
    background: #fff0df;
    color: #9a5310;
  }

  .board-card.ready span {
    background: #eee9ff;
    color: #5439bb;
  }

  .board-card.done span {
    background: #dff1e2;
    color: #2d7a3e;
  }

  .board-hint {
    display: flex;
    width: min(1040px, 100%);
    margin-inline: auto;
    align-items: center;
    gap: 12px;
    margin-top: 18px;
    padding: 14px 16px;
    border: 1px solid #e8e2ef;
    border-radius: 12px;
    background: #fffdfa;
    color: #3c3852;
  }

  .board-hint p {
    flex: 1;
    margin: 0;
  }

  .board-hint a {
    padding: 8px 12px;
    text-decoration: none;
  }

  @media (max-width: 600px) {
    .board-hint {
      flex-wrap: wrap;
    }
  }
</style>
