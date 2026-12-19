<script lang="ts">
  import Icon from "$lib/Icon.svelte";

  // A question that shows its answer on hover or keyboard focus. Touch
  // screens can't hover, so a tap opens it too, and a tap elsewhere or Escape
  // closes it.
  export let id: string;
  export let question: string;

  let open = false;
</script>

<svelte:window on:keydown={(event) => event.key === "Escape" && (open = false)} />

<span class="hover-note" class:open>
  <button type="button" aria-describedby={id} aria-expanded={open} on:focus={() => (open = true)} on:click={() => (open = true)} on:blur={() => (open = false)}><Icon name="circle-question-mark" size={15} /> {question}</button>
  <span {id} class="hover-note-answer" role="tooltip"><slot /></span>
</span>
