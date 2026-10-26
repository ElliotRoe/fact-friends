<script lang="ts">
  import Icon from "$lib/Icon.svelte";
  import { practiceLink } from "$lib/practiceLink";
  import type { Quiz } from "$lib/types";

  // A link that carries this quiz for extra practice. Students download a
  // Result PDF at the end; nothing comes back to this computer.
  export let quiz: Quiz;
  export let onClose: () => void;

  let oneAtATime = false;
  let showAnswers = true;
  let link = "";
  let copied = false;

  $: makeLink(oneAtATime, showAnswers);
  async function makeLink(oneAtATime: boolean, showAnswers: boolean) {
    link = await practiceLink(quiz, { oneAtATime, showAnswers });
    copied = false;
  }

  async function copy() {
    await navigator.clipboard.writeText(link);
    copied = true;
  }
</script>

<svelte:window on:keydown={(event) => event.key === "Escape" && onClose()} />

<div class="assign-dialog-backdrop" role="presentation" on:click|self={onClose}>
  <div class="assign-dialog practice-link-dialog" role="dialog" aria-modal="true" aria-labelledby="practice-link-title">
    <header>
      <div><h2 id="practice-link-title">Practice link for {quiz.title}</h2><p>Share it anywhere, like Canvas or Google Classroom. Students type their name, take the quiz, and download a result to hand in however you like. Nothing is tracked.</p></div>
      <button type="button" class="assign-dialog-close" aria-label="Close" on:click={onClose}><Icon name="x" size={18} /></button>
    </header>

    <div class="assign-settings">
      <div class="assign-setting">
        <div><strong>One question at a time</strong><small>{oneAtATime ? "Questions appear one by one." : "Students see the whole sheet at once."}</small></div>
        <button type="button" class="bar-toggle" class:on={oneAtATime} role="switch" aria-checked={oneAtATime} on:click={() => (oneAtATime = !oneAtATime)}>{oneAtATime ? "On" : "Off"}</button>
      </div>
      <div class="assign-setting">
        <div><strong>Show answers afterwards</strong><small>{showAnswers ? "Students see what they missed, with the right answers." : "Students only see their score."}</small></div>
        <button type="button" class="bar-toggle" class:on={showAnswers} role="switch" aria-checked={showAnswers} on:click={() => (showAnswers = !showAnswers)}>{showAnswers ? "On" : "Off"}</button>
      </div>
    </div>

    <label for="practice-link">Link</label>
    <input id="practice-link" class="practice-link-field" readonly value={link} on:focus={(event) => event.currentTarget.select()} />

    <footer>
      <a class="ghost-btn" href={link} target="_blank" rel="noopener">Try it</a>
      <button type="button" class="primary-action" disabled={!link} on:click={copy}><Icon name={copied ? "check" : "copy"} size={15} /> {copied ? "Link copied" : "Copy link"}</button>
    </footer>
  </div>
</div>
