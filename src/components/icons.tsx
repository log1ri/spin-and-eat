/**
 * App icons — Lucide (lucide-react, static) + lucide-animated where an animated version exists
 * (animated-icons.tsx: they play when their button is pressed / hovered, see `Trigger`).
 * Names and default sizes are the app's own so call sites stay the same.
 */
import { Check, ChevronDown as LChevronDown, List, Shuffle, SkipBack as LSkipBack, SkipForward, Trash2, type LucideProps } from 'lucide-react'
import {
  ArrowDownAnim,
  ArrowUpAnim,
  CheckAnim,
  ChevronLeftAnim,
  DiscAnim,
  PlayButtonAnim,
  PlusAnim,
  SearchAnim,
  SoundAnim,
  XAnim,
  type AnimProps,
} from './animated-icons'

type P = Omit<LucideProps, 'ref'> & { size?: number }
const lu = (size: number, p: P) => ({ 'aria-hidden': true as const, size, ...p })

/* static */
export const ListIcon = ({ size = 16, ...p }: P) => <List {...lu(size, p)} />
export const ShuffleIcon = ({ size = 18, ...p }: P) => <Shuffle {...lu(size, p)} />
export const TrashIcon = ({ size = 15, ...p }: P) => <Trash2 {...lu(size, p)} />
export const ChevronDown = ({ size = 14, ...p }: P) => <LChevronDown {...lu(size, p)} />
/** Skip to next / previous album: solid triangle + bar */
export const SkipNext = ({ size = 20, ...p }: P) => <SkipForward {...lu(size, { fill: 'currentColor', ...p })} />
export const SkipBack = ({ size = 20, ...p }: P) => <LSkipBack {...lu(size, { fill: 'currentColor', ...p })} />

/* animated */
export const ChevronLeft = ({ size = 18, strokeWidth = 2.2, ...p }: AnimProps) => <ChevronLeftAnim size={size} strokeWidth={strokeWidth} {...p} />
export const PlayIcon = ({ size = 20, ...p }: AnimProps) => <PlayButtonAnim size={size} {...p} />
/** Player: drop the needle */
export const NeedleIcon = ({ size = 20, ...p }: AnimProps) => <DiscAnim size={size} {...p} />
export const CloseIcon = ({ size = 18, ...p }: AnimProps) => <XAnim size={size} {...p} />
export const SearchIcon = ({ size = 16, ...p }: AnimProps) => <SearchAnim size={size} {...p} />
export const PlusIcon = ({ size = 20, strokeWidth = 2.4, ...p }: AnimProps) => (
  <PlusAnim size={size} strokeWidth={strokeWidth} trigger="interact" {...p} />
)
export const ArrowDown = ({ size = 20, strokeWidth = 1.6, ...p }: AnimProps) => <ArrowDownAnim size={size} strokeWidth={strokeWidth} {...p} />
export const ArrowUp = ({ size = 20, strokeWidth = 1.6, ...p }: AnimProps) => <ArrowUpAnim size={size} strokeWidth={strokeWidth} {...p} />
export const SoundIcon = SoundAnim
/** Tick — static by default; `animateIn` draws it when the user's own tap made it appear */
export const CheckIcon = ({ size = 14, strokeWidth = 2.4, animateIn, ...p }: P & { animateIn?: boolean }) =>
  animateIn ? (
    <CheckAnim size={size} strokeWidth={Number(strokeWidth)} trigger="pressed" className={p.className} />
  ) : (
    <Check {...lu(size, { strokeWidth, ...p })} />
  )
