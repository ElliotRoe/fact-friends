# Fact Friends

Math fact practice. A teacher builds sequences of short quizzes, assigns them to
students, and controls when each student may sit their next attempt.

## Language

**Learning path**:
An ordered sequence of quizzes a student works through, one at a time, repeating
a quiz until they meet its passing score. A path belongs to the teacher, not to
a class: students from several classes can be on the same path, and it carries
its own passing score and pacing wherever it is used. A class's paths are simply
the ones its students are on.
_Avoid_: Progression, practice path, progression path, ladder

**Quiz**:
A fixed list of math fact questions, in the order the teacher arranged them. A
quiz belongs to the teacher, not to a class, so one quiz can be used by the
paths of several classes at once and an edit reaches all of them.
_Avoid_: Test, worksheet, assessment

**Step**:
One position in a learning path: the path's Nth quiz.
_Avoid_: Level, stage

**Enrollment**:
A student's place on a learning path — which step they are currently working
toward, and whether the path is finished.
_Avoid_: Assignment, membership

**Release**:
A teacher granting one student one attempt at the quiz they are currently on. A
self-paced path releases the next attempt automatically instead.
_Avoid_: Unlock, publish, open

**Student**:
One child in one class. A student belongs to exactly one class.
_Avoid_: Account, user

**Duplicate student**:
A second student in the same class who is the same child, usually created by
typing their name differently when joining an open class.

**Remove student**:
Permanently delete a student from their class, along with any work not merged
into another student first.
_Avoid_: Archive, unenroll

**Merge**:
Move a duplicate student's enrollments and quiz attempts onto the student being
kept, then remove the duplicate. The kept student's name and accommodations stay
as they are.
_Avoid_: Transfer, combine

**Accommodation**:
A per-student adjustment, such as extra time, that applies to every quiz.

**Live class**:
A class whose page is open on the teacher's computer with live switched on.
Only then can students reach their learning path: they sit the quiz for their
step, and the attempt comes back to the teacher's computer, is recorded, and
moves them along. One class is live at a time. Learning paths are only ever
taken in a live class.
_Avoid_: Live mode, session, online mode

**Practice link**:
A link that carries one quiz inside it, for extra practice. A student takes the
quiz and ends with a result PDF; nothing reaches the teacher's computer and
nothing is tracked.
_Avoid_: Offline mode, homework mode, one-off assignment

**Result PDF**:
The file a student downloads at the end of a practice link: their name, the quiz, and
each answer marked right or wrong. The student hands it to their teacher however
the teacher likes (a Canvas upload, a Google Form, email). It is for a person to
read; nothing reads it back in, and it never moves anyone along a learning path.
_Avoid_: Report, receipt, submission
