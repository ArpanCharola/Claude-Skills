---
name: slide-scroll-animation
description: Add the "section slides over the previous section" scroll effect (a pinned hero that stays put while the next section rises over it and dims). Use when the user wants section-to-section stacking, cover or curtain scroll, pinned hero scenes, or an effect like fitosauna.com on a Next.js/React site that uses GSAP ScrollTrigger and Lenis.
---

# Slide scroll animation (cover scenes)

The big section at the top of a page stays pinned while the next section scrolls up and covers it. The covered section dims slightly as it goes under. Built from GSAP ScrollTrigger pins riding on Lenis' smoothed scroll.

Origin: studied on fitosauna.com, built and approved on the Tattoo House Morbi site (Next.js App Router, Lenis, GSAP). Type-check and lint passed. The user watched it and loved it.

## When to use it, and when not to

Use it only on **big, screen-filling sections**: the home hero and each page's first intro section.

Do NOT apply it to: CTA sections, the footer, lists, tables, FAQs, review cards, card grids, forms, or any small section. The user asked for exactly this limit. Stacking everything makes pages feel slow and hides content. If the user wants another big section included, opt it in by hand (see Controls).

## Prerequisites

- Smooth scroll already running: **Lenis** with `lenis.on("scroll", ScrollTrigger.update)` and `gsap.ticker.add(t => lenis.raf(t * 1000))`, `gsap.ticker.lagSmoothing(0)`.
- `gsap` (ScrollTrigger is included) and `@gsap/react` (`useGSAP`).
- Every page wraps content in a shared shell that renders `<main>` containing the page's `<section>` elements as **direct children**.
- Every section has an **opaque background**. Transparent sections would show the pinned one through them.

If Lenis is missing, set it up first. Do not use ScrollSmoother here: it moves the page with a CSS transform, which breaks sticky and fixed elements and makes Next.js page changes harder.

## How it works (so you can debug it)

1. The target section is pinned with `pin: true` and **`pinSpacing: false`**. Page length and anchor positions do not change.
2. The next sections are all `position: relative`, so they paint above the pinned (fixed) one.
3. Pin start adapts to height: a section that fits the screen pins by its **top** (`"top top"`); a taller one pins by its **bottom** (`"bottom bottom"`), so everything in it has already scrolled past.
4. Pin length is `min(sectionHeight, viewportHeight)`, exactly what the next section needs to cover it.
5. A `<span class="scene-shade">` inside the section fades 0 to 0.55 over the same range (scrubbed), giving depth.
6. After the pin ends, the covered section overshoots its own box. `overflow: clip` on `<main>` hides that overshoot so it never shows over the footer. Use `clip`, not `hidden`: `hidden` creates a scroll container and breaks `position: sticky` columns inside.

## Files to create or edit

### 1. `src/lib/gsap.ts` (add one line after registering plugins)

```ts
ScrollTrigger.config({ ignoreMobileResize: true }); // phone address bar must not rebuild pins
```

### 2. `src/lib/scenes.ts`

```ts
import { gsap, ScrollTrigger } from "@/lib/gsap";

/** Sections taller than this many screens just scroll normally (a huge fixed layer is a phone hazard). */
const MAX_SCREENS = 2.5;
/** A first section shorter than this share of the screen is not "big", so it scrolls normally. */
const MIN_SCREENS = 0.7;
/** How dark a section gets by the time it is fully covered. */
const SHADE_MAX = 0.55;

/** The pin trick relies on `overflow: clip` on <main>. */
export function scenesSupported(): boolean {
  return typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("overflow", "clip");
}

/** Sections that should be pinned and covered, in page order. */
export function coverTargets(main: HTMLElement): HTMLElement[] {
  const vh = window.innerHeight;
  const sections = Array.from(main.children).filter(
    (el): el is HTMLElement => el instanceof HTMLElement && el.tagName === "SECTION",
  );
  const first = sections[0];
  const out: HTMLElement[] = [];
  for (const el of sections) {
    if (el.dataset.scene === "off") continue;
    if (!el.nextElementSibling) continue; // nothing follows it, so nothing can cover it
    const h = el.offsetHeight;
    if (h > vh * MAX_SCREENS) continue;
    const optedIn = el.dataset.scene === "cover";
    const isBigHero = el === first && h >= vh * MIN_SCREENS;
    if (optedIn || isBigHero) out.push(el);
  }
  return out;
}

/** Which sections are eligible right now. If this changes, rebuild. */
export function coverSignature(main: HTMLElement): string {
  const all = Array.from(main.children);
  return coverTargets(main).map((el) => all.indexOf(el)).join(",");
}

/** Pins every eligible section. Returns a function that undoes all of it. */
export function buildCoverScenes(main: HTMLElement): () => void {
  if (!scenesSupported()) return () => {};
  const made: { st: ScrollTrigger; tl: gsap.core.Timeline; shade: HTMLElement }[] = [];

  const undo = () => {
    for (const { st, tl, shade } of made) {
      st.kill(true); // true = put the pinned element back exactly as it was
      tl.kill();
      shade.remove();
    }
    made.length = 0;
  };

  try {
    for (const el of coverTargets(main)) {
      const shade = document.createElement("span");
      shade.className = "scene-shade";
      shade.setAttribute("aria-hidden", "true");
      el.appendChild(shade);

      const tl = gsap.timeline({ paused: true }).fromTo(shade, { opacity: 0 }, { opacity: SHADE_MAX, ease: "none" });

      const st = ScrollTrigger.create({
        trigger: el,
        animation: tl,
        start: () => (el.offsetHeight > window.innerHeight + 1 ? "bottom bottom" : "top top"),
        end: () => `+=${Math.round(Math.min(el.offsetHeight, window.innerHeight))}`,
        pin: true,
        pinSpacing: false,
        scrub: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      });
      made.push({ st, tl, shade });
    }
  } catch (err) {
    console.warn("[scenes] could not build, falling back to normal scrolling", err);
    undo(); // no scenes is far better than a broken page
  }
  return undo;
}
```

### 3. `src/components/SceneController.tsx`

```tsx
"use client";

import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { buildCoverScenes, coverSignature } from "@/lib/scenes";

/** Builds the pinned scenes and keeps them correct while the layout settles. Renders nothing. */
export default function SceneController() {
  useGSAP(() => {
    const main = document.querySelector<HTMLElement>("main");
    if (!main) return;

    const mm = gsap.matchMedia();
    // Reduced-motion users and very short screens keep plain native scrolling.
    mm.add("(prefers-reduced-motion: no-preference) and (min-height: 480px)", () => {
      let signature = coverSignature(main);
      let teardown = buildCoverScenes(main);

      // Only rebuild when the set of eligible sections changed; always refresh positions.
      const settle = () => {
        const next = coverSignature(main);
        if (next !== signature) {
          teardown();
          teardown = buildCoverScenes(main);
          signature = next;
        }
        ScrollTrigger.refresh();
      };

      let debounce = 0;
      const schedule = () => {
        window.clearTimeout(debounce);
        debounce = window.setTimeout(settle, 150);
      };

      // The page keeps growing for a moment after mount (web fonts, lazy media).
      const timers = [window.setTimeout(settle, 350), window.setTimeout(settle, 1500)];
      document.fonts?.ready.then(schedule);
      window.addEventListener("load", schedule);
      const ro = new ResizeObserver(schedule); // content that changes height later (filters, accordions)
      ro.observe(main);

      return () => {
        window.clearTimeout(debounce);
        timers.forEach((t) => window.clearTimeout(t));
        window.removeEventListener("load", schedule);
        ro.disconnect();
        teardown();
      };
    });
  }, []);

  return null;
}
```

### 4. Mount it once in the shared shell, after `<main>`

```tsx
<SmoothScroll>
  <Navbar />
  <main>{children}</main>
  <Footer />
  <SceneController />
</SmoothScroll>
```

### 5. CSS (global stylesheet)

```css
/* Positioned, so a later section always paints above an earlier one that is pinned. */
main > * { position: relative; }

/* A covered section's pin overshoots its box; clip it to <main>. `clip` makes no scroll container, so sticky inside keeps working. */
@supports (overflow: clip) {
  main { overflow: clip; }
}

/* The dim laid over a section while the next one covers it. */
.scene-shade {
  position: absolute;
  inset: 0;
  z-index: 40;
  background: var(--ink, #0a0a0a); /* use the site's darkest colour */
  opacity: 0;
  pointer-events: none;
  will-change: opacity;
}
```

## Controls

- Default: the **first `<section>` in `<main>`** gets the effect, if it fills at least 70% of the screen.
- `data-scene="cover"` on a section: include it (only for another big, screen-filling section).
- `data-scene="off"` on a section: exclude it.
- To switch everything off: remove `<SceneController />` from the shell.
- Tuning: `SHADE_MAX` (dim strength), `MIN_SCREENS`, `MAX_SCREENS` at the top of `scenes.ts`.

## Gotchas

- **Never add the effect to the last section in `<main>`.** Nothing can cover it, and `coverTargets` already skips it. The footer sits outside `<main>`, so do not try to cover a section with the footer this way.
- **Transparent section backgrounds** let the pinned section show through. Give every section an opaque background.
- **Do not animate `transform` on a pinned section** from other code, and avoid `position: sticky` or `overflow: hidden` on `<main>`.
- **Direct children only.** If a layout wrapper sits between `<main>` and the sections, the effect finds nothing. Point `coverTargets` at the right parent.
- **Anchor links** use Lenis `scrollTo(element)`. Pins use `pinSpacing: false`, so positions stay correct, except when targeting a section that is itself pinned at that exact moment.
- **Videos** inside a covered section keep playing under the cover until it scrolls away (IntersectionObserver does not see overlap). Harmless, but pause them if CPU matters.
- **Do not combine with ScrollSmoother or ScrollTrigger `normalizeScroll`.** Lenis already smooths wheel scrolling, and touch uses native scrolling.
- Shade span is appended to a React-managed element. This is fine for static sections; if a section re-renders its own children list heavily, test it.

## Verify

1. `npx tsc --noEmit` and `npx eslint` on the new files.
2. Scroll the hero at laptop, tablet and phone widths: the next section should rise over it with no jump at pin start or end.
3. Scroll to the very bottom: the covered section must not show over the footer.
4. Enable "reduce motion" in the OS: pages should scroll normally with no pinning.
5. Resize and rotate the phone; load a page with a `#hash`.

I verified type-check and lint only. Browser behaviour was confirmed by the user, not by an automated scroll test.
