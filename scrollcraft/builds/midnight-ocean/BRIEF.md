# BRIEF: Midnight Ocean (farhanzulkarnainhrp.com)

**Self-authored under explicit creative delegation.** The owner's master prompt
(`docs/PORTFOLIO_REDESIGN_MASTER_PROMPT.md`) fixes the world, the sequence and the rules; the
answers below quote it where it speaks and are labelled *authored* where it does not.

## The eight questions

1. **Vibe:** "Midnight Ocean / Cozy Lo-Fi Modern Office", "premium nocturnal corporate interior".
   References (authored): an architecture magazine shot at blue hour; a lo-fi study stream; an
   empty office after the last meeting.
2. **Journey, in the owner's order:** Hero/Home, About, Projects, Journey, Contact, Footer.
3. **Energy curve:** calm desk → rising tilt → the wide reveal (loudest) → calm reading →
   warm, quiet invitation. "The ending is a calm contact invitation."
4. **Feeling, and the one moment:** "The final wide office reveal is the main visual peak."
5. **Something no other site does:** "the desk is a functional portfolio index."
6. **Range:** premium-minimal, editorial; explicitly no neon, no pirate theme, no glass overload.
7. **One world or scenes:** one world for the hero only; "Only the hero is a pinned cinematic
   sequence. The rest is ordinary native-flow content."
8. **Assets:** none supplied for the hero (rendered in Blender from scripts); real project
   screenshots, portrait and documents come from the existing API.

## Journey (beats)

| # | Beat | What the visitor learns or feels |
|---|---|---|
| 1 | Recognition | a real desk at night, someone's work in progress |
| 2 | Turn | the view lifts off the paperwork to the whole quiet floor |
| 3 | Substance | who builds this, and how (About) |
| 4 | Proof | real projects, end to end (Projects) |
| 5 | Trajectory | where the habits came from (Journey) |
| 6 | Commitment | "the desk is clear, let's talk" (Contact) |

## Feeling curve (written before the score)

- Hero, frames 1–180: **focus** (papers, VS Code, coffee; the copy is readable on the left).
- Hero, frames 180–450: **lift** (the camera rises; the copy steps aside).
- Hero, frames 450–600: **arrival**, the peak (the empty cafeteria and the city; widest frame,
  largest scroll span, no text on it).
- About: **acquaintance** (portrait, plain sentences, a code card typing itself).
- Projects: **confidence** (large browser frames, a lead project, real links).
- Journey: **steadiness** (a rail that fills as you read).
- Contact: **warmth** (a lamp you can switch, an envelope that opens to the form).

**The peak:** "you scroll and you look up from the desk into an empty office at night."
It lives in the hero and has the largest span (420svh desktop).

**Tell-someone sentence:** "It's the site where you look up from a developer's desk into a
night office, and the things on the desk take you to their work."

**Authored silence:** the last 150 frames move slowly on purpose (settling, smootherstep); it is
not dead scroll: the frame keeps changing and the parallax dust keeps drifting.

## Grammar

Hybrid, mandated by the brief: a **filmic one-shot opening** (one pinned scrub, the only one) and
a **chaptered editorial body** (native flow, asymmetric spreads, hard section changes). The other
grammars lost: live surface and continuous world (the owner forbade pinning beyond the hero),
typographic poster and gallery (a developer portfolio needs reading and proof, not a poster or a
catalogue alone), split stage and rhythmic cutlist (no second scene is allowed).

## Score

| Beat | Device | Why |
|---|---|---|
| Recognition → Turn | `scrub` (Canvas frames) + `parallax` planes | the camera under the reader's own scroll; depth from three planes |
| Substance | `reveal` (mask lines) + typing code card | a change of register from film to page |
| Proof | `flow` + editorial spreads + filter transition | reading, not watching |
| Trajectory | scroll-linked rail (`in`) | progress you cause yourself |
| Commitment | pointer/press (lamp, envelope) | the page stops moving and starts responding |

Devices used: scrub, parallax, reveal, flow, in, press. Five-plus families; scrub once.

## Signature move

The desk is the index: Blender-tracked HTML hotspots ride the rendered laptop, report, notebook,
envelope, coffee and lamp frame by frame; the laptop opens Full Stack work, the report opens
Data Entry work, the notebook goes to About, the envelope to Contact.

## Feel check (after building, scrolling cold)

focus · lift · arrival · acquaintance · confidence · steadiness · warmth. Matches the curve. The
first build had the copy overlapping the report hotspot during "focus"; fixed by hiding hotspots
that collide with readable copy until the copy fades.

## Verified / not verified

Verified: Playwright in Chromium, Firefox and WebKit (headless), desktop and phone viewports,
reduced motion, no-JS, missing media, slow network. **Not verified: real phones (iOS Safari
decoder, Low Power Mode, touch inertia).**
