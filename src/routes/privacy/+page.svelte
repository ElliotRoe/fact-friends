<script lang="ts">
  import Icon from "$lib/Icon.svelte";
  import SiteFooter from "$lib/SiteFooter.svelte";
</script>

<svelte:head><title>Privacy · Fact Friends</title><meta name="description" content="What Fact Friends collects, what it doesn't, and why." /></svelte:head>

<main class="doc-page">
  <a class="brand" href="/" aria-label="Fact Friends home"><span class="brand-mark">+</span><span>Fact Friends</span></a>
  <article class="doc">
    <a class="back-link" href="/"><Icon name="arrow-left" size={14} /> Back to Fact Friends</a>
    <h1>Privacy</h1>
    <p class="intro">What we collect, what we don't, and why.</p>

    <section class="setup-section">
      <h2>We store no student data</h2>
      <p>Fact Friends has no accounts and no database of classes. A teacher's classes, rosters, quizzes, and students' answers and scores are kept only in that teacher's own web browser, on their own computer. We never receive them.</p>
      <p>Students never give us an email address or a password. They join with their teacher's code and their name, which their device sends straight to their teacher's computer.</p>
    </section>

    <section class="setup-section">
      <h2>How class work travels</h2>
      <p>During a session, a student's device connects directly to the teacher's computer. A small matchmaking service introduces the two devices and stores nothing. Where a school network blocks a direct connection, the data passes through Cloudflare's relay, encrypted so the relay can't read it.</p>
      <p>A practice link carries the quiz inside the link itself. The student's result is made into a PDF on their own device, and they hand it to their teacher however the teacher asks.</p>
    </section>

    <section class="setup-section">
      <h2>What we never do</h2>
      <p>We do not sell, share, or otherwise transfer teacher or student data to third parties, and we never use it for advertising. We can't: we don't have it. Deleting a class or a student removes their work from the teacher's computer.</p>
    </section>

    <section class="setup-section">
      <h2>Analytics</h2>
      <p>We use Cloudflare Web Analytics to anonymously count visits, which helps us understand how Fact Friends is being used in classrooms. Cloudflare Web Analytics is cookieless, does not fingerprint visitors, and does not track users across other sites &mdash; see Cloudflare's <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer">privacy policy</a> for details.</p>
    </section>

    <section class="setup-section">
      <h2>On your device</h2>
      <p>Fact Friends sets no cookies. On a teacher's computer, the browser's local storage holds everything they have made, until they delete it or clear the browser's data; a backup file in Settings is how they keep a copy. On a student's device, local storage holds their name if they ask to be remembered, the countdown on a timed quiz, and any finished quiz still waiting to reach their teacher.</p>
      <p>Questions or concerns? Email <a href="mailto:support@teacher.dev?subject=factfriends%20privacy">support@teacher.dev</a>.</p>
    </section>
  </article>
  <SiteFooter />
</main>
