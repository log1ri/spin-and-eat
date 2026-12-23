/**
 * Animated icons, adapted from lucide-animated (https://lucide-animated.com · github.com/pqoqubbw/icons).
 * Changes from the originals:
 *  - one shared <AnimSvg> instead of a wrapper div + imperative handle per icon
 *  - triggers that work on phones (no hover there): `interact` plays on press (and on mouse hover / focus where it
 *    makes sense), `mount` plays once shortly after appearing, `pressed` plays on appear only if the user just
 *    pressed the button it sits in
 *  - stroke draw-ins (× and the tick) are CSS keyframes (index.css `.icon-draw`); pathLength wobbles were dropped
 *  - `m.*` instead of `motion.*` (the app uses LazyMotion) · keyframes that end where they start, so a replay never jumps
 *  - the notice icons move ~2× the original amplitude (they're drawn at 18px inside a notice, not 28px under a cursor)
 * Shapes are Lucide's (ISC). Reduced motion: <MotionConfig reducedMotion="user"> in providers.tsx.
 *
 * MIT License — Copyright (c) 2024-2026 pqoqubbw
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
 * rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
 * persons to whom the Software is furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
 * Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
 * WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
 * COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
 * OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */
import { m, type Transition, type Variants } from 'motion/react'
import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

export type Trigger = 'interact' | 'mount' | 'pressed'
export type AnimProps = {
  size?: number
  strokeWidth?: number
  className?: string
  style?: CSSProperties
  trigger?: Trigger
}

// last press anywhere in the page — lets an icon that just appeared know whether the user's tap caused it
let lastPress: { t: number; target: EventTarget | null } = {
  t: 0,
  target: null,
}
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => (lastPress = { t: performance.now(), target: e.target }), true)
}
const HOST = 'button, a, [role="button"]'

function AnimSvg({
  size = 20,
  strokeWidth = 2,
  className,
  style,
  trigger = 'interact',
  delay = 0,
  fill = 'none',
  variants = { normal: {}, animate: {} },
  transition,
  playClass,
  children,
}: AnimProps & {
  /** CSS class added while replaying — for stroke draw-ins (Motion's pathLength didn't replay reliably here) */
  playClass?: string
  delay?: number
  fill?: string
  variants?: Variants
  transition?: Transition
  children: ReactNode
}) {
  // each play = a fresh <svg> (new key) that animates from "normal" again — a simple way to replay keyframes without
  // useAnimationControls, which would pull Motion's animation engine into the main chunk past LazyMotion
  const [plays, setPlays] = useState(0)
  const ref = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const play = () => setPlays((n) => n + 1)

    if (trigger === 'mount') {
      const t = window.setTimeout(play, delay)
      return () => clearTimeout(t)
    }
    if (trigger === 'pressed') {
      // the list row (or else the button) the user pressed — a row's name and its tick are separate buttons
      const t = lastPress.target instanceof Element ? lastPress.target : null
      const host = t ? (t.closest('li') ?? t.closest(HOST)) : null
      if (host?.contains(el) && performance.now() - lastPress.t < 1000) play()
      return
    }
    // interact: press (touch + mouse), mouse hover; a decorative icon outside a button (search field) plays on focus
    const button = el.closest<HTMLElement>(HOST)
    const host = button ?? el.parentElement
    if (!host) return
    const onEnter = (e: PointerEvent) => e.pointerType === 'mouse' && play()
    host.addEventListener('pointerdown', play)
    host.addEventListener('pointerenter', onEnter)
    if (!button) host.addEventListener('focusin', play)
    return () => {
      host.removeEventListener('pointerdown', play)
      host.removeEventListener('pointerenter', onEnter)
      host.removeEventListener('focusin', play)
    }
  }, [trigger, delay])

  return (
    <m.svg
      key={plays}
      ref={ref}
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={[className, plays ? playClass : ''].filter(Boolean).join(' ') || undefined}
      // Clicks must land on the button, not the icon: a replay swaps this <svg> on pointerdown, and when the pressed
      // element is gone by pointerup the browser fires no click (mouse only — the × did nothing when hit dead center)
      style={{ pointerEvents: 'none', ...style }}
      initial="normal"
      animate={plays ? 'animate' : 'normal'}
      variants={variants}
      transition={transition}
    >
      {children}
    </m.svg>
  )
}

/* ───────── App controls ───────── */

/** Crate: next record (down) */
export const ArrowDownAnim = (p: AnimProps) => (
  <AnimSvg {...p}>
    <m.path
      d="m19 12-7 7-7-7"
      variants={{
        normal: { y: 0 },
        animate: { y: [0, -3, 0], transition: { duration: 0.4 } },
      }}
    />
    <m.path
      d="M12 5v14"
      variants={{
        normal: { d: 'M12 5v14' },
        animate: {
          d: ['M12 5v14', 'M12 5v9', 'M12 5v14'],
          transition: { duration: 0.4 },
        },
      }}
    />
  </AnimSvg>
)

/** Crate: previous record (up) */
export const ArrowUpAnim = (p: AnimProps) => (
  <AnimSvg {...p}>
    <m.path
      d="m5 12 7-7 7 7"
      variants={{
        normal: { y: 0 },
        animate: { y: [0, 3, 0], transition: { duration: 0.4 } },
      }}
    />
    <m.path
      d="M12 19V5"
      variants={{
        normal: { d: 'M12 19V5' },
        animate: {
          d: ['M12 19V5', 'M12 19V10', 'M12 19V5'],
          transition: { duration: 0.4 },
        },
      }}
    />
  </AnimSvg>
)

/** Player: back */
export const ChevronLeftAnim = (p: AnimProps) => (
  <AnimSvg {...p}>
    <m.path
      d="m15 18-6-6 6-6"
      variants={{
        normal: { x: 0 },
        animate: {
          x: [0, -2, 0],
          transition: { times: [0, 0.4, 1], duration: 0.5 },
        },
      }}
    />
  </AnimSvg>
)

/** Player: drop the needle (record spins a quarter… half turn) */
export const DiscAnim = (p: AnimProps) => (
  <AnimSvg {...p}>
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="2" />
    <m.g
      style={{ transformOrigin: '12px 12px' }}
      variants={{
        normal: { rotate: 0 },
        animate: {
          rotate: [0, 180],
          transition: { duration: 0.5, ease: 'easeInOut' },
        },
      }}
    >
      <path d="M6 12c0-1.7.7-3.2 1.8-4.2" />
      <path d="M18 12c0 1.7-.7 3.2-1.8 4.2" />
    </m.g>
  </AnimSvg>
)

/** Close (×): the two strokes redraw */
export const XAnim = (p: AnimProps) => (
  <AnimSvg {...p} playClass="icon-draw">
    <path d="M18 6 6 18" pathLength={1} />
    <path d="m6 6 12 12" pathLength={1} style={{ animationDelay: '120ms' }} />
  </AnimSvg>
)

/** Search field: the glass hops (plays when the field gets focus) */
export const SearchAnim = (p: AnimProps) => (
  <AnimSvg
    {...p}
    variants={{
      normal: { x: 0, y: 0 },
      animate: { x: [0, 0, -3, 0], y: [0, -4, 0, 0] },
    }}
    transition={{ duration: 1, bounce: 0.3 }}
  >
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </AnimSvg>
)

/** Sound on/off: waves fade in / the × draws in — only when it changes, not on first paint */
export function SoundAnim({ on, size = 16 }: { on: boolean; size?: number }) {
  const first = useRef(true)
  useEffect(() => {
    first.current = false
  }, [])
  const quiet = first.current
  const fade = (delay: number) => ({
    initial: quiet ? false : { opacity: 0 },
    animate: { opacity: 1, transition: { delay } },
  })
  const draw = (delay: number) => ({
    initial: quiet ? false : { opacity: 0, pathLength: 0 },
    animate: { opacity: 1, pathLength: 1, transition: { delay } },
  })
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" />
      {on ? (
        <Fragment key="on">
          <m.path d="M16 9a5 5 0 0 1 0 6" {...fade(0.1)} />
          <m.path d="M19.364 18.364a9 9 0 0 0 0-12.728" {...fade(0.2)} />
        </Fragment>
      ) : (
        <Fragment key="off">
          <m.line x1="22" x2="16" y1="9" y2="15" {...draw(0.1)} />
          <m.line x1="16" x2="22" y1="9" y2="15" {...draw(0.2)} />
        </Fragment>
      )}
    </svg>
  )
}

/** Tick: draws itself in (use trigger="pressed" so 30 ticks don't all draw when the library opens) */
export const CheckAnim = (p: AnimProps) => (
  <AnimSvg {...p} playClass="icon-draw icon-pop">
    <path d="M4 12 9 17L20 6" pathLength={1} />
  </AnimSvg>
)

/* ───────── Notice bar (trigger="mount", ~2× amplitude) ───────── */

const NOTICE = { size: 18, trigger: 'mount' as const, delay: 300 }

const BAR_T = { times: [0, 0.2, 0.5, 1], duration: 0.55 }
/** Pause: the two bars dip one after the other */
export const PauseAnim = (p: AnimProps) => (
  <AnimSvg {...NOTICE} {...p}>
    <m.rect
      x="6"
      y="4"
      width="4"
      height="16"
      rx="1"
      variants={{
        normal: { y: 0 },
        animate: { y: [0, 4, 0, 0], transition: BAR_T },
      }}
    />
    <m.rect
      x="14"
      y="4"
      width="4"
      height="16"
      rx="1"
      variants={{
        normal: { y: 0 },
        animate: { y: [0, 0, 4, 0], transition: BAR_T },
      }}
    />
  </AnimSvg>
)

/** Play: the triangle pulls back, then nudges forward (also the crate's "เล่นแผ่น" button, at normal amplitude) */
const playVariants = (k: number): Variants => ({
  normal: { x: 0, rotate: 0 },
  animate: {
    x: [0, -1 * k, 2 * k, 0],
    rotate: [0, -10 * k, 0, 0],
    transition: { duration: 0.5, times: [0, 0.2, 0.5, 1] },
  },
})
export const PlayAnim = (p: AnimProps) => (
  <AnimSvg {...NOTICE} {...p}>
    <m.polygon points="6 3 20 12 6 21 6 3" variants={playVariants(1.8)} />
  </AnimSvg>
)
export const PlayButtonAnim = (p: AnimProps) => (
  <AnimSvg {...p}>
    <m.polygon points="6 3 20 12 6 21 6 3" variants={playVariants(1)} />
  </AnimSvg>
)

/** Plus: a half turn (notice + the library's add button) */
const plusProps = {
  variants: { normal: { rotate: 0 }, animate: { rotate: [0, 180] } },
  transition: { type: 'spring', stiffness: 100, damping: 15 } as Transition,
}
export const PlusAnim = (p: AnimProps) => (
  <AnimSvg {...NOTICE} {...plusProps} {...p}>
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </AnimSvg>
)

const UNDO_T = { duration: 0.6, ease: [0.25, 0.1, 0.25, 1] as const }
/** Undo: the arrow head swings back while the arc pulls in */
export const UndoAnim = (p: AnimProps) => (
  <AnimSvg {...NOTICE} {...p}>
    <m.path
      d="M3 7v6h6"
      variants={{
        normal: { x: 0, y: 0, rotate: 0 },
        animate: {
          x: [0, 4, 0],
          y: [0, -2.8, 0],
          rotate: [0, 24, 0],
          transition: UNDO_T,
        },
      }}
    />
    <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
  </AnimSvg>
)

/** Lock: a small shake (used for "no admin rights") */
export const LockAnim = (p: AnimProps) => (
  <AnimSvg
    {...NOTICE}
    variants={{
      normal: { rotate: 0, scale: 1 },
      animate: { rotate: [-8, 6, -4, 0], scale: [0.9, 1.12, 0.97, 1] },
    }}
    transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
    {...p}
  >
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </AnimSvg>
)
