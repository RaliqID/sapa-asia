# DESIGN.md: Sapa Asia

## Design Read

Reading this as: interactive 3D geographic and cultural learning landing page for students, general learners, and competition judges (IDN International Festival 2026), in a Light Botanical Cartographic Editorial style (hijau-putih + satu aksen amber hangat), dial ENERGY 2 / RHYTHM 3 / MOTION 3.

Dial: ENERGY 2 / RHYTHM 3 / MOTION 3

## Brand Identity & Core Motif

- **Product soul:** Sapa Asia bridges a sunlit 3D physical atlas of 48 Asian countries with Nara's warm wooden expedition desk for language, culture, and travel notes.
- **Identity motif (cartographic framing):** Fine meridian/contour arcs in the sky canvas, numbered editorial chapter progression (`01 / 04` to `04 / 04`), live geographic coordinates interpolated along the camera path, and a 17px cartographic graticule behind country silhouettes (R-07).
- **Two-act visual rhythm (RHYTHM 3, R-05):**
  1. **Act 1 (Sky, Himalaya, Atlas):** Crisp daylight botanical green-white (`#f5f9f6` -> `#dceae3` -> `#c6ddd4`) so the 3D relief, white clouds, and editorial typography feel airy, clear, and legible.
  2. **Act 2 (Meja Ekspedisi Nara):** Deep forest green (`#172e27`) framing warm cream paper (`#faf4e4`) to evoke an explorer's wooden desk and paper journal, creating clear compositional contrast between the two halves of the page.

## Color System (Verified WCAG AA via contrast-check.py)

Active palette is restricted to **3 core colors + 1 deliberate accent** (R-29):

| Role | Token | Hex | Purpose & Verified Contrast |
| --- | --- | --- | --- |
| Core 1: Daylight Surface | `--sky-top`, `--sky-mid`, `--sky-horizon`, `--header-bg` | `#f5f9f6`, `#dceae3`, `#c6ddd4`, `#f1f6ef` | Sunlit botanical green-white base with deeper sage horizon so white 3D clouds remain visible. |
| Core 2: Deep Forest Ink | `--ink`, `--ink-muted`, `--forest-desk`, `--forest-card` | `#122922`, `#2d4c42`, `#172e27`, `#213c32` | High-contrast primary ink on light (**14.47:1** on `#f5f9f6`, **11.38:1** on `#cfe2da`) and cohesive desk background for Act 2. |
| Core 3: Editorial Paper | `--paper`, `--paper-soft` | `#faf4e4`, `#f0e4c9` | Warm journal paper for dialogs, country preview cards, and expedition reading sheets (`#142a23` text at **13.81:1**). |
| Deliberate Accent: Burnished Amber | `--amber-ink`, `--amber-ui`, `--amber`, `--amber-glow` | `#824b0e`, `#9e6215`, `#ebad57`, `#ffd17b` | Used sparingly at key moments only: chapter numerals on light (**6.67:1**), active progress track (**4.69:1**), 3D country highlight outline, and expedition active markers (**7.31:1** on `#172e27`). |
| Control Borders (Non-Text >= 3:1) | `--border-header`, `--border-sky`, `--border-paper` | `#527063`, `#476558`, `#8a7856` | Meets WCAG 1.4.11 non-text contrast (**4.97:1** on `#f1f6ef`, **5.17:1** on `#dceae3`, **4.75:1** on `#cfe2da`). |

## Typography (R-06, R-31)

- **Display (`Instrument Serif`):** Editorial serif chosen for atlas chapter titles and country names to convey the character of a printed travel journal and modern cartography. Italic emphasis (`<em>`) highlights one focal noun in the hero headline.
- **UI & Body (`DM Sans`):** Geometric humanist sans-serif chosen for crisp legibility at small UI sizes (navigation, HUD telemetry, search results, and country profiles).
- **Chapter Metadata:** Numbered chapter labels (`01 · Panorama`, `02 · Bentang alam`, `03 · Atlas negara`) use clean sentence case with modest `.04em` tracking and a burnished amber numeral instead of generic wide-tracked uppercase labels.

## Radius, Elevation, Glass & Motion Discipline

- **Border Radius Scale (R-11):**
  - `--radius-sm: 8px` for primary/secondary buttons, inputs, and list items.
  - `--radius-md: 14px` for expedition cards, relief caption card, and reading paper.
  - `--radius-lg: 20px` for modal dialogs and the 3D expedition desk frame.
  - `999px` pill shape is reserved strictly for floating 3D atlas markers/tooltips and desk hotspots.
- **Elevation Shadows (R-12):** Applied strictly to 4 truly floating surfaces (modal dialogs, atlas hover tooltip, relief caption card over 3D terrain, and the 3D expedition desk stage). Header, buttons, and flat cards rely on crisp borders instead of soft shadows.
- **Glassmorphism (R-10):** Limited to **1 element** (`.site-header` with `backdrop-filter: blur(12px)`).
- **Motion (MOTION 3, R-19, R-39):** Scroll-driven 3D camera choreography (Panorama -> Himalaya -> Atlas) with subtle pointer parallax in panorama and synchronized HUD progress/coordinate readouts. All transitions, animations, and parallax disable cleanly under `prefers-reduced-motion: reduce`.
