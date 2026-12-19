<script lang="ts">
  import Icon from "$lib/Icon.svelte";
  import SiteFooter from "$lib/SiteFooter.svelte";
</script>

<svelte:head><title>What's changing on January 10th · Fact Friends</title><meta name="description" content="Fact Friends is moving teacher and student data onto teachers' own computers on January 10th. Here's what changes and how to keep your data." /></svelte:head>

<!-- Linked from the move banner, the home page's export card and the email to teachers. -->
<main class="doc-page">
  <a class="brand" href="/" aria-label="Fact Friends home"><span class="brand-mark">+</span><span>Fact Friends</span></a>
  <article class="doc">
    <a class="back-link" href="/"><Icon name="arrow-left" size={14} /> Back to Fact Friends</a>
    <h1>What's changing on January 10th</h1>
    <p class="intro">Fact Friends is moving your data onto your own computer. Here's what that means and how to keep everything.</p>

    <section class="setup-section">
      <h2>What do I need to do?</h2>
      <p>Before January 10th, save a copy of your data:</p>
      <ol class="faq-steps">
        <li>Sign in to Fact Friends.</li>
        <li>Click <strong>Export my data</strong>.</li>
        <li>Move the file somewhere safe on your computer, like your Documents folder. Don't rename or open it.</li>
      </ol>
      <p>Your students keep practicing until then, so export again just before January 10th to bring their latest progress with you.</p>
      <a class="doc-mail" href="/teacher">Sign in to export your data</a>
    </section>

    <section class="setup-section">
      <h2>Is Fact Friends going away?</h2>
      <p>No. Fact Friends stays free and at the same address. On January 10th we release a new version that keeps your classes, quizzes, learning paths and student progress on your own computer instead of on our servers. There are no more accounts, so there's nothing to sign in to.</p>
    </section>

    <section class="setup-section">
      <h2>Why are you doing this?</h2>
      <p>We're doing this to keep our commitment to building only local-first apps, which store teacher and student data only on their own devices. Fact Friends was built at an earlier stage of teacher.dev, before we made that commitment, so it's moving over now.</p>
    </section>

    <section class="setup-section">
      <h2>What stays the same?</h2>
      <ul class="doc-promise">
        <li>The ready-made math-fact quizzes and learning paths, and the quizzes and paths you've made.</li>
        <li>Your classes and every student's scores and progress.</li>
        <li>Zero paywalls, zero ads and zero selling of student data.</li>
      </ul>
    </section>

    <section class="setup-section">
      <h2>What will change?</h2>
      <ul class="doc-promise">
        <li><strong>Students can only work while you have Fact Friends open on your computer</strong>, because their work goes straight to it. Open it at the start of the lesson, and students from any of your classes join with one code that stays the same from day to day. Some school networks block this, so Fact Friends checks yours the first time you set it up.</li>
        <li><strong>Homework isn't tracked.</strong> A single quiz goes out as a practice link that works anywhere, any time. It ends in a result PDF the student can show you.</li>
        <li><strong>Your data is on one computer.</strong> Clearing your browser's history erases it, so save a backup now and then. Fact Friends will remind you. A backup is also how you move to a different computer.</li>
      </ul>
    </section>

    <section class="setup-section">
      <h2>Will my data move over on its own?</h2>
      <p>If you've signed in since December 16th, your browser already keeps a copy, and the new version picks it up the first time you open it there.</p>
      <p>That copy only lives in the browser on the computer where you signed in. You'll need your exported file if you open the new version on another computer or browser, if your school clears your browser's history, or if anything goes wrong.</p>
    </section>

    <section class="setup-section">
      <h2>What happens to the data on your servers?</h2>
      <p>On January 10th, Fact Friends accounts and everything stored with them are deleted from our servers. After that, the only copies of your data are the ones on your computer.</p>
    </section>

    <section class="setup-section">
      <h2>Do my students need to do anything?</h2>
      <p>No. Students still don't need accounts, and class links you've already shared will keep working.</p>
    </section>

    <section class="setup-section">
      <h2>Still have a question?</h2>
      <p>We're happy to help with exporting, moving over, or anything else.</p>
      <a class="doc-mail" href="mailto:support@teacher.dev?subject=Fact%20Friends%20data%20export">Email support@teacher.dev</a>
    </section>
  </article>
  <SiteFooter />
</main>
