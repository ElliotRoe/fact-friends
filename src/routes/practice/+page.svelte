<script lang="ts">
  import { onMount } from "svelte";
  import Icon from "$lib/Icon.svelte";
  import QuizSheet from "$lib/QuizSheet.svelte";
  import QuizResults from "$lib/QuizResults.svelte";
  import { markAnswers, missedQuestions } from "$lib/marking";
  import { readPracticeLink, type PracticeQuiz } from "$lib/practiceLink";
  import { renderResultPdf, type PracticeResult } from "$lib/quizPdf";
  import { fileNameFor, saveFile } from "$lib/downloads";

  // A practice link: one quiz, carried in the link itself. The student types
  // their name, sits the quiz, and downloads a Result PDF to hand in however
  // their teacher asks. Nothing is sent anywhere. See docs/adr/0004.
  let quiz: PracticeQuiz | null = null;
  let broken = false;
  let name = "";
  let started = false;
  let result: PracticeResult | null = null;
  let passed = false;

  onMount(async () => {
    quiz = await readPracticeLink(location.hash);
    broken = !quiz;
  });

  function start() {
    if (name.trim()) started = true;
  }

  function finish(handIn: { answers: string[]; secondsRemaining: number; timedOut: boolean }) {
    if (!quiz) return;
    const marked = markAnswers(quiz.problems, handIn.answers);
    // Practice has no pass mark of its own, so it uses the usual one.
    passed = marked.total > 0 && marked.correct / marked.total >= 0.8;
    result = {
      studentName: name.trim(),
      quizTitle: quiz.title,
      completedAt: new Date().toISOString(),
      correct: marked.correct,
      total: marked.total,
      secondsTaken: quiz.timeLimitSeconds ? quiz.timeLimitSeconds - handIn.secondsRemaining : null,
      timedOut: handIn.timedOut,
      responses: marked.responses,
    };
  }

  async function download() {
    if (result) saveFile(await renderResultPdf(result), fileNameFor(`${result.studentName} ${result.quizTitle}`));
  }

  function again() {
    result = null;
  }
</script>

<svelte:head><title>{quiz?.title ?? "Practice"} · Fact Friends</title></svelte:head>

{#if broken}
  <main class="with-footer">
    <section class="join-card" aria-labelledby="broken-title">
      <div class="icon"><Icon name="link" size={26} /></div>
      <h1 id="broken-title">This link isn't working</h1>
      <p class="intro">Part of the link may have been cut off when it was copied. Ask your teacher to send it again.</p>
    </section>
  </main>
{:else if quiz && result}
  <QuizResults
    {passed}
    passMessage={quiz.passMessage}
    timedOut={result.timedOut}
    correct={result.correct}
    total={result.total}
    missed={quiz.showAnswers ? missedQuestions(result.responses) : []}
    note="Download your result and hand it in the way your teacher asked."
  >
    <button class="practice-download" type="button" on:click={download}><Icon name="download" size={17} /> Download my result</button>
    <button class="results-home practice-again" type="button" on:click={again}>Practice again <Icon name="rotate-ccw" size={15} /></button>
  </QuizResults>
{:else if quiz && started}
  {#key result}
    <QuizSheet
      title={quiz.title}
      eyebrow={`PRACTICE · ${name.trim().toUpperCase()}`}
      problems={quiz.problems}
      timeLimitSeconds={quiz.timeLimitSeconds}
      oneAtATime={quiz.oneAtATime}
      timerStorageKey={`practice-deadline:${location.hash.slice(1, 40)}`}
      onHandIn={finish}
    />
  {/key}
{:else if quiz}
  <main class="with-footer">
    <a class="brand" href="/" aria-label="Fact Friends home"><span class="brand-mark">+</span><span>Fact Friends</span></a>
    <section class="join-card" aria-labelledby="practice-title">
      <div class="icon"><Icon name="clipboard-list" size={26} /></div>
      <p class="eyebrow">PRACTICE</p>
      <h1 id="practice-title">{quiz.title}</h1>
      <p class="intro">{quiz.problems.length} questions{quiz.timeLimitSeconds ? ` · ${Math.ceil(quiz.timeLimitSeconds / 60)} minute${quiz.timeLimitSeconds > 60 ? "s" : ""}` : ""}. At the end you'll download your result to hand in.</p>
      <form on:submit|preventDefault={start}>
        <label for="student-name">Your first and last name</label>
        <input id="student-name" bind:value={name} autocomplete="name" placeholder="For example, Maya Rodriguez" required />
        <button type="submit" disabled={!name.trim()}>Start <span><Icon name="arrow-right" size={17} /></span></button>
      </form>
    </section>
  </main>
{/if}
