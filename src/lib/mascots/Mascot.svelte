<script lang="ts">
  // The four Fact Friends, one per operation. Each drawing lives in its own
  // .svg file next to this one; parts that can move are tagged with classes
  // (part-body, part-eyes, part-brows, part-mouth).
  import plus from "./plus.svg?raw";
  import minus from "./minus.svg?raw";
  import times from "./times.svg?raw";
  import divide from "./divide.svg?raw";

  const drawings = { plus, minus, times, divide };

  export let kind: keyof typeof drawings;
  /** A number of pixels, or any CSS length. */
  export let size: number | string = 64;

  $: width = typeof size === "number" ? `${size}px` : size;
</script>

<span class="mascot mascot-{kind}" style:width={width} aria-hidden="true">{@html drawings[kind]}</span>

<style>
  .mascot { display: inline-block; flex: 0 0 auto; aspect-ratio: 1; }
  .mascot :global(svg) { display: block; width: 100%; height: 100%; overflow: visible; }
</style>
