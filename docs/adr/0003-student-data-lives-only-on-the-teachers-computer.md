---
Status: accepted (the live class part is superseded by ADR 0006)
---

# Student data lives only on the teacher's computer; live classes connect straight to it

We want to store no student data at all. Fact Friends drops PocketBase, its
accounts and its server code. A teacher's classes, rosters, quizzes, paths and
attempt history live in their own browser, with a backup file as the way to move
or recover them. Students reach their learning path through a **live class**:
the teacher's open tab claims the class code as an address on a PeerJS
matchmaking server (`peer.factfriends.com`, falling back to the shared
`peer.teacher.dev`), and student devices connect straight to it, through
Cloudflare's TURN relay where a school network blocks direct connections. This
is the pattern Happy Hallways and Class Gauntlet already use. The matchmaking
server and the relay store nothing.

The student's device marks the quiz and sends the score and the full attempt to
the teacher's computer, which records it and moves the student along. If the
teacher's computer can't be reached, the result waits on the student's device
and is sent the next time anyone opens that class's link there.

## Considered Options

- **Signed result PDFs graded by drag-and-drop.** Students download a PDF and
  the teacher drops a batch onto a grading screen. Signing in the browser can't
  stop tampering, because the key sits in the student's browser. A stateless
  signing server could, but we didn't want any server component.
- **Snapshot links.** The roster and each student's step are encoded in the
  class link, and the teacher re-posts a fresh link after every grading round.
  It works without any connection, but the link changes constantly and grading
  is a manual chore.
- **A Google Sheet per class** gives a stable link with shared state. But it
  needs a public sheet that exposes the roster and progress to anyone with the
  link, plus a Google Cloud project and OAuth consent that many district admins
  block.

## Consequences

- Learning paths only work while the class is live on the teacher's computer.
  Tracked homework is gone; homework becomes a practice link (ADR 0004).
- One class is live at a time. While it is live, closing the tab asks "are you
  sure?", and a status light shows whether students can connect. First-time
  setup offers a network check, because some school networks will block live
  classes entirely.
- A student could fake a score by changing what their browser sends. We
  accepted this: it's a math-facts practice tool, and a determined student could
  just as easily use a calculator.
- Clearing the browser loses everything since the last backup, so the app
  reminds teachers to back up. Teachers moving off the old hosted version get a
  backup file made by a one-time export script.
- A class code is now an address that only one teacher can hold at a time, so
  new codes are 6 digits and a taken code is replaced. (ADR 0006 replaced class
  codes with one session code per account.)
