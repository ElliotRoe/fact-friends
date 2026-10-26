<script lang="ts">
  import Icon from "$lib/Icon.svelte";

  type Missed = { top: number; bottom: number; symbol: string; answer: string; correctAnswer: number };

  // The screen after handing in, for a practice link and a live class alike.
  export let passed: boolean;
  export let passMessage: string;
  export let timedOut = false;
  export let showScore = true;
  export let correct: number;
  export let total: number;
  // What to study, when the quiz hands answers back.
  export let missed: Missed[] = [];
  // What happens next, in a sentence.
  export let note = "";
</script>

<main class="quiz-page">
  <section class="quiz-results" aria-labelledby="results-title">
    <div class="results-badge"><Icon name={passed ? "star" : "smile"} size={34} /></div>
    <h1 id="results-title">{passed ? passMessage : "Nice try!"}</h1>
    {#if timedOut}<p class="results-note">Time’s up — your answers were handed in automatically.</p>{/if}
    {#if showScore}
      <div class="results-score"><strong>{correct}<small>/{total}</small></strong><span>correct</span></div>
    {/if}
    {#if missed.length}
      <section class="study-list" aria-labelledby="study-title">
        <h2 id="study-title">Study up on</h2>
        {#each missed as question}
          <p>
            <b>{question.top} {question.symbol} {question.bottom} = {question.correctAnswer}</b>
            <span>You answered: {question.answer || "nothing"}</span>
          </p>
        {/each}
      </section>
    {/if}
    {#if note}<p class="results-note">{note}</p>{/if}
    <slot />
  </section>
</main>
