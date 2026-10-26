<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import { page } from "$app/state";
  import Icon from "$lib/Icon.svelte";
  import IconGlyph from "$lib/IconGlyph.svelte";
  import QuizSheet from "$lib/QuizSheet.svelte";
  import QuizResults from "$lib/QuizResults.svelte";
  import { shadeClass } from "$lib/shades";
  import { formatTimeLimit } from "$lib/timeLimit";
  import Mascot from "$lib/mascots/Mascot.svelte";
  import { markAnswers, missedQuestions } from "$lib/marking";
  import type { FinishedQuiz, Outcome } from "$lib/progress";
  import type { ToStudent, Work } from "$lib/live/messages";
  import {
    connectToSession,
    forgetIdentity,
    holdResult,
    letGo,
    rememberIdentity,
    rememberedIdentity,
    waitingResults,
    type SessionLink,
    type LinkStatus,
  } from "$lib/live/student";

  // A student in a session. Their device talks straight to the teacher's
  // computer, which holds the class lists and everyone's progress. See
  // docs/adr/0003 and docs/adr/0006.
  const sessionCode = page.params.code ?? "";

  let status = $state<LinkStatus>("connecting");
  let link: SessionLink | null = null;

  // Who this is, once the teacher's computer has said so.
  let me = $state<Extract<ToStudent, { type: "welcome" }> | null>(null);
  let name = $state(rememberedIdentity(sessionCode)?.name ?? "");
  let remember = $state(true);
  let askedToJoin = $state(false);
  let askingTeacher = $state(false);
  let turnedAway = $state("");
  // The name is on more than one class list, so the student picks theirs.
  let classChoices = $state<{ studentId: string; className: string }[]>([]);

  // The quiz being sat, and then its results.
  let sitting = $state<Work | null>(null);
  let finished = $state<{ result: FinishedQuiz; work: Work; timedOut: boolean; outcome: Outcome | null } | null>(null);

  function sayHello(studentId?: string) {
    const known = rememberedIdentity(sessionCode);
    link?.send({ type: "hello", name: known?.name ?? name, studentId: studentId ?? known?.studentId });
  }

  function pickClass(studentId: string) {
    classChoices = [];
    sayHello(studentId);
  }

  function onMessage(message: ToStudent) {
    if (message.type === "welcome") {
      me = message;
      askingTeacher = false;
      turnedAway = "";
      classChoices = [];
      rememberIdentity({ sessionCode, studentId: message.studentId, name: message.studentName }, remember);
    } else if (message.type === "asking-teacher") {
      askingTeacher = true;
    } else if (message.type === "which-class") {
      classChoices = message.choices;
    } else if (message.type === "turned-away") {
      askingTeacher = false;
      askedToJoin = false;
      turnedAway = message.message;
      forgetIdentity();
    } else if (message.type === "recorded") {
      letGo(Object.keys(message.outcomes));
      const outcome = finished ? message.outcomes[finished.result.id] : undefined;
      if (finished && outcome) finished = { ...finished, outcome };
    }
  }

  function onStatus(next: LinkStatus) {
    status = next;
    if (next !== "connected") return;
    // Anything finished on this device while the teacher's computer was out
    // of reach goes first, whoever it belongs to.
    const waiting = waitingResults(sessionCode);
    if (waiting.length) link?.send({ type: "results", results: waiting });
    if (rememberedIdentity(sessionCode) || askedToJoin) sayHello();
  }

  onMount(async () => {
    link = await connectToSession(sessionCode, { onStatus, onMessage });
  });
  onDestroy(() => link?.close());

  // The teacher's board shows who is taking a quiz right now.
  const myId = $derived(me?.studentId);
  $effect(() => {
    if (status === "connected" && myId) link?.send({ type: "quiz", taking: sitting !== null });
  });

  function join(event: SubmitEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    askedToJoin = true;
    turnedAway = "";
    if (status === "connected") sayHello();
  }

  function notMe() {
    forgetIdentity();
    me = null;
    name = "";
    askedToJoin = false;
    classChoices = [];
  }

  function handIn(work: Work, handIn: { answers: string[]; secondsRemaining: number; timedOut: boolean }) {
    if (!me) return;
    const marked = markAnswers(work.quiz.problems, handIn.answers);
    const result: FinishedQuiz = {
      id: crypto.randomUUID(),
      studentId: me.studentId,
      pathId: work.pathId,
      stepId: work.stepId,
      correct: marked.correct,
      total: marked.total,
      completedAt: new Date().toISOString(),
      secondsRemaining: handIn.secondsRemaining,
      responses: marked.responses,
    };
    // Saved here first, so nothing is lost if the connection drops right now.
    holdResult(sessionCode, result);
    link?.send({ type: "results", results: waitingResults(sessionCode) });
    // Until the teacher's computer answers, this step isn't open again.
    me = { ...me, work: me.work.map((item) => (item.pathId === work.pathId ? { ...item, released: false } : item)) };
    sitting = null;
    finished = { result, work, timedOut: handIn.timedOut, outcome: null };
  }

  function percentOf(result: FinishedQuiz) {
    return result.total ? Math.round((result.correct / result.total) * 100) : 0;
  }

  function nextNote(done: NonNullable<typeof finished>) {
    if (!done.outcome) {
      return status === "connected"
        ? "Sending your work to your teacher…"
        : "Your work is saved on this device. It will reach your teacher next time you join their session here.";
    }
    if (done.outcome.finishedPath) return `You finished ${done.work.pathName}. Every step is done!`;
    if (done.outcome.leveledUp) return `Next quiz: ${done.outcome.nextQuizTitle}`;
    if (done.outcome.passed) return "Your teacher has your work.";
    return "You'll need to retake this quiz before moving on. It will stay as your next step.";
  }

  function secondsFor(work: Work) {
    return work.quiz.timeLimitSeconds ? work.quiz.timeLimitSeconds + (me?.extraTimeMinutes ?? 0) * 60 : 0;
  }

  const activeWork = $derived(me?.work.filter((work) => work.status === "active") ?? []);
  const doneWork = $derived(me?.work.filter((work) => work.status === "completed") ?? []);
  // Everything left to do is waiting for the teacher to release it.
  const allWaiting = $derived(activeWork.length > 0 && activeWork.every((work) => !work.released));
</script>

<svelte:head><title>{me?.studentName ?? "Join"} · Fact Friends</title></svelte:head>

{#if sitting && me}
  {@const work = sitting}
  <QuizSheet
    title={work.quiz.title}
    eyebrow={`${work.pathName.toUpperCase()} · STEP ${work.position} OF ${work.totalSteps}`}
    problems={work.quiz.problems}
    timeLimitSeconds={work.quiz.timeLimitSeconds}
    extraTimeMinutes={me.extraTimeMinutes}
    allowIncompleteAnswers={me.allowIncompleteAnswers}
    oneAtATime={work.oneAtATime}
    timerStorageKey={`quiz-deadline:${me.studentId}:${work.stepId}`}
    onHandIn={(answers) => handIn(work, answers)}
  />
{:else if finished}
  {@const done = finished}
  <QuizResults
    passed={done.outcome?.passed ?? percentOf(done.result) >= done.work.passPercentage}
    passMessage={done.work.quiz.passMessage}
    timedOut={done.timedOut}
    showScore={done.work.quiz.showScore}
    correct={done.result.correct}
    total={done.result.total}
    missed={done.work.showAnswers ? missedQuestions(done.result.responses) : []}
    note={nextNote(done)}
  >
    <button class="results-home practice-again" type="button" onclick={() => (finished = null)}>Back to my quizzes <Icon name="arrow-right" size={16} /></button>
  </QuizResults>
{:else if me}
  <main class="student-page">
    <a class="brand" href="/" aria-label="Fact Friends home"><span class="brand-mark">+</span><span>Fact Friends</span></a>
    <div class="student-sign-out"><button type="button" onclick={notMe}>Not you?</button></div>

    <div class="student-home">
      {#if status !== "connected"}
        <p class="message live-lost" role="status"><Icon name="wifi-off" size={16} /> Can't reach your teacher's computer right now. Still trying…</p>
      {/if}
      <header class="student-greeting">
        <p class="eyebrow">YOUR PRACTICE</p>
        <h1>Hello {me.studentName}</h1>
        {#if me.className}<p>{me.className}</p>{/if}
      </header>

      {#if allWaiting}
        <section class="student-waiting" aria-live="polite">
          <Mascot kind="divide" size={96} />
          <div><h2>Waiting for your teacher</h2><p>Your next quiz opens when your teacher says go. Hang tight. This page will change by itself.</p></div>
        </section>
      {/if}

      <section aria-labelledby="for-you-title">
        <div class="student-section-heading"><h2 id="for-you-title">For you</h2><p>Practice your teacher lined up.</p></div>
        {#if activeWork.length}
          <div class="assigned-grid">
            {#each activeWork as work (work.pathId)}
              <article class={`assigned-card ${shadeClass(work.shade)}`} class:attempt-waiting={!work.released}>
                <span class="assigned-symbol"><IconGlyph name={work.icon || null} fallback="clipboard-list" size={22} /></span>
                <h3>{work.quiz.title}</h3>
                <p class="assigned-path">{work.pathName} · step {work.position} of {work.totalSteps}</p>
                <p class="assigned-meta">{work.quiz.problems.length} questions{secondsFor(work) ? ` · ${formatTimeLimit(secondsFor(work))}` : ""}</p>
                {#if work.released && status === "connected"}
                  <button class="start-quiz" type="button" onclick={() => (sitting = work)}>Start quiz <Icon name="arrow-right" size={16} /></button>
                {:else}
                  <p class="waiting-for-release"><Icon name="lock" size={15} /> Waiting for your teacher</p>
                {/if}
              </article>
            {/each}
          </div>
        {:else}
          <p class="student-empty">Nothing to practice just yet. Your teacher will send something soon.</p>
        {/if}
      </section>

      {#if doneWork.length}
        <section aria-labelledby="done-title">
          <div class="student-section-heading"><h2 id="done-title">Finished</h2><p>Learning paths you've completed.</p></div>
          <div class="history-list">
            {#each doneWork as work (work.pathId)}
              <article class={`history-row ${shadeClass(work.shade)}`}>
                <span class="history-symbol"><IconGlyph name={work.icon || null} fallback="route" size={18} /></span>
                <div class="history-name"><strong>{work.pathName}</strong><small>All {work.totalSteps} steps</small></div>
                <span class="history-badge passed"><Icon name="check" size={13} /> Done</span>
              </article>
            {/each}
          </div>
        </section>
      {/if}
    </div>
  </main>
{:else}
  <main>
    <a class="brand" href="/" aria-label="Fact Friends home"><span class="brand-mark">+</span><span>Fact Friends</span></a>
    <section class="join-card" aria-labelledby="name-title">
      {#if askingTeacher}
        <div class="icon"><Icon name="smile" size={26} /></div>
        <h1 id="name-title">Asking your teacher…</h1>
        <p class="intro">"{name}" isn't on a class list yet, so your teacher is checking. This page will move on by itself.</p>
      {:else if classChoices.length}
        <div class="icon"><Icon name="users" size={26} /></div>
        <h1 id="name-title">Which class are you in?</h1>
        <p class="intro">There's more than one "{name}". Pick your class.</p>
        <div class="class-choices">
          {#each classChoices as choice (choice.studentId)}
            <button type="button" onclick={() => pickClass(choice.studentId)}>{choice.className} <span><Icon name="arrow-right" size={17} /></span></button>
          {/each}
        </div>
        <p class="help">Not you? <button type="button" class="text-link" onclick={notMe}>Type a different name</button></p>
      {:else if status === "unreachable" && (askedToJoin || rememberedIdentity(sessionCode))}
        <div class="icon"><Icon name="wifi-off" size={26} /></div>
        <h1 id="name-title">Your teacher's session isn't open right now</h1>
        <p class="intro">We can't reach your teacher's computer. Check the code is <b>{sessionCode}</b>, and that your teacher has started the session. This page keeps trying.</p>
        <p class="help">Wrong class? <a href="/">Enter a different code</a></p>
      {:else}
        <div class="icon"><Icon name="smile" size={26} /></div>
        <p class="eyebrow">CODE {sessionCode}</p>
        <h1 id="name-title">What's your name?</h1>
        <p class="intro">Enter your first and last name to join your class.</p>
        <form onsubmit={join}>
          <label for="student-name">Your name</label>
          <input id="student-name" bind:value={name} autocomplete="name" placeholder="First and last name" />
          <label class="remember-row" for="remember-me">
            <input id="remember-me" type="checkbox" bind:checked={remember} />
            <span>Remember me on this device</span>
          </label>
          {#if turnedAway}<p class="message error" role="alert">{turnedAway}</p>{/if}
          {#if status === "unreachable"}<p class="message error" role="status">We can't reach your teacher right now. Check the code, and that your teacher has started the session.</p>{/if}
          <button type="submit" disabled={!name.trim() || (askedToJoin && !turnedAway)}>{askedToJoin && !turnedAway ? "Joining..." : "Join class"} <span><Icon name="arrow-right" size={17} /></span></button>
        </form>
        <p class="help">Wrong class? <a href="/">Enter a different code</a></p>
      {/if}
    </section>
  </main>
{/if}
