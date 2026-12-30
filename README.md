# Teach the Martian — one Earth lesson, one exchange student

[![Made with pollinations.ai](https://raw.githubusercontent.com/pollinations/pollinations/main/packages/ui/src/brand/badge-made-with.svg)](https://pollinations.ai/?ref=badge)

Zorp is a Martian exchange student. Everything on Earth is new: queues,
sarcasm, birthday candles, why nobody eats the garnish. Teach Zorp one
thing you know — a knot, a card game, a custom, a word from your dialect —
in your own words. Zorp restates it (with exactly one charming
misunderstanding), asks two questions, and after your correction attempts a
brand-new situation you did not prepare them for. Then **you** grade the
attempt — Got it, Almost, or Way off — and Zorp issues a report card with
what was learned, what is still confusing, and an honorary title for the
teacher.

Built for the Pollinations community quest
[#24039 — Teach the AI](https://github.com/pollinations/pollinations/issues/24039).

## How it works

- **Sign in and pay from your own balance.** The page uses the official
  Pollinations Connect drop-in (`<polli-connect>`, no App Key needed).
  Visitors approve a small budget ($1 cap, 7-day key, one model) on the
  Pollinations consent screen; the app reads the scoped key from the
  element and never asks for, shows, or stores a key.
- **Three text calls per lesson.** Restate-and-questions, the exam attempt,
  and the report card are each one
  `POST https://gen.pollinations.ai/v1/chat/completions` call to
  `openai/gpt-5.4-nano` (`paid_only: false`, so quest credit works and a
  full lesson costs a fraction of a cent). The report card comes back as
  JSON and is parsed defensively (code fences and surrounding prose are
  tolerated; an unreadable card falls back to showing Zorp's raw reply).
- **The teacher stays in the loop.** Unlike a one-shot chat, the player
  corrects Zorp's misunderstanding mid-lesson and grades the attempt
  themselves; the grade and an optional teacher's note shape the report
  card.
- **Sample lesson.** "Play the sample lesson" runs a complete scripted
  lesson (teaching sarcasm) with no sign-in and nothing billed — the
  correction box is pre-filled with a suggestion you can edit, and each
  grade produces its own report card, so anyone can see the full loop
  first.
- **Nothing stored.** No backend, no analytics, no local storage of
  lessons or answers. The session lives in page memory; the connect
  element keeps its key in `sessionStorage` until the tab closes.
- **Errors in plain words.** 401/403 (sign-in refused), 402 (balance),
  429 (rate limit) and 5xx replies become short messages that say what to
  do next, and a failed round can be retried without losing the lesson.
- **Copy transcript.** One click copies the whole lesson — teaching,
  questions, correction, attempt, grade and report card — as Markdown.

## Run it

Static files only; serve the folder with any static host, e.g.:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## License

MIT — see [LICENSE](LICENSE).
