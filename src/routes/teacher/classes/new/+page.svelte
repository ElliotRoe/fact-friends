<script lang="ts">
  import { goto } from "$app/navigation";
  import { get } from "svelte/store";
  import { account } from "$lib/account";
  import { createClass, studentNamesProblem } from "$lib/roster";
  import Icon from "$lib/Icon.svelte";

  let name = `Class ${get(account).classes.length + 1}`;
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
    const names = students.map((student) => student.name.trim()).filter(Boolean);
    if (!name.trim()) { error = "Add a class name."; return; }
    // The class doesn't exist yet, so nobody is on its list to clash with.
    if (names.length) error = studentNamesProblem(get(account), "not-made-yet", names);
    if (error) return;
    const classId = createClass(name, names);
    // During first-time setup, the network check comes next.
    goto(get(account).settings.setupDone ? `/teacher/classes/${classId}` : "/teacher/setup?stage=network");
  }
</script>

<main class="setup-page">
  <a class="brand" href="/teacher"><span class="brand-mark">+</span><span>Fact Friends</span></a>
  <section class="class-setup" aria-labelledby="setup-title">
    <a class="back-link" href="/teacher"><Icon name="arrow-left" size={14} /> Back</a>
    <p class="eyebrow">NEW CLASS</p><h1 id="setup-title">Set up your class</h1><p class="intro">Name your class and add its students. After setup, you can put students on learning paths from your class roster.</p>

    <section class="setup-section"><h2>Class details</h2><label for="class-name">Class name</label><input id="class-name" bind:value={name} required /></section>

    <section class="setup-section"><h2>Class list</h2><p class="section-help">Type names, paste a list, or upload a simple spreadsheet with one name per row. You can also leave it empty: students who join a session with a new name go to New students, and you can move them in later.</p><div class="roster-actions"><label class="upload"><input type="file" accept=".csv,.txt" on:change={importSpreadsheet} />Upload spreadsheet</label><button type="button" class="paste-button" on:click={() => { const pasted = window.prompt("Paste student names, one per line or separated by commas."); if (pasted) addStudents(pasted.split(/\r?\n|,/)); }}>Paste names</button></div>{#each students as student, index}<div class="student-row student-row-simple"><input bind:value={student.name} placeholder="Student's first and last name" /><button type="button" class="remove" aria-label="Remove learner" on:click={() => students = students.filter((_, itemIndex) => itemIndex !== index)}><Icon name="x" size={16} /></button></div>{/each}<button type="button" class="add-student" on:click={() => students = [...students, { name: "" }]}><Icon name="plus" size={15} /> Add another learner</button></section>
    {#if error}<p class="message error" role="alert">{error}</p>{/if}
    <button class="create-class" type="button" on:click={create}>Create class and continue <span><Icon name="arrow-right" size={17} /></span></button>
  </section>
</main>
