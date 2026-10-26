---
Status: accepted (supersedes ADR 0002)
---

# A single quiz goes out as a practice link, never as a tracked assignment

ADR 0002 let a teacher assign one tracked quiz by hiding it inside a one-step
learning path. With live classes (ADR 0003), we limited tracking to learning
paths. A single quiz now goes out as a **practice link**: the whole quiz is
encoded in the link, the student takes it and downloads a Result PDF, and
nothing reaches the teacher's computer. This also removes the `standalone` path
flag and the filtering it needed everywhere paths are listed.

## Consequences

- There is one meaning for "a single quiz", untracked, and one for "tracked
  work", a learning path in a live class.
- A practice link needs no roster and no teacher's computer, so it works for
  homework and doesn't need the teacher to be online.
- A Result PDF is for a person to read. Nothing reads it back into the app.
