<script lang="ts">
  import { browser } from "$app/environment";
  import { afterNavigate } from "$app/navigation";
  import { page } from "$app/stores";
  import MoveBanner from "$lib/MoveBanner.svelte";
  import { saveLocalCopy } from "$lib/teacherBackup";

  export let data: { signedInTeacherId: string | null };

  // As soon as a teacher is signed in, quietly keep a copy of their data in
  // this browser. Every page asks, so a save that failed gets tried again;
  // once one works, the rest of the visit skips it.
  afterNavigate(() => {
    if (browser && data.signedInTeacherId) saveLocalCopy(data.signedInTeacherId);
  });

  // On the home page the export steps are already there, so glide to them
  // rather than reloading or adding a #fragment to the address.
  function showSteps(event: MouseEvent) {
    const steps = document.querySelector(".keep-data");
    if ($page.url.pathname !== "/teacher/home" || !steps) return;
    event.preventDefault();
    steps.scrollIntoView({ behavior: "smooth", block: "center" });
  }
</script>

<div class="banner-page">
  <MoveBanner>
    Save a copy of your classes and students' progress before then.
    {#if data.signedInTeacherId}<a href="/teacher/home" on:click={showSteps}>Export my data</a>{:else}Sign in below to export it.{/if}
    · <a href="/migration-faq">What's changing?</a>
  </MoveBanner>
  <slot />
</div>
