# NeraV2 AI Studio — DESIGN.md

The public site is a screening room. NeraV2's own AI films play first; the course offer is the caption under them. Source of truth for brand: `NeraV2_Brand_DNA.md`.

## Color (dark in every theme)
| Token | Hex | Job |
|---|---|---|
| `--void` | #0A0B0D | Ground of every page |
| `--void-2` / `--void-3` | #111316 / #181B1F | Panels, rows, skeletons |
| `--line` | #24282D | Hairlines, borders |
| `--mint` (Signal Mint) | #00E5A0 | The signal only: N badge, primary button, live price, reel progress, icons |
| `--violet` | #7B61FF | Second light: seam gradient, avatar, offer glow |
| `--offwhite` | #F2F4F3 | Headlines and body on Void |
| `--grey` | #C8CDCB | Secondary text |
| `--muted-ink` | #8C918F | Struck-through old price |

Mint text never sits on white; primary buttons are Mint ground with Void text.

## Type
Self-hosted Inter + Inter Display (`app/fonts`, latin + cyrillic + ₮). Headlines: Inter Display Black, tracking −0.03…−0.04em, line-height ~1. Body: Inter 400–600, 17px on marketing pages. Prices and timers use tabular numerals (`.tabular`).

## Components
- **Logo**: `components/logo.tsx` — `Logo` (badge, 24% radius, N at 72%) and `Wordmark` (badge + NeraV2 + AI STUDIO).
- **Buttons**: `.ne-btn-primary` (Mint, 14px radius), `.ne-btn-ghost` (hairline).
- **Film frame**: `.film-frame` — the only imagery on the site is NeraV2's own films (`public/films`, list in `lib/films.ts`).
- **Reel**: `components/nera/film-reel.tsx` — stories-style chapters, pause button, reduced-motion safe.
- **Film wall**: `components/nera/film-wall.tsx` — plays in view, opens a viewer dialog.
- **Price / Countdown**: `components/nera/price.tsx`, `countdown.tsx`.
- **Seam**: `.ne-seam` — the 2px Mint → Violet line from the ad layout, between sections.

## Content rules
All offer facts live in `lib/site.ts` (price, 12/31 deadline, 6 months, visible courses, lessons). Never show ratings, student counts, certificates or lessons that do not exist yet.
