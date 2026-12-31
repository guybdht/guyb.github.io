# CLAUDE.md · Guy Berger portfolio

Live: https://guybdht.github.io/guyb.github.io/ · GitHub Pages, deploys from `main`. Static site, no build step.

## Who and for whom
Guy Berger, B.Sc. student in Electrical Engineering & Applied Physics at HUJI, looking for a student role in **hardware, FPGA or verification**. The audience is **recruiters**: show the most impressive, engaging work so someone who doesn't know the material gets it in seconds. Lite over depth, looks over completeness.

## Repo map
- `index.html` is the whole site (HTML, CSS, JS in one file).
- `demos/` holds the toys and study guides. The 4 Playground toys (`semiconductor-lite`, `aliasing-lite`, `circuit-lite`, `film-lite`) load in iframes with `?lang=en|he` and post their height back to the page.
- `media/` holds videos and posters. Videos are **4:5, never crop them**.
- `film/` plays one film made by the explainer-film generator, full screen: `index.html` is the page, `player.html` the generator's player (a copy, with a few texts changed for this site), `battery.json` the film, `narration.js` + `voice/said/` its English narration (the recording is matched by the film's exact sentences, so changing a sentence silences its part). Opened from the Playground's film tab, whose preview is `media/film_battery.mp4`. The generator itself can't run here: it needs an AI account.
- `cv/` holds the CV PDF.
- `journey/` is the full-screen Three.js scroll portfolio, opened by the "Take the journey" video preview in the hero (`media/journey.mp4`, recorded from the journey itself; re-record it if the journey changes). It reuses `media/`, `demos/` and `cv/`, and shares the saved language (`pf-lang`) with the main page.

## Bilingual (EN / עב)
- Opens in English; the EN/עב toggle switches `lang` and `dir=rtl`.
- Static text: give the element a `data-t="key"`, write the English in the HTML, add the Hebrew to the `T.he` dictionary. Data-driven text (cards, etc.) carries its own `en`/`he` fields.
- **Every new text needs a Hebrew translation.** Check RTL layout (arrows, padding, math stays LTR).

## Section order
hero → Playground (4 live toys: semiconductor exam solution, aliasing, CMOS inverter, explainer film) → Hardware & verification → Education & experience (military service last) → How I learn, and share it → contact.

## Design
- Current theme: dark, bg `#0c0912`, panel `#16111f`, lines `#2a2236`, text `#f4f0f7`, muted `#a69cb3`, gradient `#ff5fa2 → #ff8a3d → #ffd166`, font Heebo. The toys in `demos/` share these colors.
- The theme is not fixed: Guy wants new design ideas. Propose them with screenshots before changing the look.
- Must work well on a phone.

## How to work
1. Make the change on a branch.
2. Check desktop + phone, in English and Hebrew.
3. Send Guy screenshots.
4. Push to `main` (upload to the site) **only after Guy approves**.
5. Add a line to "Recent changes" below.

The footer's "Last updated" comes from the server's `Last-Modified` header automatically; don't edit it by hand.

## Recent changes
Newest first, one line each: `YYYY-MM-DD · what changed`.
- 2026-12-31 · Playground: 4th tab, the AI explainer-film generator, with a real film that plays full screen from `film/`, with narration. The CV PDF now lists it too (hardware version).
- 2026-12-28 · Journey: NV-center project hidden for now (`off:1` in `PROJ`; delete the flag to bring it back, then re-record the preview).
- 2026-12-28 · "Take the journey" video preview in the hero opens the 3D scroll portfolio, now hosted in `journey/`.
- 2026-12-15 · Added this CLAUDE.md. Started a Three.js scroll-site prototype (separate artifact, not live).
- Earlier · Footer "Last updated" (Israel time); removed "Built with Claude"; LinkedIn videos keep full 4:5 frame; one video with sound at a time; swipeable mobile cards; Playground with 3 live toys; section reorder; CV download, hardware & experience sections; Open Graph preview.
