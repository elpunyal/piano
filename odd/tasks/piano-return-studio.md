# Piano Return Studio — Adaptive Piano Course & AI Teacher

Feature branch: `feat/piano-return-studio`
Delivery strategy: `ask-on-risk` | Forecast authored lines: ~2600 (6 work units)

## Specs

- **S1 (Core goal — returning pianist to previous level and beyond):** "quiero hacer un curso de piano vale el qual es para que yo vuelva al piano, yo ya he tocado el piano y tenia un nivel bueno, solo que hace mucho que no lo toco i quiero que me ayudes que haga un curos deonde haya un porfesot que me ayude al maximo si necesitas buscar ya repositorios en git existentes o lo que sea hazlo pero hazmelo perfecto" / "si, queiro que el porfesor llege a ayudamre allegar al nivel que estaba ntes o mas sabes"
- **S2 (Instrument & sustain pedal + iPad usability):** "bueno tenog un teclado con pedal si" / "que sea mas facil para tenerlo en ipad por ejemplo". Must work smoothly as an iPad-friendly responsive PWA supporting (a) Web MIDI API (for Chrome/Edge on desktop and Web MIDI Browser on iPad), (b) a local PC-to-iPad WebSocket MIDI bridge so iPad Safari works over Wi-Fi without cables, and (c) an on-screen touch virtual keyboard fallback. Must capture NoteOn, NoteOff, velocity, and sustain pedal (CC64).
- **S3 (Interactive sheet music practice engine):** Real MusicXML sheet music rendering (`opensheetmusicdisplay`) synchronized with a visual piano keyboard. Supports Wait Mode (advances only on correct notes/chords), Tempo Mode (metronome, count-in, adjustable tempo 50%–120% with auto-ramp), A–B measure looping, hand isolation (right, left, both), and objective MIDI performance analysis (pitch accuracy, missed/extra notes, timing offset in ms, hand velocity balance, and muddy sustain-pedal detection across harmony changes).
- **S4 (Adaptive AI Piano Teacher):** Diagnostic initial assessment (sight-reading, rhythm, hand independence, pedal/dynamics) that profiles rustiness and builds a personalized progression plan to recover previous intermediate level and push beyond. Post-take measure-by-measure surgical coaching in Spanish, mastery tracking per skill/module, corrective micro-exercise recommendations, and conversational Q&A backed by a local heuristic engine (always works offline) plus optional LLM provider proxy (Gemini, Claude, OpenAI, or Ollama via `.env`).
- **S5 (Structured curriculum + custom song import):** Built-in MusicXML curriculum tailored for returning intermediate pianists (reference level: "llegue a tocar piratas del ccaribe i cosas asi"): Diagnostic Suite + 4 progressive modules (Finger Wake-up & Sight-Reading, Hand Independence & 6/8 Rhythms, Sustain Pedal & Musicality, Progressive Repertoire) plus a MusicXML (`.musicxml`/`.xml`) and MIDI (`.mid`) file importer so the user can practice any piece.
- **S6 (Verification & quality):** Automated Vitest unit tests covering MIDI parsing/routing, performance evaluation (including Wait Mode, timing, velocity balance, and sustain pedal clarity), teacher diagnosis/progression, MusicXML/MIDI parsing, and backend API/WebSocket bridge, plus clean TypeScript typecheck and production Vite build.
- **S7 (Documentation & iPad setup guide):** Clear Spanish documentation in `README.md` and `docs/ARQUITECTURA.md` explaining architecture, how to run locally, how to connect on iPad (both USB + Web MIDI Browser and Wi-Fi Bridge + Safari), and how to configure an optional LLM API key.

## Tasks

- [x] **T1** (S1, S6) — Scaffold Vite + React + TypeScript + Tailwind + Vitest + PWA manifest and core domain types (`src/types/music.ts`) | Route: writer | Commit: fbe4ab7 (Risk: none)
- [x] **T2** (S2, S3) — Implement MIDI input manager (Web MIDI + WebSocket + Virtual), PerformanceEvaluator (Wait Mode, pitch/timing/velocity/pedal CC64), and PianoAudioEngine with unit tests | Route: writer | Commit: 224aea5, 0c2699c (Risk: none)
- [x] **T3** (S4, S5) — Implement PianoTeacherEngine (diagnostic, mastery progression, surgical Spanish feedback, LLM client) and complete MusicXML curriculum + MusicXML/MIDI importer with unit tests | Route: writer | Commit: 311ce38, 0c2699c (Risk: none)
- [x] **T4** (S2, S4, S7) — Implement Node/TypeScript backend (`server/`) with WebSocket MIDI bridge for iPad Safari and `/api/teacher/*` LLM proxy (Gemini/Claude/OpenAI/Ollama + fallback) with unit tests | Route: writer | Commit: 301e425 (Risk: none)
- [x] **T5** (S1, S2, S3, S4, S5) — Build iPad-first interactive UI (OSMD sheet music viewer, virtual keyboard, practice controls, AI teacher panel, diagnostic flow, curriculum & importer) wired end-to-end | Route: writer | Commit: e1bf00b (Risk: none)
- [x] **T6** (S6, S7) — Write `README.md` and `docs/ARQUITECTURA.md` with iPad setup guide, verify full build/test suite and smoke-test in browser | Route: writer + verify | Commit: pending (Risk: none)

## Log

- **L1 (Original user request):** "quiero hacer un curso de piano vale el qual es para que yo vuelva al piano, yo ya he tocado el piano y tenia un nivel bueno, solo que hace mucho que no lo toco i quiero que me ayudes que haga un curos deonde haya un porfesot que me ayude al maximo si necesitas buscar ya repositorios en git existentes o lo que sea hazlo pero hazmelo perfecto"
- **L2 (User clarification):** "bueno tenog un teclado con pedal si, el tipo de porfesor el que tu veas, bueno llegue a tocar piratas del ccaribe i cosas asi pero me da igual, queiro volver a tocar bien asbes, el 4 lo que tu me recoemiendes que sea mas facil para tenerlo en ipad por ejemplo"
- **L3 (User approval & ambition):** "si, queiro que el porfesor llege a ayudamre allegar al nivel que estaba ntes o mas sabes"
