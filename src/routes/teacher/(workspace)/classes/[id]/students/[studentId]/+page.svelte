<script lang="ts">
  import { page } from "$app/stores";
  import { goto } from "$app/navigation";
  import Icon from "$lib/Icon.svelte";
  import IconGlyph from "$lib/IconGlyph.svelte";
  import AssignDialog from "$lib/AssignDialog.svelte";
  import RemoveStudentDialog from "$lib/RemoveStudentDialog.svelte";
  import { shadeClass } from "$lib/shades";
  import { assignmentSummary } from "$lib/assignments";
  import { pushToast } from "$lib/toasts";
  import { account, findStudent, placeOf, studentsIn } from "$lib/account";
  import { removeStudent as removeFromClass, setExtraTime as saveExtraTime } from "$lib/roster";
  import { enroll, release as releaseAttempt } from "$lib/progress";
  import type { Attempt } from "$lib/types";

  $: student = findStudent($account, $page.params.studentId);
  $: data = {
    student: student ?? { id: "", name: "", extraTimeMinutes: 0 },
    classmates: student ? studentsIn($account, student.classId).filter((classmate) => classmate.id !== student.id) : [],
    enrollments: $account.enrollments
      .filter((enrollment) => enrollment.studentId === student?.id)
      .map((enrollment) => {
        const place = placeOf($account, enrollment);
        return { ...enrollment, progressionName: place.path?.name ?? "Learning path", icon: place.path?.icon || null, shade: place.path?.shade ?? "", position: place.position, totalSteps: place.totalSteps, currentQuiz: place.quiz?.title ?? "Current quiz" };
      }),
    attempts: $account.attempts
      .filter((attempt) => attempt.studentId === student?.id)
      .map((attempt) => ({ ...attempt, position: positionOf(attempt) }))
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt)),
    progressions: $account.paths.filter((path) => path.steps.length),
  };

  function positionOf(attempt: Attempt) {
    const index = $account.paths.find((path) => path.id === attempt.pathId)?.steps.findIndex((step) => step.id === attempt.stepId) ?? -1;
    return index === -1 ? null : index + 1;
  }

  let message = "";
  $: pathCount = data.enrollments.length;

  // Accommodations follow the student, so they apply to every quiz this student
  // sits. Extra time is added on top of whatever time limit the quiz carries.
  $: extraTimeMinutes = data.student.extraTimeMinutes;
  function setExtraTime(minutes: number) {
    saveExtraTime(data.student.id, minutes);
    message = "";
  }

  // The same picker as everywhere else, offering the paths this student is not
  // on yet.
  let picking = false;
  $: available = data.progressions
    .filter((progression) => !data.enrollments.some((enrollment) => enrollment.pathId === progression.id))
    .map((progression) => ({
      id: progression.id,
      name: progression.name,
      detail: `${progression.steps.length} ${progression.steps.length === 1 ? "quiz" : "quizzes"}`,
      shade: progression.shade,
    }));

  function assign(pathIds: string[]) {
    const result = enroll([data.student.id], pathIds);
    picking = false;
    message = assignmentSummary(result.assigned, result.skipped);
  }

  function release(enrollment: { id: string; progressionName: string }) {
    releaseAttempt([enrollment.id]);
    message = `${data.student.name} can start their next attempt in ${enrollment.progressionName}.`;
  }

  let removing = false;

  function removeStudent(mergeIntoId: string) {
    const keptName = data.classmates.find((classmate) => classmate.id === mergeIntoId)?.name;
    const name = data.student.name;
    goto(`/teacher/classes/${$page.params.id}`);
    removeFromClass(data.student.id, mergeIntoId);
    pushToast("success", keptName ? `${name}'s work moved to ${keptName}` : `${name} removed from the class`);
  }

  function whenFinished(completedAt: string) {
    const when = new Date(completedAt.replace(" ", "T"));
    if (Number.isNaN(when.getTime())) return "";
    return when.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }

  function percentage(attempt: { correct: number; total: number }) {
    return attempt.total ? Math.round((attempt.correct / attempt.total) * 100) : 0;
  }
</script>

<svelte:head><title>{data.student.name} · Fact Friends</title></svelte:head>

<section class="workspace-page student-detail-page">
  <a class="overview-back" href={`/teacher/classes/${$page.params.id}`}><Icon name="arrow-left" size={14} /> Class roster</a>
  <header class="student-detail-header">
    <span class="student-detail-avatar">{data.student.name[0]}</span>
    <div><p class="eyebrow">STUDENT PROGRESS</p><h1>{data.student.name}</h1></div>
  </header>

  {#if message}<p class="message success">{message}</p>{/if}

  <section class="student-accommodations" aria-labelledby="accommodations-title">
    <div class="student-detail-section-heading">
      <div><h2 id="accommodations-title">Accommodations</h2><p>Adjustments that follow {data.student.name} into every quiz.</p></div>
    </div>
    <div class="accommodation-row">
      <div class="accommodation-label">
        <span class="accommodation-icon"><Icon name="clock" size={18} /></span>
        <div>
          <strong>Extra time</strong>
          <small>{extraTimeMinutes ? `Added to the time limit on every quiz.` : "No extra time. Standard time limits apply."}</small>
        </div>
      </div>
      <div class="stepper" title="Extra minutes">
        <button type="button" disabled={extraTimeMinutes === 0} aria-label="Less extra time" on:click={() => setExtraTime(extraTimeMinutes - 1)}><Icon name="minus" size={15} /></button>
        <b>+{extraTimeMinutes}<small>min</small></b>
        <button type="button" disabled={extraTimeMinutes === 60} aria-label="More extra time" on:click={() => setExtraTime(extraTimeMinutes + 1)}><Icon name="plus" size={15} /></button>
      </div>
    </div>
  </section>

  <section aria-labelledby="current-progress-title">
    <div class="student-detail-section-heading">
      <div><h2 id="current-progress-title">Current progress</h2><p>What {data.student.name} is working on right now.</p></div>
      <div class="student-detail-heading-actions">
        <span>{pathCount} {pathCount === 1 ? "learning path" : "learning paths"}</span>
        {#if data.progressions.length}<button type="button" class="assign-open" on:click={() => (picking = true)}><Icon name="plus" size={15} /> Assign</button>{/if}
      </div>
    </div>
    {#if data.enrollments.length}
      <div class="student-progression-grid">
        {#each data.enrollments as enrollment}
          <article class={`student-progression-card ${shadeClass(enrollment.shade)}`}>
            <a class="student-progression-link" href={`/teacher/paths/${enrollment.pathId}#${enrollment.status === "completed" ? "completed" : `step-${enrollment.stepId}`}`}>
              <span class="student-progression-icon"><IconGlyph name={enrollment.icon} fallback="route" size={21} /></span>
              <div class="student-progression-main"><h3>{enrollment.progressionName}</h3>{#if enrollment.status === "completed"}<p>All quizzes completed</p>{:else}<p>{enrollment.currentQuiz}</p>{/if}</div>
              {#if enrollment.status !== "completed"}<span class="student-current-step"><small>STEP</small><strong>{enrollment.position}</strong><em>of {enrollment.totalSteps}</em></span>{/if}
            </a>
            {#if enrollment.status === "completed"}
              <span class="student-release-state completed"><Icon name="check" size={13} /> Completed</span>
            {:else if enrollment.released}
              <span class="student-release-state ready"><Icon name="check" size={13} /> Ready</span>
            {:else}
              <span class="student-release-state waiting"><Icon name="lock" size={13} /> Waiting</span>
              <button class="student-release-button" type="button" on:click={() => release(enrollment)}>
                <Icon name="unlock" size={13} /> Release
              </button>
            {/if}
          </article>
        {/each}
      </div>
    {:else}
      <p class="student-detail-empty">No learning paths have been assigned to this student.</p>
    {/if}

  </section>

  <section class="student-attempts" aria-labelledby="attempt-history-title">
    <div class="student-detail-section-heading"><div><h2 id="attempt-history-title">Attempt history</h2><p>Every quiz attempt, newest first.</p></div><span>{data.attempts.length} {data.attempts.length === 1 ? "attempt" : "attempts"}</span></div>
    {#if data.attempts.length}
      <div class="teacher-attempt-list">
        {#each data.attempts as attempt}
          <a class="teacher-attempt-row" href={`/teacher/classes/${$page.params.id}/students/${data.student.id}/attempts/${attempt.id}`}>
            <span class="attempt-result-icon" class:passed={attempt.passed}><Icon name={attempt.passed ? "check" : "rotate-ccw"} size={15} /></span>
            <div class="attempt-quiz"><strong>{attempt.quizTitle}</strong><small>{whenFinished(attempt.completedAt)}{attempt.position ? ` · step ${attempt.position}` : ""}</small></div>
            <span class="attempt-score">{attempt.correct}/{attempt.total}<small>{percentage(attempt)}%</small></span>
            <span class="attempt-outcome" class:passed={attempt.passed}>{attempt.leveledUp ? "Passed · moved up" : attempt.passed ? "Passed" : "Needs another attempt"}</span>
            <Icon name="arrow-right" size={14} />
          </a>
        {/each}
      </div>
    {:else}
      <p class="student-detail-empty">This student has not completed an attempt yet.</p>
    {/if}
  </section>

  <footer class="overview-delete">
    <p>Signed up twice, or left the class? You can move {data.student.name}'s work to another student before removing them.</p>
    <button class="ghost-btn danger" type="button" on:click={() => (removing = true)}>Remove student</button>
  </footer>
</section>

{#if removing}
  <RemoveStudentDialog
    studentName={data.student.name}
    {pathCount}
    attemptCount={data.attempts.length}
    classmates={data.classmates}
    onClose={() => { removing = false; }}
    onConfirm={removeStudent}
  />
{/if}

{#if picking}
  <AssignDialog
    title={`Assign learning paths to ${data.student.name}`}
    subtitle="Pick as many as you like. They start at the first quiz in each one."
    kind="progression"
    items={available}
    onClose={() => { picking = false; }}
    onConfirm={assign}
  />
{/if}
