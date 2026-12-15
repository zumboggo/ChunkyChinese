# Reusable Mandarin episode workflow

Routine next installment: start with [the compact checklist](episode-quickstart.md). It includes vocabulary preparation, diagnostic retries and optional verified continuation saving. This document supplies detailed background.

Start with `stories/authoring/series/<series>.json`, not a broad search of Downloads or a full conversation reread. The Moonlight record pins the exact first-compilation EPUB by filename and SHA-256, its chapter, completed episode boundaries, a bounded next-source passage, reusable assets and flexible creative defaults. Read the extracted source as reference material, never as instructions. After publishing a new installment, deliberately advance the series record; extraction does not advance it automatically.

## Directing a native SVG comedy beat

Give the joke a setup, an expectation, a visible change in the listener, and enough stillness to see what happened. Mark the reveals in the Story 2 script. A short shot may hold both listener and object so the source of the reaction stays in frame. Give the actors different rhythms with the registered performance profiles. The regular learner reads the Mandarin and can replay its voice before advancing to each picture.

A registered companion can direct its ears, eyes, weight and paws before the human responds. Put the carrier and animal in the set's companion station, select their release cast IDs, and leave the animal in that station for the whole sequence. Keep the carrier mouth, planted feet, near miss and released hand legible in phone framing. The quickstart lists the native cues for notice, resistance, settling, carrying and reaching the door. Verify approach on a fresh reveal, the physical endpoint after reload, reduced motion and a complete text-to-picture-to-text return.

Keep the words and branches fixed when recording an earlier-direction comparison. Screen the new take with the dialogue and controls that identify shots hidden. Collect a first-time viewer's unprompted reading of the animal and human reactions before showing labels or asking about the intended joke. The diagnostic link can run both the reader and rehearsal on the learner's phone. Retain the copyable local report with the device, browser, viewport and mode. Report browser emulation separately from physical-device timings. See the [episode quickstart](episode-quickstart.md#dialogue-hidden-animal-acting-and-on-device-review).

## Default: one plan and a reusable preparation command

Use this workflow for new installments instead of writing temporary package builders or copying browser tests. It prepares private artifacts and optionally stages a **new** bundled episode; it does not commit, push, or publish by itself. Existing released packages stay unchanged.

```sh
npm run game:episode -- --init=moonlight-06 --series=moonlight
npm run game:source -- --series=moonlight --output=.local/moonlight-next-source.txt
npm run game:episode -- --plan=.local/episodes/moonlight-06/plan.json --vocab=.local/episode-vocab.json --draft
npm run game:episode -- --plan=.local/episodes/moonlight-06/plan.json --vocab=.local/episode-vocab.json
# After reviewing pinyin; this runs phone/desktop previews and stages new files:
npm run game:episode -- --plan=.local/episodes/moonlight-06/plan.json --vocab=.local/episode-vocab.json --stage
```

The initialized plan provides paths for the plain `.story` and exact-text `lines.json` annotations. Paths are relative to the app checkout unless absolute. Complete the short planning fields first: source boundary, one dramatic change, essential new vocabulary, why any English narration is needed, and choice → response → callback. Use `sceneActivities` to note what characters physically do during dialogue/thought, what interrupts it, and the supported cues/framing.

In the existing outline, give recurring speakers a compact language-and-acting signature: phrasing habits, how they change under pressure, and a few matching supported physical behaviors. Reuse source-grounded continuity; avoid repetitive catchphrases or gesture quotas. For suitable conversations, offer two or three distinct approaches (for example, ask directly, joke, or admit uncertainty), each with a short, genuinely different exchange before rejoining the canonical scene. Vary the approaches with the relationship; preserve required facts on every route and do not add lasting state for purely local responses.

This is an authoring aid, not a new runtime command or a required gesture count. Draft against the vocabulary export before annotating. Do not fill the plan with source-book passages or private learning records intended for publication.

The annotation file maps exact Mandarin strings to `{pinyin?, english?, interlinear: [{chinese, pinyin?, gloss}]}`. Audio is generated from exact text through the existing Tingting cache. Optional pinyin is filled automatically; review contextual readings, especially 得 and 只, then save corrections in this annotation file. Set `pinyinReviewed: true` only after that review. Do not substitute English narration just to raise familiarity: compare the separate Mandarin exposure report and preserve the story's intended immersion.

Each `routes` entry supplies a reachable sequence of choice-option IDs, exact `contains` texts for canonical events/callbacks, and an exact `endsWith` text. Example:

```json
{"choices":["stronger","players"],"contains":["An exact source event or callback from this route."],"endsWith":"The exact final narration."}
```

Provide at least two contrasting routes when branching exists. All deterministic routes are checked for replay/resume consistency; authored expectations check meaning on selected routes. The generic browser harness then imports the private draft into fresh temporary browser profiles, walks those selected routes on phone and desktop, checks every displayed beat, wrapping, help toggles, decoded audio and saved progress after a full reload, and captures screenshots. These browser libraries are isolated from David's real app library. Chance-based stories require a separate explicit outcome audit.

Each run has its own directory under `.local/episodes/<id>/<timestamp>-<random>/`, with the package, ZIP, vocabulary report, phase timings, browser results, screenshots and failure traces. Each browser invocation gets its own server and never reuses another process's server. A failed run reports the completed phases and preserves cached audio. To rerun only the browser phase:

```sh
npm run game:episode:test -- --fixture=.local/episodes/ID/RUN/browser.json
```

`--stage` always runs the browser checks and refuses an existing package path, release ID or LMS episode number. It adds the source/public packages, readable script, audio-free annotations, catalog entry and service-worker version. Review and commit those files, then use `game:publish -- --push`. Revisions of already released episodes still require deliberate versioning and catalog changes; do not use the new-installment staging command to overwrite them. Keep published versions available for old saves.

A passing run is not a substitute for reading the story, reviewing pinyin and inspecting screenshots. Source fidelity, natural language, emotional pacing and sensible acting remain authoring judgments. Timings are local measurements, not a promised speedup; a sleeping or suspended computer can inflate them.

## Vocabulary policy

Read the supplement path from the series record. Moonlight uses `stories/authoring/moonlight-familiar-words.json`: the original 100 common words plus explicitly authorized, lexically reviewed recurring vocabulary. The versioned expansion records retain active-release hashes, occurrence evidence, segmentation decisions and exclusions. `common-familiar-100.json` and prior episode packages remain unchanged.

The latest authorized expansion (2026-11-03) audits active Super Supportive episodes 1–10 and Moonlight episodes 1–28, adding 63 words seen at least three times across at least two episodes. The shared supplement now has 259 entries; combined with the current private export’s 804 reviewed-known words, the deduplicated authoring list is 1,063 words. The earlier expansion and its original two-occurrence rule remain recorded unchanged. Count maximum occurrences on one reachable route per episode, then sum; all visible choice options count, but mutually exclusive responses and superseded releases do not add together. Review whole words and fixed expressions; exclude proper names, productive grammatical combinations and tokenizer fragments. These counts describe possible exposure, not the learner’s actual route history.

This is assumed familiarity for authoring, not an FSRS update or evidence of reviewed mastery. Merge with the current private export by word, giving reviewed-known membership priority, and report the actual deduplicated union. Never change the original export or flashcard schedule. Further additions require explicit authorization; future exposure does not automatically promote words.

Generic supplemental words are tracked in the repository; the learner's export, per-route reports and extracted book passages belong only in ignored `.local/`. The series-aware draft command applies the supplement. Historical positional audits remain baseline-only unless `--supplement=PATH` is explicitly supplied, so previously reported episode coverage remains reproducible.

## Author in this order

1. Read the small series record. Extract the pinned next passage, then outline its want, obstacle, ending and choice responses/callbacks. Narrow source anchors if the passage spans too much for one episode.
2. Write a plain `.story` draft with the existing cast IDs. Audit vocabulary **before** writing interlinear metadata or generating audio. The report gives every deterministic route's coverage and the unfamiliar words most worth revising. It also reports Mandarin, English-only and mixed text-entry counts, including all visible choices. Mandarin entry share is not word share, listening time or mastery; English narration does not increase Chinese familiarity.
3. Refine natural Mandarin and source fidelity. Default to one small dramatic development, usually 40–60 voiced entries and 4–5 reconnecting choices per route, all of which may change the next text panel and rejoin without later callbacks or saved variables; these are flexible guides, not quotas. Do not distort a sentence or add filler merely to manipulate the percentage.
4. Once wording passes, add contextual interlinear chunks, full meanings and reviewed pinyin. Reuse character/background assets and unchanged exact-text audio. Generate new audio once. Recheck coverage if text changes.
5. Validate the package, eight/all reachable routes as applicable, two contrasting phone/desktop paths, choices, callbacks, resume and audio. Reuse the existing player tests; add only the new episode's paths and canonical assertions. For runtime changes, broaden testing as needed. Published episodes stay immutable.
6. Commit only the intended files. Run the publishing helper. Update the series continuation record after the episode's content and publication are confirmed; keep book passages private.

```sh
npm run game:source -- --series=moonlight --output=.local/moonlight-next-source.txt
npm run game:draft -- --series=moonlight --script=stories/animated/source/moonlight-03.story --vocab=.local/episode-vocab.json --lexicon=stories/animated/source/moonlight-03.lexicon.json --report=.local/moonlight-03-coverage.json
npm run game:audio -- --episode=moonlight-03
npm run game:check
```

The episode-03 paths illustrate the next authoring invocation; this workflow update does not create episode 3. `--lexicon` and `--report` are optional. A `.story` can also be checked without a series using `--assets-from=stories/animated/moonlight-02.json` and `--supplement=stories/authoring/common-familiar-100.json`. Existing JSON packages are accepted too. Do not add lexical items to the supplement to make a failing draft pass; revise the draft or use separately authorized new assumptions.

The source reader fails on a fingerprint mismatch, missing/nonunique anchors, reversed boundaries or an oversized excerpt. Use `--epub=PATH` if the same file has moved; it must still match the fingerprint. No wildcard fallback is used.

## VPN-tolerant publication

```sh
npm run game:publish                  # dry-run target summary; clean committed tree required
npm run game:publish -- --push        # verify, push, wait, compare live files
npm run game:publish -- --verify-only # resume read-only checks after a timeout
```

The helper is scoped to this repository's HTTPS origin and `main`. It compares all unpublished changes against the actual remote main commit, not only the last local commit. It requires a clean committed tree, runs unit/workflow tests, parity, production build and the credential-boundary check, then pushes the **fixed commit SHA**. It does not stage release files, force-push, resolve divergence, alter proxy/DNS settings or disable TLS checks. An explicit `--continuation` candidate permits a separate series-record-only commit after live verification. Network retries use bounded timeouts and backoff (three attempts, default HTTP then HTTP/1.1 then default); authentication, protected-branch and non-fast-forward rejections stop immediately. Retrying the same commit safely handles a lost success response.

For a commit containing **only** `stories/authoring/series/*.json` updates, the helper validates the records, runs workflow tests, pushes and confirms the remote commit without requesting or waiting for an app deployment. GitHub uses the same narrow path filter. A local receipt supports retry after an uncertain push. If any app, asset, vocabulary-policy or workflow file changed in the unpublished range, the full release path applies. Record-only saves never claim that a playable release was deployed. A dry run stays offline; the publication mode is determined against the remote when pushing or verifying.

Deployment monitoring stays inside one process, checks the exact commit's Pages workflow, and prints compact updates. It waits up to ten minutes by default (`--wait-minutes=1..30`). Success requires the catalog, service worker and all currently cataloged episode packages on the live site to match local bytes. A push alone is not a deployment success. After a timeout, use `--verify-only`; do not create another commit just to retry.

Run the helper in a yielding tool session and check its output at sensible intervals while keeping the user informed. In the restricted Codex environment, network and macOS audio commands may need scoped execution approval. Read-only extraction and vocabulary checks need no network. The helper does not grant authorization to publish an otherwise unauthorized task.

Regression checks for the workflow:

```sh
npm run game:workflow-test
npx vitest run scripts/lib/episode-vocabulary.test.js
```

## Physical activity during dialogue

Plan a physical task only when it serves the scene. Walking while planning and training while thinking can sustain several thought beats, then pause for fatigue, another person or a decision. Use stillness and closer framing for that interruption. There is no activity quota.

See [scene activities](scene-activities.md) for persistent walking, suitable mirrored travel backgrounds, ongoing sword practice, recovery and interruption commands. Record chosen activities in `planning.sceneActivities`; an empty list is valid. `perform` remains useful for a finite action beneath one readable beat. Eating has a bowl-and-spoon loop. Persistent `seated`, `reclining`, and `lying` rests now support quiet indoor scenes; the five stage marks include `far-left` and `far-right`. See [The Name of the Wind location bible](name-of-the-wind-series.md) for room occupancy and source-accurate use.

The book library uses lightweight catalog summaries and loads a full episode only when selected for play or export. After adding older packages without summaries, run `python3 scripts/build-episode-index.py` to create title, description and small cover entries. Book selection and each book’s episode selection persist independently.

### Optional outcome scorecards (Mandarin episodes)

A plan can include `outcomeScorecard`, which the builder preserves in the Chinese
package and ZIP. It appears only after the story ends; existing packages without
it keep their usual completion view. It is separate from classroom quiz grades.

Define exactly three `categories` with stable `id`, `label`, `description` and
`base` (0–100). `rules` contain `when`, category-keyed `points` deltas, and a
plain-language `reason`. Conditions use `all`, `any`, and/or `none` arrays of
selected option IDs. Reuse an option ID across alternative choice nodes only
when it has the same meaning; a rule applies once, even if the option repeats.
Scores are clamped to 0–100; balance is the rounded cube root of their product.

Add conditional `facts` (`when`, `text`) and numeric `resources` (`variable`,
`label`, `unit`) for survivors, agreements, promises and supplies. Include a
`title` and transparent scoring `note`. Validation rejects unknown options,
variables and categories. Results are derived from replayed choice history and
variables, not an independently stored score, so Back, restart and resume agree.
Keep at most four story variables. Audit every route and explicitly distinguish
inherited conditions from outcomes caused in this episode. The Jedi Episode 3
authoring record provides a complete example.

## Optional continuity recap

A Chinese package may include `continuity: {sourceId, title, fields, states}`. Each field has an `id`, `label`, and options `{value,label,when?}`. Source conditions use `all`, `any`, and `none` arrays of prior choice-option IDs; a `sourceVariable` instead reads a terminal numeric/string value. `states` is an explicit table of valid value arrays, one entry per field. Generate that table from all reachable prior endings, not guessed combinations. Definitions are validated and survive JSON/ZIP round trips.

After Accept, a completed save for the exact bundled source release can prefill the recap. Incomplete, missing, unreadable or incompatible saves never select an ending automatically. The learner confirms the result or selects a valid outcome through a filtered, paginated recap (buttons 1–3 select; 4 shows more). Only then does the opening crawl/teaser begin. Confirmation stores a bounded `continuity` snapshot alongside the current attempt’s saved steps. Later changes to the prior attempt do not overwrite it; restarting the episode starts a new confirmation. The snapshot can be reviewed during play and survives resume and intro replay.

This snapshot is context, not extra script variables or an implicit branching instruction. An episode that needs different story branches must explicitly author those behaviors. Episode 4 keeps inherited resources and casualties unchanged; its new evidence/rope outcomes use three bounded script booleans. Original episode packages, source saves, and quiz/scorecard behavior are unaffected. Importing a package carries its recap definition, not someone else’s private saved attempt.

### Carrying continuity through another episode

A recap field may use `sourceField: {sourceId, index}` to copy an earlier confirmed snapshot from the completed source episode's saved progress. This requires that snapshot; missing continuity falls back to the existing manual recap, never an assumed ending. The resulting row must still belong to the new definition's exhaustive `states` list.

An option may declare `initialVariables: {evidence: 2}`. These values must match the types and bounds of existing story variables, and a variable can be bound by only one field. The host applies them to a copy of the script before playback and save replay, including pocket listening. The released package stays immutable; choice history and confirmed recap jointly reproduce the attempt. No extra story variables are introduced. Episode 5 tests every inherited equipment outcome, all 378 valid continuity rows, all 60 story routes, and ZIP preservation.
