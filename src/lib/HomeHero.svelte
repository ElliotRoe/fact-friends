<script lang="ts">
  import Mascot from "$lib/mascots/Mascot.svelte";

  const friends = ["plus", "times", "minus", "divide"] as const;
</script>

<figure class="home-illustration" aria-label="The four Fact Friends: Plus, Minus, Times, and Divide">
  <div class="friends">
    {#each friends as friend}
      <div class="friend friend-{friend}"><Mascot kind={friend} size="100%" /></div>
    {/each}
  </div>
</figure>

<style>
  .home-illustration { position: relative; width: min(100%, 500px); margin: 0 auto; padding: 4% 2%; isolation: isolate; }
  .home-illustration::before { content: ""; position: absolute; inset: 3% 0; z-index: -1; border-radius: 50%; background: #faf3e3; }
  .friends { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4%; padding: 4%; }
  .friend { display: grid; place-items: center; }
  .friend :global(.mascot) { width: min(100%, 200px); }

  /* A gentle idle: each friend bobs and blinks, a little out of step with the others. */
  @media (prefers-reduced-motion: no-preference) {
    .friend :global(.mascot) { animation: bob 3.2s ease-in-out infinite; }
    .friend-times :global(.mascot) { animation-delay: -.8s; }
    .friend-minus :global(.mascot) { animation-delay: -1.6s; }
    .friend-divide :global(.mascot) { animation-delay: -2.4s; }
    .friend :global(.part-eyes) { animation: blink 5s infinite; }
    .friend-times :global(.part-eyes) { animation-delay: -1.3s; }
    .friend-minus :global(.part-eyes) { animation-delay: -2.9s; }
    .friend-divide :global(.part-eyes) { animation-delay: -3.7s; }
  }
  @keyframes bob { 50% { transform: translateY(-4%); } }
  @keyframes blink { 0%, 95%, 100% { transform: scaleY(1); } 97% { transform: scaleY(.1); } }
</style>
