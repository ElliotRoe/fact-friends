<script lang="ts">
  import { goto } from "$app/navigation";
  import { get } from "svelte/store";
  import { account } from "$lib/account";
  import { createClass, studentNamesProblem } from "$lib/roster";
  import Icon from "$lib/Icon.svelte";

  let name = `Class ${get(account).classes.length + 1}`;
  let signupMode: "open" | "closed" = "open";
  let students: { name: string }[] = [{ name: "" }];
  let error = "";

  function addStudents(names: string[]) {
    const imported = names.map((studentName) => studentName.trim()).filter(Boolean).map((studentName) => ({ name: studentName }));
    students = [...students.filter((student) => student.name.trim()), ...imported, { name: "" }];
  }

  async function importSpreadsheet(event: Event) {
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    const text = await file.text();
    addStudents(text.split(/\r?\n|,/));
  }

  function create() {
    error = "";
    const names = signupMode === "closed" ? students.map((student) => student.name.trim()).filter(Boolean) : [];
    if (!name.trim()) { error = "Add a class name."; return; }
    if (signupMode === "closed" && !names.length) { error = "Add at least one student or import a roster."; return; }
    if (names.length) error = studentNamesProblem(get(account), "", names);
    if (error) return;
    const classId = createClass(name, signupMode, names);
    // During first-time setup, the network check comes next.
    goto(get(account).settings.setupDone ? `/teacher/classes/${classId}` : "/teacher/setup?stage=network");
  }
</script>

<main class="setup-page">
  <a class="brand" href="/teacher"><span class="brand-mark">+</span><span>Fact Friends</span></a>
  <section class="class-setup" aria-labelledby="setup-title">
    <a class="back-link" href="/teacher"><Icon name="arrow-left" size={14} /> Back</a>
    <p class="eyebrow">NEW CLASS</p><h1 id="setup-title">Set up your class</h1><p class="intro">Name your class and decide how learners will join. After setup, you can put students on learning paths from your class roster.</p>

    <section class="setup-section"><h2>Class details</h2><label for="class-name">Class name</label><input id="class-name" bind:value={name} required /><p class="code-note">A unique six-digit class code will be created when you finish setup.</p></section>

    <section class="setup-section"><h2>How will learners join?</h2><div class="mode-grid"><button type="button" class:chosen={signupMode === "open"} on:click={() => signupMode = "open"}><strong>Open sign-up</strong><small>Learners enter the class code and add their own name.</small></button><button type="button" class:chosen={signupMode === "closed"} on:click={() => signupMode = "closed"}><strong>Use a roster</strong><small>Only learners you add to the class can sign in.</small></button></div></section>

    {#if signupMode === "closed"}
      <section class="setup-section"><h2>Class roster</h2><p class="section-help">Type names, paste a list, or upload a simple spreadsheet with one name per row.</p><div class="roster-actions"><label class="upload"><input type="file" accept=".csv,.txt" on:change={importSpreadsheet} />Upload spreadsheet</label><button type="button" class="paste-button" on:click={() => { const pasted = window.prompt("Paste student names, one per line or separated by commas."); if (pasted) addStudents(pasted.split(/\r?\n|,/)); }}>Paste names</button></div>{#each students as student, index}<div class="student-row student-row-simple"><input bind:value={student.name} placeholder="Student's first and last name" /><button type="button" class="remove" aria-label="Remove learner" on:click={() => students = students.filter((_, itemIndex) => itemIndex !== index)}><Icon name="x" size={16} /></button></div>{/each}<button type="button" class="add-student" on:click={() => students = [...students, { name: "" }]}><Icon name="plus" size={15} /> Add another learner</button></section>
    {/if}
    {#if error}<p class="message error" role="alert">{error}</p>{/if}
    <button class="create-class" type="button" on:click={create}>Create class and continue <span><Icon name="arrow-right" size={17} /></span></button>
  </section>
</main>
