<script lang="ts">
  import Icon from "$lib/Icon.svelte";
  import { onDestroy, onMount } from "svelte";
  import { symbolFor, type Problem } from "$lib/quizProblems";

  // The sheet a student sits, for a practice link and a live class alike. It
  // only collects answers; whoever shows it decides what handing in means.
  export let title: string;
  export let eyebrow: string;
  export let problems: Problem[];
  export let timeLimitSeconds: number;
  export let extraTimeMinutes = 0;
  export let allowIncompleteAnswers = true;
  export let oneAtATime = false;
  // Where the deadline is kept, so a reload does not restart the clock.
  export let timerStorageKey: string;
  export let error = "";
  export let onHandIn: (handIn: { answers: string[]; secondsRemaining: number; timedOut: boolean }) => void;

  let answers: string[] = [];
  let current = 0;
  let fields: HTMLInputElement[] = [];
  $: lastQuestion = current >= problems.length - 1;

  function goTo(index: number) {
    current = Math.min(Math.max(0, index), problems.length - 1);
    // Land in the answer box, so a student can keep typing without reaching for the mouse.
    setTimeout(() => fields[current]?.focus(), 0);
  }
  // Every answer is a whole, non-negative number, so nothing else belongs in the
  // box. Letters and symbols are dropped as they are typed or pasted.
  function onAnswerInput(event: Event, index: number) {
    const field = event.currentTarget as HTMLInputElement;
    const digits = field.value.replace(/\D/g, "");
    if (digits !== field.value) {
      // Rewriting the value drops the caret at the end, so put it back where the
      // student was typing: as many digits along as they had in front of them.
      const caret = field.selectionStart ?? field.value.length;
      const kept = field.value.slice(0, caret).replace(/\D/g, "").length;
      field.value = digits;
      field.setSelectionRange(kept, kept);
    }
    answers[index] = digits;
  }
  // Enter moves on rather than handing the quiz in early.
  function onAnswerKeydown(event: KeyboardEvent) {
    if (event.key !== "Enter" || !oneAtATime || lastQuestion) return;
    event.preventDefault();
    goTo(current + 1);
  }

  // A quiz with no time limit stays untimed, even for a student with extra time.
  // The accommodation is still set in whole minutes, so it converts on the way in.
  const secondsAllowed = timeLimitSeconds ? timeLimitSeconds + extraTimeMinutes * 60 : 0;
  let secondsLeft = secondsAllowed;
  let handingIn = false;
  let ticker = 0;
  let deadline = 0;

  $: answered = problems.filter((_, index) => (answers[index] ?? "").trim() !== "").length;
  $: canHandIn = allowIncompleteAnswers || answered === problems.length;
  $: clock = `${Math.floor(Math.max(0, secondsLeft) / 60)}:${String(Math.max(0, secondsLeft) % 60).padStart(2, "0")}`;

  // Time is up: hand the quiz in exactly as it stands.
  onMount(() => {
    if (!secondsLeft) return;
    let savedDeadline = 0;
    try {
      savedDeadline = Number(localStorage.getItem(timerStorageKey));
      deadline = Number.isFinite(savedDeadline) && savedDeadline > 0 ? savedDeadline : Date.now() + secondsLeft * 1000;
      localStorage.setItem(timerStorageKey, String(deadline));
    } catch {
      deadline = Date.now() + secondsLeft * 1000;
    }

    updateClock();
    if (!secondsLeft) {
      handIn(true);
      return;
    }
    ticker = window.setInterval(() => {
      updateClock();
      if (secondsLeft <= 0) handIn(true);
    }, 1000);
  });
  onDestroy(stopClock);
  function updateClock() {
    secondsLeft = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  }
  function stopClock() {
    if (ticker) window.clearInterval(ticker);
    ticker = 0;
  }

  function handIn(timedOut = false) {
    if (handingIn) return;
    handingIn = true;
    stopClock();
    try {
      localStorage.removeItem(timerStorageKey);
    } catch {
      // Nothing to tidy.
    }
    onHandIn({ answers: problems.map((_, index) => answers[index] ?? ""), secondsRemaining: Math.max(0, secondsLeft), timedOut });
  }
</script>

<main class="quiz-page">
  <form class="quiz-sheet" on:submit|preventDefault={() => handIn()}>
    <header class="quiz-head">
      <div>
        <p class="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
      </div>
    </header>

    <div class="quiz-grid" class:one-at-a-time={oneAtATime}>
      {#each problems as problem, index}
        <div class="quiz-problem" class:showing={!oneAtATime || index === current}>
          <span class="quiz-num">{index + 1}</span>
          <div class="quiz-stack"><b>{problem.top}</b><b>{symbolFor(problem.op)} {problem.bottom}</b><i></i></div>
          <input
            class="quiz-answer"
            bind:value={answers[index]}
            bind:this={fields[index]}
            on:keydown={onAnswerKeydown}
            on:input={(event) => onAnswerInput(event, index)}
            inputmode="numeric"
            maxlength="6"
            autocomplete="off"
            aria-label={`Question ${index + 1}: ${problem.top} ${symbolFor(problem.op)} ${problem.bottom}`}
          />
        </div>
      {/each}
    </div>

    {#if error}<p class="message error" role="alert">{error}</p>{/if}

    <!-- The bar the student always has in front of them: how long is left and
         how far along they are, beside the button that hands the quiz in. -->
    <footer class="quiz-foot">
      <div class="quiz-foot-inner">
        <div class="quiz-foot-status">
          {#if secondsAllowed}
            <span class="quiz-clock" class:low={secondsLeft <= 15}><Icon name="clock" size={16} /> {clock}</span>
          {/if}
          <span class="quiz-progress">
            {oneAtATime ? `Question ${current + 1} of ${problems.length}` : `${answered} of ${problems.length} answered`}
          </span>
        </div>

        <div class="quiz-foot-actions">
          {#if oneAtATime}
            <button class="quiz-back" type="button" disabled={current === 0} on:click={() => goTo(current - 1)}><Icon name="arrow-left" size={16} /> Back</button>
          {/if}
          {#if oneAtATime && !lastQuestion}
            <button class="hand-in" type="button" on:click={() => goTo(current + 1)}>Next <Icon name="arrow-right" size={16} /></button>
          {:else}
            {#if !canHandIn}<span class="quiz-foot-note">Answer every question to hand this in.</span>{/if}
            <button class="hand-in" type="submit" disabled={handingIn || !canHandIn}>Hand in <Icon name="arrow-right" size={16} /></button>
          {/if}
        </div>
      </div>
    </footer>
  </form>
</main>
