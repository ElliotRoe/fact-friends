---
Status: accepted (partly supersedes ADR 0003 and ADR 0005)
---

# One session for the whole account, not a live class per class

ADR 0003 made each class go live on its own class code, with its own sign-up
rule, one class at a time. Teachers think of it the other way round: they open
Fact Friends at the start of the lesson and students join, whichever class they
happen to be in. So there is now one **session** for the account. It answers at
one session code that stays the same from day to day, and students from any
class can join it. The rule for names that aren't on a class list (class lists
only, ask me first, let anyone in) is a setting of the session, not of a class.
A class is reduced to a roster: a name and its students.

## Considered options

- **Keep a live class per class**, with the class picked on Home. Simple to
  match names against one list, but it means picking a class before every
  lesson, and students in the wrong class's session can't get in.
- **A session that hosts one chosen class.** Same matching, but the joining
  rule still has to live somewhere, and a mixed group still can't join.

## Consequences

- A student's name is matched against every class list. When it is on more
  than one, the student picks their class, and their device remembers who they
  are after that.
- New names added during a session go to **New students**, a list outside any
  class, until the teacher moves them into one. Their progress counts from
  their first quiz.
- Home is the session board and may be on the projector, so it shows what each
  student is doing (taking a quiz, waiting for the teacher, ready, all done)
  and never their step.
- Saved data, backups and the export script from before this change keep the
  first class's code as the session code, so links already given out for that
  class still work. Older class links redirect to the session.
