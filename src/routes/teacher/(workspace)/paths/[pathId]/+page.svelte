<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/stores";
  import Icon from "$lib/Icon.svelte";
  import IconGlyph from "$lib/IconGlyph.svelte";
  import AssignDialog from "$lib/AssignDialog.svelte";
  import { shadeClass } from "$lib/shades";
  import { assignmentSummary, sendToStepSummary } from "$lib/assignments";
  import { account, classNameOf, findPath, findQuiz, newStudentsId } from "$lib/account";
  import { deletePath as removePath } from "$lib/library";
  import { enroll, moveToStep, release } from "$lib/progress";
  import { downloadPathPdf } from "$lib/downloads";

  type Step = { id: string; quizId: string; position: number; title: string; questionCount: number };
  type Enrollment = { id: string; studentId: string; studentName: string; classId: string; stepId: string; status: string; released: boolean };

  const base = "/teacher/paths";

  // A path can have students from several classes, so the page can narrow to
  // one. It starts on the class the teacher last had open.
  let classFilter = "";
  try {
    classFilter = localStorage.getItem("fact-friends.lastClass") ?? "";
  } catch {
    // Only a convenience.
  }
  $: if (classFilter && !$account.classes.some((classRoom) => classRoom.id === classFilter)) classFilter = "";
  $: className = (classId: string) => classNameOf($account, classId);

  $: path = findPath($account, $page.params.pathId);
  $: students = $account.students
    .filter((student) => !classFilter || student.classId === classFilter)
    .sort((a, b) => a.name.localeCompare(b.name));
  $: data = {
    progression: path ?? { id: "", name: "", description: "", passPercentage: 80, oneAtATime: false, showAnswers: false, selfPaced: false, icon: "", shade: "" as const, steps: [] },
    steps: (path?.steps ?? []).map((step, index): Step => {
      const quiz = findQuiz($account, step.quizId);
      return { id: step.id, quizId: step.quizId, position: index + 1, title: quiz?.title ?? "Quiz", questionCount: quiz?.problems.length ?? 0 };
    }),
    enrollments: $account.enrollments
      .filter((enrollment) => enrollment.pathId === path?.id)
      .flatMap((enrollment): Enrollment[] => {
        const student = students.find((held) => held.id === enrollment.studentId);
        return student ? [{ ...enrollment, studentName: student.name, classId: student.classId }] : [];
      })
      .sort((a, b) => a.studentName.localeCompare(b.studentName)),
    students,
  };
  $: activeEnrollments = data.enrollments.filter((enrollment) => enrollment.status === "active");
  $: waiting = activeEnrollments.filter((enrollment) => !enrollment.released);
  $: waitingCount = waiting.length;
  $: completed = data.enrollments.filter((enrollment) => enrollment.status === "completed");
  $: studentsAt = (stepId: string) => activeEnrollments.filter((enrollment) => enrollment.stepId === stepId);
  $: studentHref = (enrollment: Enrollment) => `/teacher/classes/${enrollment.classId || newStudentsId}/students/${enrollment.studentId}`;

  // Says exactly what goes and what stays before anything is removed.
  function deleteWarning() {
    const lines = [`Delete "${data.progression.name}"? This cannot be undone.`];
    const everyone = $account.enrollments.filter((enrollment) => enrollment.pathId === data.progression.id).length;
    if (everyone) lines.push(`${everyone} ${everyone === 1 ? "student is" : "students are"} on this path. Their place on it and their attempt history for it will be deleted.`);
    lines.push("The quizzes stay in your quiz library.");
    return lines.join("\n\n");
  }

  function deletePath() {
    if (!confirm(deleteWarning())) return;
    goto(base);
    removePath(data.progression.id);
  }
  let message = "";

  // The same picker the roster uses, pointed at students instead of paths.
  let picking = false;
  $: enrolledIds = new Set($account.enrollments.filter((enrollment) => enrollment.pathId === path?.id).map((enrollment) => enrollment.studentId));
  $: unassigned = data.students
    .filter((student) => !enrolledIds.has(student.id))
    .map((student) => ({ id: student.id, name: student.name, detail: classFilter ? "" : className(student.classId), shade: data.progression.shade }));

  function assignStudents(studentIds: string[]) {
    const result = enroll(studentIds, [data.progression.id]);
    picking = false;
    message = assignmentSummary(result.assigned, result.skipped);
  }

  // Sending students straight to one quiz in this path. The same picker again,
  // but this time everyone is on offer: a student who has never been on this
  // path joins it here, and one who is already on it moves here.
  let sending: Step | null = null;
  $: enrollmentByStudent = new Map($account.enrollments.filter((enrollment) => enrollment.pathId === path?.id).map((enrollment) => [enrollment.studentId, enrollment]));
  $: stepTitleById = new Map(data.steps.map((step) => [step.id, step.title]));
  // Where each student stands today, so the teacher can see who they are moving.
  $: sendCandidates = (step: Step) =>
    data.students.map((student) => {
      const enrollment = enrollmentByStudent.get(student.id);
      let detail = "not on this path yet";
      if (enrollment?.status === "completed") detail = "finished this path";
      else if (enrollment?.stepId === step.id) detail = "already on this quiz";
      else if (enrollment) detail = `on ${stepTitleById.get(enrollment.stepId) ?? "this path"}`;
      return { id: student.id, name: student.name, detail: classFilter ? detail : `${className(student.classId)} · ${detail}`, shade: data.progression.shade };
    });

  function sendToStep(studentIds: string[]) {
    const step = sending;
    if (!step) return;
    const moved = moveToStep(studentIds, data.progression.id, step.id);
    sending = null;
    message = sendToStepSummary(moved, step.title);
  }

  function releaseOne(enrollment: Enrollment) {
    release([enrollment.id]);
    message = `${enrollment.studentName} is ready for their next attempt.`;
  }

  function releaseAll() {
    const students = `${waitingCount} ${waitingCount === 1 ? "student" : "students"}`;
    if (!confirm(`Release the next attempt in ${data.progression.name} for ${students}?\n\nThey will be able to start their quizzes right away.`)) return;
    release(waiting.map((enrollment) => enrollment.id));
    message = `${students} ${waitingCount === 1 ? "is" : "are"} ready for their next attempt.`;
  }
</script>

<svelte:head><title>{data.progression.name} · Fact Friends</title></svelte:head>

<section class="workspace-page progression-overview">
  <a class="overview-back" href={base}><Icon name="arrow-left" size={14} /> Learning paths</a>
  <header class={`progression-overview-header ${shadeClass(data.progression.shade)}`}>
    <div class="overview-title-icon"><IconGlyph name={data.progression.icon || "route"} size={27} fallback="route" /></div>
    <div class="overview-title">
      <p class="eyebrow">LEARNING PATH</p>
      <h1>{data.progression.name}</h1>
      <p>{data.progression.description || `${data.steps.length} quizzes in this learning path.`}</p>
      <div class="overview-facts"><span>{data.progression.passPercentage}% to pass</span><span>{data.steps.length} quizzes</span><span>{data.enrollments.length} students</span><span>{data.progression.oneAtATime ? "one question at a time" : "all questions at once"}</span><span>{data.progression.showAnswers ? "answers shown" : "answers hidden"}</span><span>{data.progression.selfPaced ? "self-paced" : "teacher released"}</span></div>
    </div>
    <div class="overview-actions">
      <a class="ghost-btn" href={`${base}/${data.progression.id}/edit`}><Icon name="pencil" size={14} /> Edit learning path</a>
      {#if path}<button class="ghost-btn" type="button" title="Export this path and all its quizzes as one PDF" on:click={() => path && downloadPathPdf($account, path)}><Icon name="upload" size={14} /> Export</button>{/if}
      {#if !data.progression.selfPaced}
        <button class="primary-action" type="button" disabled={!waitingCount} on:click={releaseAll}>
          <Icon name={waitingCount ? "unlock" : "check"} size={15} />
          {waitingCount ? `Release ${waitingCount} waiting` : "Everyone ready"}
        </button>
      {/if}
    </div>
  </header>

  {#if message}<p class="message success">{message}</p>{/if}

  <section class="add-students-panel">
    <div>
      <h2>Students on this path</h2>
      <p>{data.enrollments.length} of {data.students.length} {classFilter ? "in this class" : "in all your classes"}{unassigned.length ? ` · ${unassigned.length} not added yet` : " · everyone is added"}</p>
    </div>
    {#if $account.classes.length > 1}
      <label class="path-class-filter"><span class="sr-only">Show students from</span>
        <select bind:value={classFilter}>
          <option value="">All classes</option>
          {#each $account.classes as classRoom (classRoom.id)}<option value={classRoom.id}>{classRoom.name}</option>{/each}
        </select>
      </label>
    {/if}
    {#if data.students.length}
      <button type="button" class="assign-open" on:click={() => (picking = true)}><Icon name="plus" size={15} /> Assign</button>
    {/if}
  </section>

  <div class="progression-overview-heading"><div><h2>Quiz order and student progress</h2><p>Students appear beside the quiz they are currently working toward.</p></div></div>

  <div class="progression-step-list">
    {#each data.steps as step}
      {@const students = studentsAt(step.id)}
      <section class="progression-step-detail" id={`step-${step.id}`}>
        <div class="step-order"><span>{step.position}</span>{#if step.position < data.steps.length}<i></i>{/if}</div>
        <div class="step-detail-content">
          <header>
            <a class="step-quiz-link" href={`/teacher/quizzes/${step.quizId}`} title="Open this quiz">
              <h3>{step.title}</h3>
              <p>{step.questionCount} questions</p>
            </a>
            <div class="step-header-side">
              <span>{students.length} {students.length === 1 ? "student" : "students"}</span>
              {#if data.students.length}
                <button type="button" class="step-send-button" on:click={() => (sending = step)}><Icon name="arrow-right" size={12} /> Send students here</button>
              {/if}
            </div>
          </header>
          {#if students.length}
            <div class="step-students">
              {#each students as enrollment}
                <article>
                  <a class="step-student-link" href={studentHref(enrollment)}><span class="student-avatar">{enrollment.studentName[0]}</span><strong>{enrollment.studentName}</strong></a>
                  {#if enrollment.released}
                    <span class="release-status ready"><Icon name="check" size={12} /> Ready</span>
                  {:else if data.progression.selfPaced}
                    <span class="release-status ready"><Icon name="unlock" size={12} /> Opens automatically</span>
                  {:else}
                    <span class="release-status waiting"><Icon name="lock" size={12} /> Waiting</span>
                    <button type="button" on:click={() => releaseOne(enrollment)}><Icon name="unlock" size={12} /> Release</button>
                  {/if}
                </article>
              {/each}
            </div>
          {:else}
            <p class="step-no-students">No students are at this quiz right now.</p>
          {/if}
        </div>
      </section>
    {/each}
  </div>

  {#if completed.length}
    <section class="progression-completed" id="completed"><h2><Icon name="check" size={17} /> Completed</h2><div class="completed-student-links">{#each completed as student}<a href={studentHref(student)}>{student.studentName}</a>{/each}</div></section>
  {/if}
  <footer class="overview-delete">
    <p>Done with this learning path? Deleting it removes students' progress on it. The quizzes stay in your quiz library.</p>
    <button class="ghost-btn danger" type="button" on:click={deletePath}>Delete learning path</button>
  </footer>
</section>

{#if picking}
  <AssignDialog
    title={`Assign students to ${data.progression.name}`}
    subtitle="Everyone you pick starts at the first quiz in this path."
    kind="student"
    items={unassigned}
    onClose={() => { picking = false; }}
    onConfirm={assignStudents}
  />
{/if}

{#if sending}
  <AssignDialog
    title={`Send students to ${sending.title}`}
    subtitle="Everyone you pick goes straight to this quiz and can start it right away."
    kind="student"
    verb="Send"
    busyLabel="Sending…"
    confirmIcon="arrow-right"
    items={sendCandidates(sending)}
    onClose={() => { sending = null; }}
    onConfirm={sendToStep}
  />
{/if}
