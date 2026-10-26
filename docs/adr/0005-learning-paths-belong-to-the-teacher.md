---
Status: accepted (partly supersedes ADR 0001; the class dropdown is replaced by ADR 0006)
---

# Learning paths belong to the teacher, not to a class

ADR 0001 made quizzes the teacher's but kept learning paths per class. Now paths
are the teacher's too. The teacher's screens have three top-level areas: a class
dropdown (each class's roster), Learning paths, and Quizzes. A path's passing
score, pacing, one-question-at-a-time and show-answers settings belong to the
path, so they are the same in every class that uses it. A teacher who wants a
class to differ copies the path. A class has no list of its own paths: its paths
are the ones its students are on.

ADR 0001 turned down shared paths because of per-class settings, per-class
release, and the risk that one reorder would move students in several classes.
Keeping the settings on the path removes the first two. The third was never
real, because a student's place points at a step and not at a position number,
so reordering leaves everyone on the quiz they were on.

## Consequences

- An edit to a path reaches every class using it, and the path editor has to
  show who it affects ("47 students in 3 classes").
- Removing a step that some students are on moves them to the step that takes
  its place. Their past attempts stay in their history.
- Ready-made paths are in every new teacher's library from the first visit, so
  setting up a class needs only a name and a roster.
- We made this change together with the move to browser storage (ADR 0003), so
  saved data, backups and the migration script only had to be designed once.
