<script lang="ts">
  import Icon from "$lib/Icon.svelte";
  import IconGlyph from "$lib/IconGlyph.svelte";
  import AssignDialog from "$lib/AssignDialog.svelte";
  import AddStudentsDialog from "$lib/AddStudentsDialog.svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/stores";
  import { get } from "svelte/store";
  import { shadeClass } from "$lib/shades";
  import { assignmentSummary } from "$lib/assignments";
  import { account, findClass, placeOf, studentsIn } from "$lib/account";
  import { addStudents as addToRoster, deleteClass, newClassCode, studentNamesProblem } from "$lib/roster";
  import { goLive, live, stopLive } from "$lib/live/host";
  import { enroll, release, unenroll } from "$lib/progress";

  $: classRoom = findClass($account, $page.params.id);
  $: data = {
    classRoom: classRoom ?? { id: "", name: "", classCode: "" },
    students: classRoom ? studentsIn($account, classRoom.id) : [],
    progressions: $account.paths.map((path) => ({ id: path.id, name: path.name, shade: path.shade, stepCount: path.steps.length })),
    enrollments: $account.enrollments.map((enrollment) => {
      const place = placeOf($account, enrollment);
      return { ...enrollment, name: place.path?.name ?? "Path", shade: place.path?.shade ?? "", icon: place.path?.icon ?? "", position: place.position, totalSteps: place.totalSteps };
    }),
  };

  let copied = false;
  let showingClassCode = false;
  let addingStudents = false;
  let addStudentsError = "";

  let selected = new Set<string>();
  let bulkMessage = "";
  $: allSelected = data.students.length > 0 && selected.size === data.students.length;
  $: someSelected = selected.size > 0 && !allSelected;

  function toggleStudent(studentId: string) {
    if (selected.has(studentId)) selected.delete(studentId);
    else selected.add(studentId);
    selected = selected;
    bulkMessage = "";
  }
  function toggleSelectAll() {
    selected = allSelected ? new Set() : new Set(data.students.map((student) => student.id));
    bulkMessage = "";
  }
  function setIndeterminate(node: HTMLInputElement) {
    const update = () => (node.indeterminate = someSelected);
    update();
    return { update };
  }

  const extraTimeFor = (student: { extraTimeMinutes: number }) => student.extraTimeMinutes;
  $: enrollmentsFor = (studentId: string) => data.enrollments.filter((item) => item.studentId === studentId);

  // The shared picker, opened either for one row or for everyone ticked. It
  // offers any path at least one of them is not on yet.
  let assignTo: string[] = [];
  let assignedWholeSelection = false;
  $: assignChoices = data.progressions
    .filter((progression) => progression.stepCount && assignTo.some((studentId) => !enrollmentsFor(studentId).some((item) => item.pathId === progression.id)))
    .map((progression) => ({
      id: progression.id,
      name: progression.name,
      detail: `${progression.stepCount} ${progression.stepCount === 1 ? "quiz" : "quizzes"}`,
      shade: progression.shade,
    }));
  $: assignTitle = assignTo.length === 1
    ? `Assign learning paths to ${data.students.find((student) => student.id === assignTo[0])?.name ?? "this student"}`
    : `Assign learning paths to ${assignTo.length} students`;

  function confirmAssign(pathIds: string[]) {
    const result = enroll(assignTo, pathIds);
    assignTo = [];
    // Ticked students are only cleared when it was their own Assign button;
    // a single row's button leaves the selection alone.
    if (assignedWholeSelection) selected = new Set();
    bulkMessage = assignmentSummary(result.assigned, result.skipped);
  }

  function addStudents(names: string[]) {
    addStudentsError = studentNamesProblem(get(account), data.classRoom.id, names);
    if (addStudentsError) return;
    const added = addToRoster(data.classRoom.id, names);
    addingStudents = false;
    bulkMessage = `${added.length} ${added.length === 1 ? "student was" : "students were"} added to the roster.`;
  }

  function removeClass() {
    const count = data.students.length;
    const warning = `Delete "${data.classRoom.name}"? This permanently removes the class along with its ${count} student${count === 1 ? "" : "s"} and their progress. This cannot be undone. Your quizzes and learning paths are not tied to this class, so they stay.`;
    if (!confirm(warning)) return;
    deleteClass(data.classRoom.id);
    goto("/teacher");
  }

  $: isLive = $live.classId === data.classRoom.id;
  function toggleLive() {
    if (isLive) return stopLive();
    const other = $account.classes.find((held) => held.id === $live.classId);
    if (other && !confirm(`${other.name} is live right now. Stop it and make ${data.classRoom.name} live instead?`)) return;
    goLive(data.classRoom.id);
  }

  function changeCode() {
    if (!confirm(`Give ${data.classRoom.name} a new class code? The old code and class link stop working, so share the new ones with your students.`)) return;
    newClassCode(data.classRoom.id);
  }

  async function copyClassLink() {
    await navigator.clipboard.writeText(`${window.location.origin}/?classCode=${data.classRoom.classCode}`);
    copied = true;
    window.setTimeout(() => copied = false, 1800);
  }
  function closeWithEscape(event: KeyboardEvent) {
    if (event.key === "Escape") showingClassCode = false;
  }
</script>

<svelte:window on:keydown={closeWithEscape} />

<section class="class-roster" aria-labelledby="class-title">
  <header class="class-roster-header"><div><p class="eyebrow">CLASS ROSTER</p><h1 id="class-title">{data.classRoom.name}</h1><p>{data.students.length} {data.students.length === 1 ? "student" : "students"} · Class code <code>{data.classRoom.classCode}</code> · <button type="button" class="text-link" on:click={changeCode}>New code</button></p></div><div class="class-roster-actions"><button class="primary-action go-live" class:on={isLive} type="button" aria-pressed={isLive} title={isLive ? "Students can join with the class code. Click to stop." : "Let students join this class from their devices"} on:click={toggleLive}><Icon name="radio" size={16} /> {isLive ? "Live · Stop" : "Go live"}</button><button class="assign-open" type="button" on:click={() => { addStudentsError = ""; addingStudents = true; }}><Icon name="plus" size={16} /> Add students</button><button class="display-code" type="button" aria-label="Display class code full screen" on:click={() => showingClassCode = true}><Icon name="maximize" size={18} /></button><button class="copy-class-link copy-link-button" type="button" on:click={copyClassLink}><Icon name={copied ? "check" : "copy"} size={16} />{copied ? "Class link copied" : "Copy class link"}</button></div></header>

  {#if data.progressions.length && !data.enrollments.some((enrollment) => data.students.some((student) => student.id === enrollment.studentId))}
    <aside class="class-next-step"><span class="class-next-step-icon"><Icon name="route" size={19} /></span><div><strong>Your learning paths are ready.</strong><p>{data.students.length ? "Select a student below and choose Assign to give them a path. Then release their first quiz when you're ready." : "Share the class code with learners. Once they join, assign them a learning path and release their first quiz."}</p></div></aside>
  {/if}

  {#if data.students.length}
    {#if selected.size}
      <div class="bulk-bar" role="region" aria-label="Bulk actions">
        <span class="bulk-count">{selected.size} selected</span>
        <button type="button" class="bulk-assign" disabled={!data.progressions.length} on:click={() => { assignedWholeSelection = true; assignTo = [...selected]; }}><Icon name="plus" size={15} /> Assign</button>
        <button type="button" class="bulk-clear" on:click={() => (selected = new Set())}>Clear</button>
      </div>
    {/if}
    {#if bulkMessage}<p class="message success">{bulkMessage}</p>{/if}
    <section class="roster-table" aria-label={`${data.classRoom.name} students`}>
      <div class="roster-table-heading roster-assign-heading"><span class="select-cell"><input type="checkbox" aria-label="Select all students" checked={allSelected} use:setIndeterminate on:change={toggleSelectAll} /></span><span>Student</span><span>Assigned learning paths</span></div>
      {#each data.students as student}
        <article class="roster-student roster-assign-row" class:row-selected={selected.has(student.id)}>
          <span class="select-cell"><input type="checkbox" aria-label={`Select ${student.name}`} checked={selected.has(student.id)} on:change={() => toggleStudent(student.id)} /></span>
          <a class="roster-student-name student-detail-link" href={`/teacher/classes/${data.classRoom.id}/students/${student.id}`}><span class="student-avatar">{student.name[0]}</span><div><strong>{student.name}</strong></div>{#if extraTimeFor(student)}<span class="accommodation-pill" title={`${extraTimeFor(student)} extra ${extraTimeFor(student) === 1 ? "minute" : "minutes"} on every quiz`}><Icon name="plus" size={11} /><Icon name="clock" size={14} /></span>{/if}</a>
          <div class="assign-cell">
            {#each enrollmentsFor(student.id) as enrollment}
              <span class={`assign-chip ${shadeClass(enrollment.shade)}`}><a class="assign-chip-link" href={`/teacher/paths/${enrollment.pathId}`}><IconGlyph name={enrollment.icon || null} fallback="route" size={15} /><b>{enrollment.name}</b><small>{enrollment.status === "completed" ? "finished" : `step ${enrollment.position}/${enrollment.totalSteps}`}</small></a>{#if enrollment.status === "active"}{#if enrollment.released}<span class="attempt-ready"><Icon name="check" size={11} /> Ready</span>{:else}<button type="button" class="attempt-release" on:click={() => release([enrollment.id])}><Icon name="unlock" size={12} /> Release</button>{/if}{/if}<button type="button" class="assign-remove" aria-label={`Remove ${enrollment.name}`} on:click={() => unenroll(enrollment.id)}><Icon name="x" size={13} /></button></span>
            {/each}
            {#if data.progressions.length}
              <button type="button" class="assign-add" on:click={() => { assignedWholeSelection = false; assignTo = [student.id]; }}><Icon name="plus" size={14} /> Assign</button>
            {:else}
              <span class="assign-empty">No learning paths to assign yet</span>
            {/if}
          </div>
        </article>
      {/each}
    </section>
  {:else}
    <section class="empty-roster"><span><Icon name="users" size={22} /></span><h2>No students yet</h2><p>Add students yourself, or share the class code so learners can join.</p></section>
  {/if}
  <footer class="overview-delete">
    <p>Done with this class? Deleting it removes its students and their progress. Your quizzes and learning paths stay.</p>
    <button class="ghost-btn danger" type="button" on:click={removeClass}>Delete class</button>
  </footer>
</section>

{#if addingStudents}
  <AddStudentsDialog
    error={addStudentsError}
    onClose={() => { addingStudents = false; addStudentsError = ""; }}
    onConfirm={addStudents}
  />
{/if}

{#if assignTo.length}
  <AssignDialog
    title={assignTitle}
    subtitle="Pick as many learning paths as you like. Anyone already on one keeps their progress."
    kind="progression"
    items={assignChoices}
    onClose={() => { assignTo = []; }}
    onConfirm={confirmAssign}
  />
{/if}

{#if showingClassCode}
  <div class="code-modal" role="dialog" aria-modal="true" aria-label={`${data.classRoom.name} class code`}>
    <button class="close-code-modal" type="button" aria-label="Close class code display" on:click={() => showingClassCode = false}><Icon name="x" size={24} /></button>
    <div class="code-modal-center"><p class="eyebrow">JOIN {data.classRoom.name.toUpperCase()}</p><p class="large-class-code">{data.classRoom.classCode}</p><p>Enter this code at Fact Friends to join the class.</p></div>
    <footer><strong>{data.classRoom.name}</strong><button class="copy-link-button" type="button" on:click={copyClassLink}><Icon name={copied ? "check" : "copy"} size={16} />{copied ? "Class link copied" : "Copy class link"}</button></footer>
  </div>
{/if}
