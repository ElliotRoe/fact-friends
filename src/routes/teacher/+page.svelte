<script lang="ts">
  import { goto } from "$app/navigation";
  import Icon from "$lib/Icon.svelte";
  import SiteFooter from "$lib/SiteFooter.svelte";

  // No new accounts: they're deleted on January 10th, when Fact Friends moves
  // teachers' data onto their own computers.
  let email = "";
  let password = "";
  let error = "";
  let pending = false;

  async function submit() {
    error = "";
    if (password.length < 8) { error = "Choose a password with at least 8 characters."; return; }
    pending = true;
    try {
      const response = await fetch("/api/teacher-auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      await goto("/teacher/home", { invalidateAll: true });
    } catch (caught) {
      error = caught instanceof Error ? caught.message : "We could not complete that request.";
    } finally { pending = false; }
  }
</script>

<main class="with-footer">
  <a class="brand" href="/" aria-label="Fact Friends home"><span class="brand-mark">+</span><span>Fact Friends</span></a>
  <section class="join-card teacher-card" aria-labelledby="teacher-title">
    <a class="back-link" href="/"><Icon name="arrow-left" size={14} /> Back to home</a><div class="icon teacher-icon"><Icon name="graduation-cap" size={26} /></div><p class="eyebrow">TEACHER DESK</p><h1 id="teacher-title">Welcome back</h1><p class="intro">Sign in to see your classes and students' progress.</p>
    <form on:submit|preventDefault={submit}>
      <label for="email">Email address</label><input id="email" bind:value={email} type="email" autocomplete="email" placeholder="teacher@school.org" required />
      <label for="password">Password</label><input id="password" bind:value={password} type="password" autocomplete="current-password" minlength="8" placeholder="At least 8 characters" required />
      {#if error}<p class="message error" role="alert">{error}</p>{/if}
      <button type="submit" disabled={pending}>{pending ? "Please wait..." : "Sign in"} <span><Icon name="arrow-right" size={17} /></span></button>
    </form>
  </section>
  <SiteFooter />
</main>
