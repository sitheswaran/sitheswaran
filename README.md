# SITHESWARAN — CINEMATIC UNIVERSE

*Beyond the Interface.* An immersive 3D portfolio for Sitheswaran P. (UI/UX Designer). It uses one persistent WebGL canvas, a single GSAP scroll timeline, and six connected scenes.

```
npm install
npm run dev        # http://localhost:5173
npm run build      # static output in dist/
```

Test URLs: `/?nowebgl` forces the no-WebGL fallback, and `/#work/fuelbook` deep-links straight to a case study.

## Architecture — the boat journey

Scrolling sails one boat across a night ocean to six destinations. Content never scrolls with the page: it is revealed in fixed glass panels while the boat is moored.

- **Single source of truth** — `src/journey/config.ts` defines the destinations, steps and scroll lengths. `resolveJourney(u)` turns one number (the journey position `u`) into the boat's route position, the destination, the step and whether content is visible.
- **Master timeline** — `src/journey/JourneyController.ts`: one GSAP timeline, scrubbed by ScrollTrigger over an empty scroll track, tweens `u`. It has labels per destination, snaps to content steps, and `scrollToDestination` / `scrollToStep` sail the boat there. Because everything derives from `u`, scrolling up replays the voyage backwards and the boat can never jump.
- **Store** — `src/core/store.ts`: a mutable journey state read every frame, plus pub/sub for discrete phase and hover changes.
- **One persistent canvas** — `src/three/JourneyCanvas.tsx`:
  - OceanEnvironment: aurora sky, stars, distant mountains, `AnimatedWater`, sea particles.
  - `MainBoat`, `BoatController` and `FollowCamera`.
  - Islands: `AboutIsland`, `SkillsIsland`, `ProjectIsland`, `ExperienceLighthouse`, `ContactDestination`.
- **Waves** — `src/three/ocean/waves.ts`: the same wave sum is generated into GLSL and evaluated on the CPU, so the boat floats on the surface that is drawn. The water shader also renders the Kelvin wake, hull foam, LED spill and the lighthouse glitter.
- **Layout and shots** — `src/journey/layout.ts`: island positions and the camera shots per destination step, with automatic mobile framing.
- **UI** — `src/ui/journey/`: `DestinationManager` (panels), `panels.tsx` (content), `JourneyProgress` (route, live boat marker, port buttons) and `ToolTooltip`.
- **Quality tiers** — `src/core/device.ts` (desktop, tablet, mobile). Reduced motion gives instant scrub, calmer waves and no particles or shooting stars. `?nowebgl` forces the fallback, which keeps the full journey UI.
- TypeScript for all journey and 3D modules (`npm run typecheck`); a few older UI helpers remain JSX.

## Framer integration

The Framer project-creation CLI (`npx @framer/agent`) was blocked in the build session, so this was not pushed into Framer. The code is laid out to port over:

1. **Recommended: host and embed.** Run `npm run build` and deploy `dist/` (Vercel, Netlify, Cloudflare Pages). In a **new** Framer project, add a full-page Embed (URL) or point a custom domain at it. You get zero porting risk, and the Framer project holds SEO pages and the CMS.
2. **Native code component.** Framer code components can import npm packages by bare name (`three`, `@react-three/fiber`, `gsap`, `framer-motion`). Verify the versions resolve in your Framer workspace before relying on this. Copy `src/core`, `src/journey`, `src/three`, `src/data`, and `src/ui` into Framer code files and export `JourneyExperience` as the component (set `@framerSupportedLayoutWidth any`, `@framerSupportedLayoutHeight any`). Inline the CSS from `global.css` and `journey.css` into the component, because Framer code files can't import `.css`. Two Framer-specific checks: (a) on Framer pages, ScrollTrigger must use the page's real scroller (the document), and (b) the canvas stays `position: fixed`, so place the component at page root, not inside a scroll section.

## Content notes (verified against the source portfolio, 2026-12-05)

- Only **FuelBook** has a published case study. The other five project cards on the source link to an unfinished CMS route (`/projects/:KqbREMdbP`). Their detail views therefore show the real screenshot and title plus a "not yet published" note. Nothing is invented.
- No Behance **profile** URL exists on the source; the Behance link is the FuelBook gallery.
- The source lists the internship as "Fabevy Tech" (training: "Fabevy Technologies"), not "Fabevy Software Services".
- Tool logos come from the source portfolio. Framer, Figma Make, Google Stitch, Cursor, v0, Lovable, and Bolt have no logo there, so they show as typographic chips (no fake logos).
- Resume: the source's Google Drive link (view / download).
