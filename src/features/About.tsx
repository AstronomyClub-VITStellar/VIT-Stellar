"use client"

// VIT Stellar — About Us, Wall of Fame and Testimonials, built on the Shutter Roll template.
// The page opens on a table of instant prints,
// the scroll dives into one print until it fills the screen, folds it into a phone, flips
// through four film looks, then the phone itself comes closer, turns on its side and becomes the testimonials.
// One file: fonts are embedded subsets, pictures come from the deployed catalogue.
import React, { useEffect, useRef, useState } from "react"

import { About as C } from "@/content/about"

const BASE = C.images.base
// catalogue keys resolve to BASE; event photos and any path or address are used as given
const img = (k: string = "") => (!k ? "" : k.includes("/") || k.includes(".") ? k : BASE + k + ".webp")

// ---- pictures and testimonials, all from the content file
const T: any[] = C.testimonials.items || []
const HERO: string = C.images.hero || "friends"
// event photos: the hero first, then the other event photos
const EVENTS: string[] = Array.from(new Set([HERO, ...(C.images.events || [])].filter(Boolean)))
const ev = (n: number) =>
  EVENTS.length ? EVENTS[((n % EVENTS.length) + EVENTS.length) % EVENTS.length] : HERO
const FALLBACK_THUMB = ev(4)
const THINK_VIDEO = encodeURI(C.images.video)

// small texts used around the page, all from the content file
const LABELS = {
  brand: C.camera.brand,
  brandChip: C.camera.brandChip,
  shotChips: C.camera.shotChips,
  headline: C.opening.headline,
  headlineAria: C.opening.headlineAria,
  testimonialsTitle: C.testimonials.title,
  testimonialsAria: C.testimonials.aria,
  previousAria: C.testimonials.previousAria,
  nextAria: C.testimonials.nextAria,
}

// how far the video grows out of the phone screen at the peak of the zoom (1 = the size of the phone screen)
const ZOOM_W = 1.35,
  ZOOM_H = 1.08

export type ShutterRollTemplateProps = {
  /** Height of one pinned screen. Must be a definite length: no percentages. */
  height?: string
  /** Height in px of the fixed site header (pill + announcement capsule). Headings on upright screens start below it. */
  headerOffset?: number
  /** No longer used (the loading screen was removed); kept so existing callers still type-check. */
  preloader?: boolean
  className?: string
}

// Prints on the table: centre x/y in % of the stage, width in units of --u (1% of the larger side), tilt.
// m = where the print goes on an upright screen (phones): widths are then in units of 1/38 of the screen width. Prints without m are left out there.
// d is depth for the pointer parallax.
const PRINTS = [
  { k: "snap-1", x: 12.5, y: 22, w: 9.7, r: 16, d: 0.6, m: { x: 17, y: 16, w: 10.5, r: -9 } },
  { k: "snap-2", x: 25.8, y: 9.2, w: 6.2, r: -3, d: 0.3, m: { x: 50, y: 14, w: 8.5, r: 5 } },
  { k: "snap-3", x: 37.9, y: 17, w: 7.6, r: 16, d: 0.5, m: { x: 84, y: 17, w: 10, r: 9 } },
  { k: "snap-4", x: 52.6, y: 12.2, w: 6.9, r: -9, d: 0.4, m: { x: 11, y: 33, w: 9, r: -7 } },
  { k: "snap-5", x: 30.1, y: 35.3, w: 7.6, r: -12, d: 0.7, m: { x: 89, y: 32, w: 9, r: 7 } },
  { k: "snap-6", x: 11.6, y: 45.2, w: 9.7, r: 7, d: 0.8, m: { x: 20, y: 51, w: 10.5, r: -8 } },
  { k: "snap-7", x: 62, y: 42.8, w: 8.1, r: -12, d: 0.7, m: { x: 52, y: 53, w: 8.5, r: 4 } },
  { k: "snap-8", x: 81.4, y: 20.4, w: 8.1, r: 11, d: 0.5, m: { x: 83, y: 51, w: 10, r: 9 } },
  { k: "snap-9", x: 92.4, y: 39.4, w: 7.1, r: 6, d: 0.6, m: { x: 24, y: 65, w: 9, r: 6 } },
  { k: "snap-2", x: 81.1, y: 51.6, w: 9.7, r: -15, d: 0.9, m: { x: 74, y: 65, w: 9.5, r: -6 } },
  { k: "party-5", x: 45, y: 51, w: 6.6, r: 9, d: 0.45 },
  { k: "snap-10", x: 66.5, y: 19, w: 8.6, r: -7, d: 0.55 },
]
// the print the scroll dives into
const TARGET = { x: 46.6, y: 36, w: 6.9, r: -2 }
// the same for a screen held upright (phones): a bigger print, centred, with the others around it
const TARGET_M = { x: 50, y: 36, w: 15, r: -2 }
// no props on the table: only the photo prints
const PROPS: { k: string; x: number; y: number; w: number; r: number; d: number }[] = []

// The film looks the phone flips through: the words come from the content file, the colours are set here.
type Stock = {
  a: string
  b: string
  title: string
  subtitle: string
  pic: string
  alt: string
  paragraphs: string[]
  bg: string
  ink: string
  nav: string
  look: string
  video?: string
  bare?: boolean
}

const FILM_STYLES = [
  { ink: "#ece8dc", look: "sepia(.18) saturate(1.25) contrast(1.05) brightness(1.03)" },
  { ink: "#f3f1ec", look: "saturate(.85) hue-rotate(-12deg) contrast(1.15) brightness(1.04)" },
  { ink: "#ece8dc", look: "saturate(.7) contrast(.86) brightness(1.12) sepia(.12)" },
]
// the picture each film shows when the content file leaves it empty
const FILM_PICS = [HERO, ev(1), ev(2)]
const CLIP_FILM = 2 // the last film is the video

const STOCKS: Stock[] = C.films.map((f: (typeof C.films)[number], i: number) => ({
  a: f.caption[0].toUpperCase(),
  b: f.caption[1].toUpperCase(),
  title: f.title,
  subtitle: f.subtitle,
  pic: f.photo || FILM_PICS[i] || HERO,
  alt: f.alt,
  paragraphs: f.paragraphs,
  bg: "transparent",
  ink: FILM_STYLES[i].ink,
  nav: "dark",
  look: FILM_STYLES[i].look,
  ...(i === CLIP_FILM ? { bare: true, video: THINK_VIDEO } : {}),
}))

// Scroll script of the pinned reel, in screens (multiples of the height prop).
// #region timeline
export const REEL = {
  screens: 12.9,
  // first dive: the table of prints, into the About photo, folded into the phone
  p1: { from: 0.15, to: 2.2, photoTo: 2.6, foldTo: 3.6 },
  stockLen: 1,
  stocks: 3,
  // after ABOUT VIT: the words go, the phone records the clip, which zooms out of the screen and goes back in
  wordsOut: 5.6,
  snap: 5.9,
  zoomFrom: 6.1,
  zoomTo: 7.2,
  backFrom: 7.6,
  backTo: 8.6,
  // the phone turns into the testimonial straight after the clip
  turnFrom: 9.1,
  turnTo: 11.0,
}
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
export const smooth = (v: number) => {
  const t = clamp01(v)
  return t * t * (3 - 2 * t)
}
export function reelState(s: number) {
  const { p1 } = REEL
  const dive = smooth((s - p1.from) / (p1.to - p1.from))
  const fold = smooth((s - p1.photoTo) / (p1.foldTo - p1.photoTo))
  // 0 = the photo sits in the phone, 1 = it fills the screen
  const open =
    smooth((s - REEL.zoomFrom) / (REEL.zoomTo - REEL.zoomFrom)) *
    (1 - smooth((s - REEL.backFrom) / (REEL.backTo - REEL.backFrom)))
  // 0..1 = the films, 1.5 = the words are gone, 2 = the video (stays until the phone turns)
  let stock: number
  if (s < p1.foldTo) stock = -1
  else if (s < REEL.wordsOut) stock = Math.floor((s - p1.foldTo) / REEL.stockLen)
  else if (s < REEL.snap) stock = 1.5
  else stock = 2
  // the phone turns into the testimonial after the last film
  const turn = clamp01((s - REEL.turnFrom) / (REEL.turnTo - REEL.turnFrom))
  return { dive, fold, open, stock, turn }
}
// scale of the table when the dive is at e (0..1): geometric, front-loaded, so the print fills the height mid-dive
export function diveScale(e: number, full: number) {
  const g = 1 - Math.pow(1 - e, 1.6)
  return Math.exp(Math.log(full) * g)
}
// #endregion

// a deterministic jagged edge for the torn sheet
function tornPolygon(seed: number) {
  let a = seed
  const rnd = () => {
    a = (a * 9301 + 49297) % 233280
    return a / 233280
  }
  const pts: string[] = []
  let y = 50
  for (let x = 0; x <= 100; x += 0.5) {
    y += (rnd() - 0.5) * 16 + (50 - y) * 0.12
    pts.push(
      x.toFixed(2) + "% " + Math.max(8, Math.min(92, y + (rnd() > 0.93 ? rnd() * 18 : 0))).toFixed(1) + "%",
    )
  }
  return "polygon(0% 100%," + pts.join(",") + ",100% 100%)"
}
const TORN = tornPolygon(7)
const RIM = tornPolygon(7).replace(
  / (\d+(\.\d+)?)%/g,
  (_m, n) => " " + Math.max(0, Number(n) - 9).toFixed(1) + "%",
)

function Print({
  k,
  cls,
  style,
  frame,
  eager,
  look,
}: {
  k: string
  cls?: string
  style?: React.CSSProperties
  frame?: string
  eager?: boolean
  look?: string
}) {
  return (
    <div className={"sr-print " + (cls || "")} style={style}>
      <div className={"sr-print-in " + (frame || "")}>
        <img
          src={img(k)}
          alt=""
          draggable={false}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          style={look ? { filter: look } : undefined}
        />
      </div>
    </div>
  )
}

function CameraScreen({
  stock,
  photoRef,
  vidRef,
}: {
  stock: number
  photoRef?: React.Ref<HTMLDivElement>
  vidRef?: React.Ref<HTMLVideoElement>
}) {
  const si = Math.floor(stock)
  const safeStock = Math.max(0, Math.min(STOCKS.length - 1, si))
  const s = STOCKS[safeStock]
  return (
    <div className="sr-screen">
      <div className="sr-bar">
        <span className="sr-chip">{LABELS.brandChip}</span>
        <span className="sr-icons">
          <i />
          <i />
          <i />
        </span>
      </div>
      <div className="sr-shot" ref={photoRef}>
        <div className="sr-frames">
          {STOCKS.map((f, i) =>
            f.video ? (
              <video
                key={f.pic}
                ref={vidRef}
                src={f.video}
                poster={img(f.pic)}
                muted
                loop
                playsInline
                preload="auto"
                disablePictureInPicture
                aria-label={i === safeStock ? f.alt : undefined}
                className={i === safeStock ? "sr-is" : ""}
                style={{ filter: f.look }}
              />
            ) : (
              <img
                key={f.pic}
                src={img(f.pic)}
                alt={i === safeStock ? f.alt : ""}
                draggable={false}
                className={i === safeStock ? "sr-is" : ""}
                style={{ filter: f.look }}
              />
            ),
          )}
        </div>
        <span
          key={"blink" + stock}
          className={
            Number.isInteger(stock) && stock > 0 && stock < STOCKS.length ? "sr-blink sr-go" : "sr-blink"
          }
        />
        <span className="sr-shot-btn" />
        <div className="sr-shot-chips">
          {LABELS.shotChips.map((chip: string) => (
            <span key={chip}>{chip}</span>
          ))}
        </div>
      </div>
      <div className="sr-meta">
        <span>{s.a + " " + s.b}</span>
        <span>{LABELS.brand}</span>
      </div>
      <div className="sr-controls">
        <span className="sr-thumb">
          <img
            key={si}
            src={img(si > 0 ? STOCKS[Math.min(STOCKS.length - 1, si - 1)].pic : FALLBACK_THUMB)}
            alt=""
            draggable={false}
            style={{ filter: si > 0 ? STOCKS[Math.min(STOCKS.length - 1, si - 1)].look : undefined }}
          />
        </span>
        <span className="sr-shutter" />
        <span className="sr-flip" />
      </div>
    </div>
  )
}

export default function ShutterRollTemplate({
  height = "100svh",
  className = "",
  headerOffset = 132,
}: ShutterRollTemplateProps) {
  const root = useRef(null as HTMLDivElement | null)
  const reel = useRef(null as HTMLDivElement | null)
  const stage = useRef(null as HTMLDivElement | null)
  const far = useRef(null as HTMLDivElement | null)
  const near = useRef(null as HTMLDivElement | null)
  const target = useRef(null as HTMLDivElement | null)
  const words = useRef(null as HTMLDivElement | null)
  const bleed = useRef(null as HTMLDivElement | null)
  const flash = useRef(null as HTMLDivElement | null)
  const phone = useRef(null as HTMLDivElement | null)
  const shot = useRef(null as HTMLDivElement | null)
  const [stock, setStock] = useState(-1)
  const bleed2 = useRef(null as HTMLDivElement | null)
  const pvid = useRef(null as HTMLVideoElement | null) // the video inside the phone
  const bvid = useRef(null as HTMLVideoElement | null) // the same video, zoomed full-bleed
  const [live, setLive] = useState(false)
  const table = useRef(null as HTMLDivElement | null)
  const [activeTesti, setActiveTesti] = useState(0)
  const safeTesti = T.length ? Math.max(0, Math.min(T.length - 1, activeTesti)) : 0
  const curTesti = T[safeTesti] || {}
  const tcard = useRef(null as HTMLDivElement | null)
  const hdrRef = useRef(headerOffset)
  hdrRef.current = headerOffset
  const swipeX = useRef(0)

  // the video plays only while it is the look on the phone; leaving it rewinds it so it starts over next time
  useEffect(() => {
    const v = pvid.current
    if (!v) return
    if (Math.floor(stock) === 2) {
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) v.play().catch(() => {})
    } else {
      v.pause()
      // rewind only once the visitor is well away from the clip; seeking right at its edge causes a hitch
      if (stock < 1 && v.currentTime > 0) v.currentTime = 0
    }
  }, [stock])

  // download and decode the reel's pictures up front, so none is decoded for the first time mid-scroll
  const warm = useRef<HTMLImageElement[]>([])
  useEffect(() => {
    const keys = [
      C.images.target || HERO,
      FALLBACK_THUMB,
      ...PRINTS.map((_p, i) => C.images.prints[i] || ev(i + 1)),
      ...STOCKS.map((f) => f.pic),
    ]
    warm.current = Array.from(new Set(keys)).map((k) => {
      const im = new Image()
      im.src = img(k)
      im.decode().catch(() => {})
      return im
    })
  }, [])

  // shrink the quote just enough that all of it shows inside its box, so it never needs a scrollbar
  useEffect(() => {
    const c = tcard.current
    if (!c) return
    const fit = () => {
      const q = c.querySelector(".sr-tquote") as HTMLElement | null
      if (!q) return
      const cs = getComputedStyle(c)
      const room = c.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
      // upright screens: every quote uses the same fixed size; a long one is cut with "..." instead of shrinking
      const ph = c.closest(".sr-phone") as HTMLElement | null
      if (ph && ph.dataset.mode === "port") {
        q.style.setProperty("--fs", "1")
        const lh = parseFloat(getComputedStyle(q).lineHeight)
        if (lh > 0 && room > 0) q.style.setProperty("--lc", String(Math.max(1, Math.floor(room / lh))))
        return
      }
      q.style.removeProperty("--lc")
      let s = 1
      q.style.setProperty("--fs", "1")
      while (q.offsetHeight > room && s > 0.4) {
        s -= 0.03
        q.style.setProperty("--fs", s.toFixed(2))
      }
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(c)
    return () => ro.disconnect()
  }, [safeTesti])

  // while the testimonial is on screen it moves to the next one after a time that grows with the length of the quote (6 to 18 seconds); any change (also a click or swipe) restarts it
  useEffect(() => {
    if (!live || T.length < 2) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = window.setTimeout(
      () => setActiveTesti((i) => (i + 1) % T.length),
      Math.max(6000, Math.min(18000, 3500 + String((T[safeTesti] || {}).quote || "").length * 40)),
    )
    return () => window.clearTimeout(id)
  }, [live, safeTesti])

  // the two arrows answer by position, not by what the browser says is under the pointer, so anything
  // lying invisibly over part of a button can't take hover or clicks away from it
  useEffect(() => {
    const ph = phone.current
    if (!ph) return
    const arrows = () => Array.from(ph.querySelectorAll(".sr-tnav>button")) as HTMLElement[]
    const under = (x: number, y: number) => {
      if (!ph.classList.contains("sr-live")) return null
      for (const b of arrows()) {
        const r = b.getBoundingClientRect()
        if (Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) <= r.width / 2) return b
      }
      return null
    }
    const move = (e: PointerEvent) => {
      const hit = under(e.clientX, e.clientY)
      for (const b of arrows()) b.classList.toggle("sr-hov", b === hit)
    }
    const click = (e: MouseEvent) => {
      const hit = under(e.clientX, e.clientY)
      if (hit && !hit.contains(e.target as Node)) {
        e.stopPropagation()
        e.preventDefault()
        hit.click()
      }
    }
    window.addEventListener("pointermove", move, { passive: true })
    window.addEventListener("click", click, true)
    return () => {
      window.removeEventListener("pointermove", move)
      window.removeEventListener("click", click, true)
    }
  }, [])

  // the scroll and pointer driven choreography
  useEffect(() => {
    const el = root.current,
      rl = reel.current,
      st = stage.current
    if (!el || !rl || !st) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let raf = 0,
      mx = 0,
      my = 0,
      cmx = 0,
      cmy = 0,
      lastStock = -2,
      lastLive = false,
      bvOn = false,
      cs = NaN,
      last = 0
    const depthEls = Array.from(el.querySelectorAll("[data-depth]")) as HTMLElement[]
    // write a CSS variable only when its value changed (a write that changes nothing still makes the browser re-check the whole subtree)
    const sv = (e: HTMLElement, k: string, v: string) => {
      const c = (e as any).__sv || ((e as any).__sv = {})
      if (c[k] !== v) {
        c[k] = v
        e.style.setProperty(k, v)
      }
    }
    const frame = (now: number) => {
      raf = 0
      // ease by elapsed time, so a late frame or a 120Hz screen moves at the same speed
      const dt = last ? Math.min(50, Math.max(0, now - last)) : 1000 / 60
      last = now
      const ease = (perFrame: number) => 1 - Math.pow(1 - perFrame, dt / (1000 / 60))
      const W = st.clientWidth,
        H = st.clientHeight
      // every layout read of the frame happens here, before any style is written
      const sr0 = shot.current ? shot.current.getBoundingClientRect() : null,
        gr0 = st.getBoundingClientRect()
      const phEl = phone.current
      const phW = phEl ? phEl.offsetWidth : 0,
        phH = phEl ? phEl.offsetHeight : 0,
        phTop = phEl ? phEl.offsetTop : 0
      const u = Math.max(W, H * 1.2) / 100
      sv(el, "--u", u.toFixed(3) + "px")
      // held upright (phones, tablets): the prints are sized by the screen width and the table uses its own layout
      const port = W <= H * 0.8
      const pu = port ? W / 38 : u
      sv(el, "--pu", pu.toFixed(3) + "px")
      const TG = port ? TARGET_M : TARGET
      const r = rl.getBoundingClientRect()
      const want = -r.top / H
      // ease toward the real scroll so wheel steps glide instead of jump; a big jump (anchor, resize) snaps
      cs = !isFinite(cs) || reduce || Math.abs(want - cs) > 3 ? want : cs + (want - cs) * ease(0.16)
      if (Math.abs(want - cs) < 0.0004) cs = want
      const s = cs
      const R = reelState(s)
      const { dive, fold, stock: sk, turn: tn } = R
      if (table.current) table.current.style.opacity = String(clamp01(1 - fold * 4))

      // pointer parallax on the table (eased)
      cmx += (mx - cmx) * ease(0.08)
      cmy += (my - cmy) * ease(0.08)
      if (!reduce)
        for (const d of depthEls) {
          const k = Number(d.dataset.depth) * (1 - dive)
          d.style.translate = (cmx * k * 18).toFixed(2) + "px " + (cmy * k * 12).toFixed(2) + "px"
        }

      // the dive: the table scales about the target print while it swings flat
      const cx = (TG.x / 100) * W,
        cy = (TG.y / 100) * H
      // end scale: the print's photo (88% of its width) a little taller than the screen
      const photoH = TG.w * pu * 0.88
      const S = diveScale(dive, Math.max(1.2, (H * 1.25) / photoH))
      const px = cx + (W / 2 - cx) * dive,
        py = cy + (H / 2 - cy) * dive
      const roll = 13 * Math.sin(Math.PI * Math.min(1, dive * 1.15))
      const tf =
        "translate(" +
        px.toFixed(1) +
        "px," +
        py.toFixed(1) +
        "px) rotate(" +
        roll.toFixed(2) +
        "deg) scale(" +
        S.toFixed(4) +
        ") translate(" +
        (-cx).toFixed(1) +
        "px," +
        (-cy).toFixed(1) +
        "px)"
      if (far.current) {
        far.current.style.transform = tf
        // fade instead of blur: a blur that changes every frame forces a full repaint of the layer
        far.current.style.opacity = (1 - 0.45 * clamp01(dive * 1.6)).toFixed(3)
      }
      // the target print is laid out at its on-screen size (never scaled up), so the photo stays sharp
      const slotEl = near.current && (near.current.firstChild as HTMLElement | null)
      if (slotEl) {
        slotEl.style.left = px.toFixed(1) + "px"
        slotEl.style.top = py.toFixed(1) + "px"
        slotEl.style.width = (TG.w * pu * S).toFixed(1) + "px"
      }
      if (target.current)
        target.current.style.transform =
          "rotate(" +
          roll.toFixed(2) +
          "deg) rotateX(" +
          (24 * Math.pow(1 - dive, 0.6)).toFixed(2) +
          "deg) rotate(" +
          (TG.r * (1 - dive)).toFixed(2) +
          "deg)"
      if (words.current) {
        const w = clamp01(dive * 2.4)
        words.current.style.transform =
          "translate(" +
          (-w * 22).toFixed(2) +
          "vw," +
          (w * 26).toFixed(2) +
          "vh) scale(" +
          (1 + w * 0.6).toFixed(3) +
          ")"
        words.current.style.opacity = String(1 - clamp01(dive * 2.8))
      }
      if (flash.current)
        flash.current.style.opacity = String(Math.max(0, 1 - Math.abs(s - REEL.p1.to) / 0.25) * 0.16)

      // full-bleed photo, then fold it into the phone's screen
      const b = bleed.current,
        sh = shot.current,
        ph = phone.current
      if (b && sh && ph) {
        // the phone's own photo takes over across the last tenth of the fold
        const hand = clamp01((fold - 0.9) / 0.1)
        const show = dive > 0.82 && hand < 1
        b.style.visibility = show ? "visible" : "hidden"
        b.style.opacity = String(clamp01((dive - 0.82) / 0.1) * (1 - hand))
        // A: exactly over the print's photo (same rect, tilt and square crop), so fading in shows no seam
        const slotW = TG.w * pu * S,
          ang = roll + TG.r * (1 - dive)
        const off = slotW * 0.065,
          rad = (ang * Math.PI) / 180
        const ax = px + Math.sin(rad) * off,
          ay = py - Math.cos(rad) * off,
          aw = slotW * 0.88
        // F: the whole stage, reached across the photo beat; Z: the phone's screen
        const g = smooth((s - REEL.p1.to) / (REEL.p1.photoTo - REEL.p1.to))
        const sr = sr0 as DOMRect,
          gr = gr0
        let cx2 = ax + (W / 2 - ax) * g,
          cy2 = ay + (H / 2 - ay) * g
        let w2 = aw + (W - aw) * g,
          h2 = aw + (H - aw) * g
        const zx = sr.left - gr.left + sr.width / 2,
          zy = sr.top - gr.top + sr.height / 2
        cx2 += (zx - cx2) * fold
        cy2 += (zy - cy2) * fold
        // width converges first so the frame turns portrait before it lands in the phone
        w2 += (sr.width - w2) * smooth(fold * 1.3)
        h2 += (sr.height - h2) * fold
        b.style.left = (cx2 - w2 / 2).toFixed(1) + "px"
        b.style.top = (cy2 - h2 / 2).toFixed(1) + "px"
        b.style.width = w2.toFixed(1) + "px"
        b.style.height = h2.toFixed(1) + "px"
        b.style.transform = "rotate(" + (ang * (1 - g) * (1 - fold)).toFixed(2) + "deg)"
        b.style.borderRadius = (fold * 10).toFixed(1) + "px"
        ph.style.opacity = String(smooth((fold - 0.45) / 0.55))
        sv(ph, "--shot", hand.toFixed(3))
        sv(el, "--fold", fold.toFixed(3))
      }
      if (sk !== lastStock) {
        lastStock = sk
        setStock(sk)
      }

      // the second photo zooms out of the phone's screen, fills the stage, then goes back into the phone
      const b2 = bleed2.current
      if (b2 && sh) {
        const o = R.open
        b2.style.visibility = o > 0.002 ? "visible" : "hidden"
        const bv = bvid.current
        if (bv) {
          const playing = o > 0.002 && !reduce
          if (playing && !bvOn) {
            bvOn = true
            const pv = pvid.current
            try {
              // seek only when the two have really drifted apart
              if (pv && Math.abs(bv.currentTime - pv.currentTime) > 0.3) bv.currentTime = pv.currentTime
            } catch (e) {}
            bv.play().catch(() => {})
          } else if (!playing && bvOn) {
            bvOn = false
            bv.pause()
          }
        }
        if (o > 0.002) {
          const sr = sr0 as DOMRect,
            gr = gr0
          // grows about the centre of the phone screen, only part of the way: wider than the phone, still on the stage
          // upright screens: a little wider, so it still reads as a zoom on a narrow phone
          const zw = port ? Math.max(1.35, Math.min(1.9, (W * 0.92) / sr.width)) : ZOOM_W
          const zh = port ? 1 + (zw - 1) * 0.23 : ZOOM_H
          const gw = sr.width * (zw - 1) * o,
            gh = sr.height * (zh - 1) * o
          b2.style.left = (sr.left - gr.left - gw / 2).toFixed(1) + "px"
          b2.style.top = (sr.top - gr.top - gh / 2).toFixed(1) + "px"
          b2.style.width = (sr.width + gw).toFixed(1) + "px"
          b2.style.height = (sr.height + gh).toFixed(1) + "px"
          b2.style.borderRadius = (10 + 2 * o).toFixed(1) + "px"
          const im = b2.firstChild as HTMLElement | null
          if (im) im.style.transform = "scale(" + (1 + 0.03 * o).toFixed(4) + ")"
        }
      }

      // after the last film the phone itself comes closer, turns on its side and becomes the testimonial
      if (ph) {
        const e = smooth(tn)
        const pw = phW,
          pht = phH
        const land = !port
        // final size: as large as the stage allows, lying down on wide screens, upright on tall ones
        const k = Math.max(
          1,
          land
            ? Math.min((W * 0.9) / pht, (H * 0.8) / pw, 1180 / pht)
            : Math.min((W * 0.94) / pw, (H - hdrRef.current - 60) / pht),
        )
        // it grows first and turns a beat later, so it comes closer before it lies down
        const grow = smooth(tn * 1.25)
        const spin = land ? smooth((tn - 0.12) / 0.88) : 0
        const kt = 1 + (k - 1) * grow
        // upright: centred in the space under the fixed header; wide: centred on the screen
        const ty = land ? H / 2 : (hdrRef.current + H - 30) / 2
        const dy = (ty - phTop) * e
        const tilt = 12 * Math.sin(Math.PI * spin)
        const t3 = tilt > 0.01
        ph.style.transform =
          "translate(-50%,-50%) translate(0," +
          dy.toFixed(1) +
          "px) " +
          (t3 ? "perspective(1900px) " : "") +
          "rotate(" +
          (-90 * spin).toFixed(2) +
          "deg) " +
          (t3 ? "rotateY(" + tilt.toFixed(2) + "deg) " : "") +
          "scale(" +
          kt.toFixed(4) +
          ")"
        // the testimonial layer is laid out upright on the final size and counter-rotated, so its text always reads straight
        const mode = land ? "land" : "port"
        if (ph.dataset.mode !== mode) ph.dataset.mode = mode
        sv(ph, "--q", (1 / k).toFixed(4))
        sv(ph, "--lw", (land ? pht : pw) + "px")
        sv(ph, "--lh", (land ? pw : pht) + "px")
        sv(ph, "--ang", (90 * spin).toFixed(2) + "deg")
        const tshow = smooth((tn - 0.74) / 0.22)
        sv(ph, "--cam", (1 - smooth((tn - 0.25) / 0.37)).toFixed(3))
        sv(ph, "--tshow", tshow.toFixed(3))
        ph.classList.toggle("sr-tvis", tshow > 0.001)
        ph.classList.toggle("sr-live", tshow > 0.95)
        if (tshow > 0.95 !== lastLive) {
          lastLive = tshow > 0.95
          setLive(lastLive)
        }
      }
      if (Math.abs(mx - cmx) > 0.002 || Math.abs(my - cmy) > 0.002 || cs !== want)
        raf = requestAnimationFrame(frame)
      else last = 0 // the loop is going idle
    }
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const move = (e: PointerEvent) => {
      mx = e.clientX / window.innerWidth - 0.5
      my = e.clientY / window.innerHeight - 0.5
      ask()
    }
    window.addEventListener("scroll", ask, { passive: true })
    window.addEventListener("resize", ask)
    window.addEventListener("pointermove", move, { passive: true })
    const ro = new ResizeObserver(ask)
    ro.observe(st)
    ask()
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", ask)
      window.removeEventListener("resize", ask)
      window.removeEventListener("pointermove", move)
      ro.disconnect()
    }
  }, [])

  const cur = STOCKS[Math.max(0, Math.min(STOCKS.length - 1, Math.floor(stock)))]
  return (
    <div
      ref={root}
      className={"sr-root " + className}
      data-phase="open"
      data-nav={stock >= 0 && stock < STOCKS.length && cur ? cur.nav : "dark"}
      style={{ "--h": height, "--hdr": headerOffset + "px" } as React.CSSProperties}
    >
      {/* the pinned reel: table, dive, photo, phone, films */}
      <section
        ref={reel}
        className="sr-reel"
        id="aboutus"
        style={{ height: "calc(var(--h) * " + REEL.screens + ")" }}
      >
        <div
          className="sr-anchor"
          id="testimonials"
          style={{ top: "calc(var(--h) * " + REEL.turnTo + ")" }}
        />
        <div ref={stage} className="sr-stage" style={{ height }}>
          <div className="sr-films-bg">
            {STOCKS.map((s, i) => (
              <div
                key={i}
                className={"sr-film-bg" + (stock >= 0 && i === stock ? " sr-is" : "")}
                style={{ background: s.bg }}
              />
            ))}
          </div>

          <div ref={table} className="sr-table">
            <div ref={far} className="sr-layer" style={{ willChange: "transform, opacity" }}>
              {PROPS.map((p, i) => (
                <div
                  key={"p" + i}
                  className="sr-prop"
                  data-depth={p.d}
                  style={
                    {
                      left: p.x + "%",
                      top: p.y + "%",
                      width: "calc(var(--u) * " + p.w + ")",
                      ["--r" as string]: p.r + "deg",
                      ["--i" as string]: String(i + 3),
                    } as React.CSSProperties
                  }
                >
                  <img src={img(p.k)} alt="" draggable={false} />
                </div>
              ))}
              {PRINTS.map((p, i) => (
                <div
                  key={i}
                  className={"sr-drop" + (p.m ? "" : " sr-nomob")}
                  data-depth={p.d}
                  style={
                    {
                      ["--x" as string]: p.x + "%",
                      ["--y" as string]: p.y + "%",
                      ["--w" as string]: String(p.w),
                      ["--r0" as string]: p.r + "deg",
                      ["--mx" as string]: (p.m || p).x + "%",
                      ["--my" as string]: (p.m || p).y + "%",
                      ["--mw" as string]: String((p.m || p).w),
                      ["--mr" as string]: (p.m || p).r + "deg",
                      ["--i" as string]: String(i),
                    } as React.CSSProperties
                  }
                >
                  <Print k={C.images.prints[i] || ev(i + 1)} eager />
                </div>
              ))}
            </div>
            <div ref={near} className="sr-layer sr-near">
              <div
                className="sr-drop sr-target-slot"
                style={
                  {
                    left: TARGET.x + "%",
                    top: TARGET.y + "%",
                    width: "calc(var(--u) * " + TARGET.w + ")",
                    ["--i" as string]: "5",
                  } as React.CSSProperties
                }
              >
                <div ref={target} className="sr-target">
                  <Print k={C.images.target || HERO} eager />
                </div>
              </div>
            </div>
          </div>

          <div ref={words} className="sr-hero-copy">
            <h1 className="sr-headline" aria-label={LABELS.headlineAria}>
              {LABELS.headline.map((line: string) => (
                <span key={line}>{line}</span>
              ))}
            </h1>
          </div>

          <div ref={flash} className="sr-flash" />
          <div ref={bleed} className="sr-bleed">
            <img src={img(C.images.target || HERO)} alt="" draggable={false} />
          </div>
          <div ref={bleed2} className="sr-bleed">
            {STOCKS[2].video ? (
              <video
                ref={bvid}
                src={STOCKS[2].video}
                poster={img(STOCKS[2].pic)}
                muted
                loop
                playsInline
                preload="auto"
                disablePictureInPicture
                aria-hidden="true"
                style={{ filter: STOCKS[2].look }}
              />
            ) : (
              <img src={img(STOCKS[2].pic)} alt="" draggable={false} style={{ filter: STOCKS[2].look }} />
            )}
          </div>

          {/* the phone and the film words */}
          <div className="sr-films" id="sr-films" data-on={stock >= 0 ? "1" : "0"}>
            {STOCKS.map((s, i) =>
              s.bare ? null : (
                <div
                  key={i}
                  className={"sr-words sr-poppins" + (i === stock ? " sr-is" : i < stock ? " sr-gone" : "")}
                  style={{ color: s.ink }}
                  aria-hidden={i !== stock}
                >
                  <span className="sr-w sr-wl">
                    <span>
                      {s.title}
                      {s.subtitle ? <span className="sr-sub">{s.subtitle}</span> : null}
                    </span>
                  </span>
                  <div className="sr-w sr-wr sr-tag">
                    {s.paragraphs.map((para: string, idx: number) => (
                      <p key={idx}>{para}</p>
                    ))}
                  </div>
                </div>
              ),
            )}
            <div ref={phone} className="sr-phone" data-mode="land">
              <div className="sr-notch" />
              <CameraScreen stock={stock} photoRef={shot} vidRef={pvid} />
              {/* the testimonial: the same phone, turned on its side */}
              <div className="sr-tscreen" role="region" aria-label={LABELS.testimonialsAria}>
                <div className="sr-tlayer">
                  <div className="sr-thead">
                    <span className="sr-tchip sr-tbrand">{LABELS.brandChip}</span>
                    <span className="sr-tchip">{LABELS.testimonialsTitle}</span>
                  </div>
                  <div
                    ref={tcard}
                    className="sr-tcard"
                    onTouchStart={(e) => {
                      swipeX.current = e.touches[0].clientX
                    }}
                    onTouchEnd={(e) => {
                      const dx = e.changedTouches[0].clientX - swipeX.current
                      if (T.length > 1 && Math.abs(dx) > 45)
                        setActiveTesti((i) => (dx < 0 ? (i + 1) % T.length : (i - 1 + T.length) % T.length))
                    }}
                  >
                    <span className="sr-tglyph" aria-hidden="true">
                      &ldquo;
                    </span>
                    <p key={safeTesti} className="sr-tquote">
                      {curTesti.quote || ""}
                    </p>
                  </div>
                  <div className="sr-tauthor">
                    {curTesti.photo ? (
                      <img
                        className="sr-tavatar"
                        src={img(curTesti.photo)}
                        alt={curTesti.name || ""}
                        draggable={false}
                      />
                    ) : null}
                    <div className="sr-tmeta">
                      <h4 className="sr-tname">{curTesti.name || ""}</h4>
                      <p className="sr-trole">{curTesti.role || ""}</p>
                    </div>
                    <span className="sr-tgrow" />
                    <div className="sr-tnav">
                      <button
                        type="button"
                        onClick={() => setActiveTesti((i) => (T.length ? (i - 1 + T.length) % T.length : 0))}
                        aria-label={LABELS.previousAria}
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
                        </svg>
                      </button>
                      <div className="sr-tdots" role="tablist" aria-label={LABELS.testimonialsAria}>
                        {T.map((m: any, idx: number) => (
                          <button
                            key={idx}
                            type="button"
                            role="tab"
                            aria-selected={idx === safeTesti}
                            aria-label={m.name}
                            title={m.name}
                            className={"sr-tdot" + (idx === safeTesti ? " sr-is-active" : "")}
                            onClick={() => setActiveTesti(idx)}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTesti((i) => (T.length ? (i + 1) % T.length : 0))}
                        aria-label={LABELS.nextAria}
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}