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
  import { account, findClass, newStudentsId, placeOf, studentsIn } from "$lib/account";
  import { addStudents as addToRoster, deleteClass, moveToClass, studentNamesProblem } from "$lib/roster";
  import { enroll, release, unenroll } from "$lib/progress";

  // New students joined during a session and aren't in a class yet. They get
  // this same page, without the parts that only make sense for a class.
  $: isNewStudents = $page.params.id === newStudentsId;
  $: classRoom = isNewStudents ? { id: "", name: "New students" } : findClass($account, $page.params.id);
  $: data = {
    classRoom: classRoom ?? { id: "", name: "" },
    students: classRoom ? studentsIn($account, classRoom.id) : [],
    progressions: $account.paths.map((path) => ({ id: path.id, name: path.name, shade: path.shade, stepCount: path.steps.length })),
    enrollments: $account.enrollments.map((enrollment) => {
      const place = placeOf($account, enrollment);
      return { ...enrollment, name: place.path?.name ?? "Path", shade: place.path?.shade ?? "", icon: place.path?.icon ?? "", position: place.position, totalSteps: place.totalSteps };
    }),
  };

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

  // Every class but this one, plus New students when this is a class.
  $: moveChoices = [
    ...$account.classes.filter((held) => held.id !== data.classRoom.id).map((held) => ({ id: held.id, name: held.name })),
    ...(isNewStudents ? [] : [{ id: "", name: "New students" }]),
  ];

  function move(studentIds: string[], event: Event) {
    const select = event.currentTarget as HTMLSelectElement;
    const target = moveChoices.find((choice) => choice.id === select.value.replace(/^to:/, ""));
    select.value = "";
    if (!target) return;
    const { moved, clashes } = moveToClass(studentIds, target.id);
    selected = new Set();
    const clashNote = clashes.length ? ` ${clashes.join(", ")} ${clashes.length === 1 ? "is" : "are"} already on that list, so they stayed here.` : "";
    bulkMessage = `${moved} ${moved === 1 ? "student" : "students"} moved to ${target.name}.${clashNote}`;
  }
</script>

<section class="class-roster" aria-labelledby="class-title">
  <header class="class-roster-header"><div><p class="eyebrow">{isNewStudents ? "NOT IN A CLASS YET" : "CLASS ROSTER"}</p><h1 id="class-title">{data.classRoom.name}</h1><p>{data.students.length} {data.students.length === 1 ? "student" : "students"}{isNewStudents ? " who joined a session with a name that wasn't on a class list. Move them into a class when you're ready." : ""}</p></div>{#if !isNewStudents}<div class="class-roster-actions"><button class="assign-open" type="button" on:click={() => { addStudentsError = ""; addingStudents = true; }}><Icon name="plus" size={16} /> Add students</button></div>{/if}</header>

  {#if data.progressions.length && !data.enrollments.some((enrollment) => data.students.some((student) => student.id === enrollment.studentId))}
    <aside class="class-next-step"><span class="class-next-step-icon"><Icon name="route" size={19} /></span><div><strong>Your learning paths are ready.</strong><p>{data.students.length ? "Select a student below and choose Assign to give them a path. Then release their first quiz when you're ready." : "Add students, or start a session from Home so they can join. Then assign them a learning path and release their first quiz."}</p></div></aside>
  {/if}

  {#if bulkMessage}<p class="message success">{bulkMessage}</p>{/if}
  {#if data.students.length}
    {#if selected.size}
      <div class="bulk-bar" role="region" aria-label="Bulk actions">
        <span class="bulk-count">{selected.size} selected</span>
        <button type="button" class="bulk-assign" disabled={!data.progressions.length} on:click={() => { assignedWholeSelection = true; assignTo = [...selected]; }}><Icon name="plus" size={15} /> Assign</button>
        {#if moveChoices.length}
          <select class="move-select" aria-label="Move the selected students to a class" on:change={(event) => move([...selected], event)}>
            <option value="">Move to…</option>
            {#each moveChoices as choice (choice.id)}<option value={`to:${choice.id}`}>{choice.name}</option>{/each}
          </select>
        {/if}
        <button type="button" class="bulk-clear" on:click={() => (selected = new Set())}>Clear</button>
      </div>
    {/if}
    <section class="roster-table" aria-label={`${data.classRoom.name} students`}>
      <div class="roster-table-heading roster-assign-heading"><span class="select-cell"><input type="checkbox" aria-label="Select all students" checked={allSelected} use:setIndeterminate on:change={toggleSelectAll} /></span><span>Student</span><span>Assigned learning paths</span></div>
      {#each data.students as student}
        <article class="roster-student roster-assign-row" class:row-selected={selected.has(student.id)}>
          <span class="select-cell"><input type="checkbox" aria-label={`Select ${student.name}`} checked={selected.has(student.id)} on:change={() => toggleStudent(student.id)} /></span>
          <a class="roster-student-name student-detail-link" href={`/teacher/classes/${$page.params.id}/students/${student.id}`}><span class="student-avatar">{student.name[0]}</span><div><strong>{student.name}</strong></div>{#if extraTimeFor(student)}<span class="accommodation-pill" title={`${extraTimeFor(student)} extra ${extraTimeFor(student) === 1 ? "minute" : "minutes"} on every quiz`}><Icon name="plus" size={11} /><Icon name="clock" size={14} /></span>{/if}</a>
          <div class="assign-cell">
            {#each enrollmentsFor(student.id) as enrollment}
              <span class={`assign-chip ${shadeClass(enrollment.shade)}`}><a class="assign-chip-link" href={`/teacher/paths/${enrollment.pathId}`}><IconGlyph name={enrollment.icon || null} fallback="route" size={15} /><b>{enrollment.name}</b><small>{enrollment.status === "completed" ? "finished" : `step ${enrollment.position}/${enrollment.totalSteps}`}</small></a>{#if enrollment.status === "active"}{#if enrollment.released}<span class="attempt-ready"><Icon name="check" size={11} /> Ready</span>{:else}<button type="button" class="attempt-release" on:click={() => release([enrollment.id])}><Icon name="unlock" size={12} /> Release</button>{/if}{/if}<button type="button" class="assign-remove" aria-label={`Remove ${enrollment.name}`} on:click={() => unenroll(enrollment.id)}><Icon name="x" size={13} /></button></span>
            {/each}
            {#if data.progressions.length}
              <button type="button" class="assign-add" on:click={() => { assignedWholeSelection = false; assignTo = [student.id]; }}><Icon name="plus" size={14} /> Assign</button>
            {:else}
              <span class="assign-empty">No learning paths to assign yet</span>
            {/if}
            {#if moveChoices.length}
              <select class="move-select row-move" aria-label={`Move ${student.name} to a class`} on:change={(event) => move([student.id], event)}>
                <option value="">Move to…</option>
                {#each moveChoices as choice (choice.id)}<option value={`to:${choice.id}`}>{choice.name}</option>{/each}
              </select>
            {/if}
          </div>
        </article>
      {/each}
    </section>
  {:else}
    <section class="empty-roster"><span><Icon name="users" size={22} /></span><h2>No students yet</h2><p>{isNewStudents ? "Students land here when they join a session with a name that isn't on any class list." : "Add students yourself. Students can also join a session from Home, and you can move them in from New students."}</p></section>
  {/if}
  {#if !isNewStudents}
  <footer class="overview-delete">
    <p>Done with this class? Deleting it removes its students and their progress. Your quizzes and learning paths stay.</p>
    <button class="ghost-btn danger" type="button" on:click={removeClass}>Delete class</button>
  </footer>
  {/if}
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
