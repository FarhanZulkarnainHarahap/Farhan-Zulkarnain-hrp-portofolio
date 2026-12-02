# Web fonts (Midnight Ocean)

| File | Family | Axes | Size |
|---|---|---|---|
| `space-grotesk-latin-wght.woff2` | Space Grotesk (headings) | wght 300–700 | 22.3 KB |
| `manrope-latin-wght.woff2` | Manrope (body) | wght 200–800 | 24.8 KB |

Latin subsets of the variable fonts as published by Fontsource (`<family>:vf`, `latin-wght-normal`).
Both are preloaded by `next/font/local` in `src/app/layout.tsx` with metric-adjusted Arial fallbacks,
so the swap does not shift layout. Characters outside the Latin subset (for example non-Latin project
titles from the API) fall back to the system stacks in `--stack-*`.

Code and labels use the system monospace stack (`--stack-mono`); no monospace web font is loaded.

Licence: SIL Open Font License 1.1 (`OFL-SpaceGrotesk.txt`, `OFL-Manrope.txt`).
