# Network Tycoon: The Journey — Claude Code kickoff

Paste one of the prompts below into Claude Code, opened in a clone of `r5h2szry7v-hash/Network-Tycoon-gm`.
The plan itself is `docs/NETWORK-TYCOON-JOURNEY-PLAN.md`.

## First session (Phases 0 and 1)

```
We're starting "The Journey" redesign of Network Tycoon (served at /tycoon/, source in tycoon-src/).

Read these first, in order:
1. docs/NETWORK-TYCOON-JOURNEY-PLAN.md  (the plan; follow it)
2. docs/NETWORK-TYCOON-ROAD-DEPOT.md    (how the current road + Depot game is built and tested)
3. docs/NETWORK-TYCOON-ART-DIRECTION.md (art rules, for anything you draw)

Do Phase 0, then Phase 1, each on its own branch from main
(feat/tycoon-journey-0-baseline, then feat/tycoon-journey-1-director).

How I want the work done:
- Branch per phase, push it, and give me the Firebase preview link. Merge only when I say "merge".
- Edit tycoon-src/, run `python3 tycoon-src/build.py`, run the tests
  (`bash tools/tycoon-road-depot/qa/run_all.sh`; use QA_ONLY for quick loops, full run before you report),
  and commit index.html with the sources.
- Test in a headless browser first. Show me phone-size (390x844) screenshots, light and dark.
- Existing saves must keep working; new content starts a few months after load, never applied backward.
- Keep every ntTrack/sendProgress call. Register new analytics events in public/analytics.js,
  the GTM import and docs/analytics/README.md.
- Plain, playful words on screen. No industry jargon.
- Reduce Motion, dark mode, 44 px tap targets, and dialog focus must keep passing.
- Keep the Journey behind its switch until Phase 4.

When each phase is done, give me a short plain-language summary:
what changed, before/after numbers from the harness, screenshots, the preview link, and anything I need to decide.
Then add an entry to the plan's "Progress log" (and the Baseline table after Phase 0).
If a "Decisions for Gary" item comes up, ask me with a short multiple-choice question before building that part.
```

## Later sessions (one phase at a time)

```
Continue "The Journey" redesign of Network Tycoon. Read docs/NETWORK-TYCOON-JOURNEY-PLAN.md
(especially the Progress log) and docs/NETWORK-TYCOON-ROAD-DEPOT.md, then do Phase <N> on
branch <branch name from the plan>, starting from the latest main.
Same working rules as the plan's "Rules that hold for every phase".
Ask me the "Decisions for Gary" items this phase needs before building those parts.
When done: short summary, before/after numbers, light and dark phone screenshots, preview link,
and a Progress log entry. Merge only when I say "merge".
```

## Phase checklist

| Phase | Branch | Needs from Gary first |
| --- | --- | --- |
| 0. Baseline and switch | `feat/tycoon-journey-0-baseline` | nothing |
| 1. The director | `feat/tycoon-journey-1-director` | decision 1 (names) |
| 2. Stops on the road | `feat/tycoon-journey-2-stops` | nothing new |
| 3. Story as acts | `feat/tycoon-journey-3-acts` | decisions 2, 3, 4, 5 |
| 4. Shrink the Depot, flip the switch | `feat/tycoon-journey-4-depot` | decision 8 |
| 5. Regions as seasons | `feat/tycoon-journey-5-regions` | decisions 6, 7 |
| 6. Tune, retain, release | `tune/tycoon-journey-release` | sign-off on targets |
