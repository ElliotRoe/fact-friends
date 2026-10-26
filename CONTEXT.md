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

**Class**:
A roster: a name and the students on it. A class has no code and no joining
rules of its own; students join a session, not a class.
_Avoid_: Section, period, group

**Student**:
One child, on one class list or among the New students.
_Avoid_: Account, user

**New students**:
Students who joined a session with a name that wasn't on any class list, and
haven't been moved into a class yet. Their progress counts like anyone else's.
_Avoid_: Unsorted, guests, pending students

**Duplicate student**:
A second student who is the same child, usually created by typing their name
differently when joining a session.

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

**Session**:
The teacher's computer, open on Fact Friends, letting students join. Only then
can students reach their learning paths: they sit the quiz for their step, and
the attempt comes back to the teacher's computer, is recorded, and moves them
along. Students from any class can join the same session. Learning paths are
only ever taken in a session.
_Avoid_: Live class, live mode, online mode

**Session code**:
The six digits students type to join a session. Each teacher has one, and it
stays the same from day to day until they ask for a new one.
_Avoid_: Class code, join code, PIN

**Joining rule**:
What a session does with a name that isn't on any class list: turn it away
(class lists only), ask the teacher first, or let anyone in. A setting of the
session, not of a class.
_Avoid_: Sign-up mode, open class, closed class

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
