# Fact Friends

Fact Friends helps teachers organize math-fact learning paths and quizzes, then
lets students practice them. It stores no student data: a teacher's classes,
quizzes and students' progress live only in that teacher's browser.

- **Live classes** run learning paths. The teacher's open tab answers at the
  class code, and students' devices connect straight to it over PeerJS.
- **Practice links** carry one quiz inside the link. Students download a
  result PDF to hand in however the teacher asks.

See `CONTEXT.md` for the vocabulary and `docs/adr/` for why it works this way.

## Work on the app

```bash
bun install
bun run dev      # http://localhost:8000
bun run check    # type check
```

Students on networks that block direct connections are relayed through
Cloudflare's TURN servers. To try that locally, put `TURN_KEY_ID` and
`TURN_KEY_API_TOKEN` in `.env.local`; without them, devices still connect
directly where the network allows.

## Run in production

`bun run build` writes a static site to `build/`. On Vercel, `api/turn.ts`
runs as the one function, handing out short-lived relay logins. Set these in
the Vercel project:

- `TURN_KEY_ID`, `TURN_KEY_API_TOKEN`: Cloudflare TURN key.
- `VITE_CF_BEACON_TOKEN` (optional): Cloudflare Web Analytics.

The matchmaking server is `peer.factfriends.com`, falling back to the shared
`peer.teacher.dev`; see `src/lib/peer.ts`.

## Moving teachers off the old hosted version

`scripts/export-teacher-backups.ts` reads a copy of the old PocketBase
database and writes one backup file per teacher, which they load from
Settings → Restore a backup. See the comment at the top of the script.
