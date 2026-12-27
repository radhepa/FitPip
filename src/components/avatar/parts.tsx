import type { ReactNode } from 'react'
import type { AvatarConfig } from '../../lib/avatar'

// Drawn on a 100 x 100 canvas. Every body fills the same box (top 13, bottom 91) and keeps the same face
// area clear, so any eyes, design and extra fit any body without special cases.

const ORB = 'M50 12.5A39.5 39.5 0 1 1 50 91.5A39.5 39.5 0 1 1 50 12.5Z'

interface Shape {
  d: string
  side: number
  brow: number
  hat?: string
}

/** Outline, how far the body reaches from the middle at ear height and under a hat, and the outline a hat follows when it isn't the body's. */
export const SHAPES: Record<AvatarConfig['shape'], Shape> = {
  block: { side: 39, brow: 35, d: 'M50 13C80 13 89 22 89 52S80 91 50 91 11 82 11 52 20 13 50 13Z' },
  orb: { side: 39.5, brow: 31.5, d: ORB },
  tile: { side: 38, brow: 38, d: 'M27 13H73Q88 13 88 28V76Q88 91 73 91H27Q12 91 12 76V28Q12 13 27 13Z' },
  pill: { side: 32, brow: 27, d: 'M50 13A32 32 0 0 1 82 45V59A32 32 0 0 1 18 59V45A32 32 0 0 1 50 13Z' },
  hex: { side: 41, brow: 33.5, d: 'M81.5 77.1C76.2 86.2 66.5 91.8 56 91.8L44 91.8C33.5 91.8 23.8 86.2 18.5 77.1L12.5 66.7C7.2 57.6 7.2 46.4 12.5 37.3L18.5 26.9C23.8 17.8 33.5 12.2 44 12.2L56 12.2C66.5 12.2 76.2 17.8 81.5 26.9L87.5 37.3C92.8 46.4 92.8 57.6 87.5 66.7Z' },
  ridge: { side: 39, brow: 31.5, hat: ORB, d: 'M50 12C53.6 12 56.1 15.3 59.6 16.3C63.1 17.2 66.9 15.6 70 17.4C73.1 19.2 73.6 23.3 76.2 25.8C78.7 28.4 82.8 28.9 84.6 32C86.4 35.1 84.8 38.9 85.7 42.4C86.7 45.9 90 48.4 90 52C90 55.6 86.7 58.1 85.7 61.6C84.8 65.1 86.4 68.9 84.6 72C82.8 75.1 78.7 75.6 76.2 78.2C73.6 80.7 73.1 84.8 70 86.6C66.9 88.4 63.1 86.8 59.6 87.7C56.1 88.7 53.6 92 50 92C46.4 92 43.9 88.7 40.4 87.7C36.9 86.8 33.1 88.4 30 86.6C26.9 84.8 26.4 80.7 23.8 78.2C21.3 75.6 17.2 75.1 15.4 72C13.6 68.9 15.2 65.1 14.3 61.6C13.3 58.1 10 55.6 10 52C10 48.4 13.3 45.9 14.3 42.4C15.2 38.9 13.6 35.1 15.4 32C17.2 28.9 21.3 28.4 23.8 25.8C26.4 23.3 26.9 19.2 30 17.4C33.1 15.6 36.9 17.2 40.4 16.3C43.9 15.3 46.4 12 50 12Z' },
  wedge: { side: 35, brow: 39, d: 'M12.7 39.4C9.2 23 17.3 13 34 13L66 13C82.7 13 90.8 23 87.3 39.4L80.9 68.5C77.9 82.5 67.3 91 53 91L47 91C32.7 91 22.1 82.5 19.1 68.5Z' },
  base: { side: 36, brow: 29, d: 'M17.4 37.4C20.9 22.3 32.5 13 48 13L52 13C67.5 13 79.1 22.3 82.6 37.4L89.2 65.7C92.8 81.4 85.1 91 69 91L31 91C14.9 91 7.2 81.4 10.8 65.7Z' },
}

interface Tone {
  /** Body colour, top left to bottom right. */
  from: string
  to: string
  /** The eyes. */
  ink: string
  /** The design on the body. */
  mark: string
  /** Extras: caps, headbands, headphones. Mid-tones, so they show on both themes. */
  trim: string
  /** Two colours that meet in the middle rather than one that deepens. */
  duo?: boolean
}

const NIGHT = '#0d1424'

export const COLORS: Record<AvatarConfig['color'], Tone> = {
  graphite: { from: '#566178', to: '#3a4358', ink: '#f4f7ff', mark: '#6d7a94', trim: '#ff7a52' },
  bone: { from: '#efe8da', to: '#d3c8b3', ink: '#1d2230', mark: '#bfb298', trim: '#3f5278' },
  cobalt: { from: '#5f8dff', to: '#3f69ee', ink: NIGHT, mark: '#8db0ff', trim: '#ffb84d' },
  teal: { from: '#35c4b5', to: '#159a91', ink: '#062522', mark: '#7fe3d6', trim: '#ffd166' },
  moss: { from: '#8fb573', to: '#64904f', ink: '#122010', mark: '#b7d59b', trim: '#c65a33' },
  amber: { from: '#ffc24d', to: '#ee9d22', ink: '#2c1a02', mark: '#ffdd94', trim: '#3f5a8f' },
  ember: { from: '#ff8258', to: '#e95a33', ink: '#2b0d04', mark: '#ffb394', trim: '#45547a' },
  plum: { from: '#9c7be8', to: '#7550c9', ink: '#170b30', mark: '#c0a8f7', trim: '#ffab73' },
  dusk: { from: '#6f6df2', to: '#ff8f70', ink: '#1a1033', mark: '#ffc0a3', trim: '#ffd27a', duo: true },
  tide: { from: '#4fe0c0', to: '#3c74f0', ink: '#071c35', mark: '#a5f2e2', trim: '#ff8a66', duo: true },
  forge: { from: '#48536b', to: '#f5683c', ink: '#fff4ec', mark: '#ff9a6e', trim: '#ffb23e', duo: true },
  glacier: { from: '#f1ede4', to: '#6fa6f5', ink: '#122039', mark: '#4c84de', trim: '#2f5aa8', duo: true },
}

/** Middle of the face. Slightly right of centre, so the avatar looks as if it is glancing your way. */
export const FACE = { x: 53, y: 49 }
const GAP = 13
const both = (draw: (x: number, i: number) => ReactNode) => [FACE.x - GAP, FACE.x + GAP].map(draw)

const box = (w: number, h: number, r: number, turn = 0) =>
  both((x, i) => (
    <rect key={i} x={x - w / 2} y={FACE.y - h / 2} width={w} height={h} rx={r} transform={turn ? `rotate(${i ? -turn : turn} ${x} ${FACE.y})` : undefined} />
  ))

/** Drawn in currentColor. */
export const EYES: Record<AvatarConfig['eyes'], () => ReactNode> = {
  tall: () => box(9, 21, 4.5),
  dot: () => box(13.5, 13.5, 6.75),
  square: () => box(12.5, 12.5, 3.5),
  wide: () => box(17, 8, 4),
  lidded: () => both((x, i) => <path key={i} d={`M${x - 8.5} ${FACE.y - 3.5}H${x + 8.5}V${FACE.y}A8.5 8.5 0 0 1 ${x - 8.5} ${FACE.y}Z`} strokeWidth="2" stroke="currentColor" strokeLinejoin="round" />),
  tilt: () => box(9, 19, 4.5, -14),
  ring: () => both((x, i) => <circle key={i} cx={x} cy={FACE.y} r="6" fill="none" stroke="currentColor" strokeWidth="4.5" />),
}

const line = (d: (x: number) => string) => both((x, i) => <path key={i} d={d(x)} fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />)
export const HAPPY_EYES = () => line((x) => `M${x - 7} ${FACE.y + 3.5}A7.4 7.4 0 0 1 ${x + 7} ${FACE.y + 3.5}`)
export const RESTING_EYES = () => line((x) => `M${x - 7} ${FACE.y + 2}Q${x} ${FACE.y + 5.5} ${x + 7} ${FACE.y + 2}`)

/** Filled with the mark colour and clipped to the body. `fine` ones are left out at small sizes, where they turn to noise. */
export const DESIGNS: Record<AvatarConfig['design'], { fine?: boolean; draw: (patternId: string, outline: string) => ReactNode }> = {
  plain: { draw: () => null },
  stripe: { draw: () => <path d="M18 5H28V100H18ZM31.5 5H35V100H31.5Z" /> },
  split: { draw: () => <path d="M100 8V100H22Z" /> },
  dip: { draw: () => <path d="M0 71Q25 64 50 71T100 71V100H0Z" /> },
  hoops: { draw: () => <path d="M0 66H100V71H0ZM0 75H100V80H0ZM0 84H100V89H0Z" /> },
  grid: {
    fine: true,
    draw: (id) => (
      <>
        <pattern id={id} width="13" height="13" patternUnits="userSpaceOnUse" x="50" y="52">
          <path d="M0 0H13M0 0V13" fill="none" stroke="currentColor" strokeWidth="2.2" />
        </pattern>
        <rect width="100" height="100" fill={`url(#${id})`} opacity=".7" />
      </>
    ),
  },
  grain: {
    fine: true,
    draw: (id) => (
      <>
        <pattern id={id} width="17" height="17" patternUnits="userSpaceOnUse">
          {['2 3', '9 1.5', '14 6', '5.5 8', '11 11', '1.5 13', '7 15', '15.5 14'].map((at, i) => {
            const [x, y] = at.split(' ')
            return <circle key={at} cx={x} cy={y} r={i % 3 ? 0.9 : 1.35} />
          })}
        </pattern>
        <rect width="100" height="100" fill={`url(#${id})`} />
      </>
    ),
  },
  contour: {
    fine: true,
    draw: (_, outline) => [0.84, 0.66].map((s) => <path key={s} d={outline} transform={`translate(50 52) scale(${s}) translate(-50 -52)`} fill="none" stroke="currentColor" strokeWidth={2 / s} />),
  },
}

const shade = 'rgba(0,0,0,.22)'

/** A crown that follows the body's outline down to `bottom`, lit like the body. */
const crown = ({ d, hat = d }: Shape, id: string, bottom: number) => (
  <>
    <clipPath id={`${id}t`}>
      <rect y="-5" width="100" height={bottom + 5} />
    </clipPath>
    <g clipPath={`url(#${id}t)`}>
      <path d={hat} stroke="currentColor" strokeWidth="5.5" />
      <path d={hat} fill={`url(#${id}l)`} />
    </g>
  </>
)

/**
 * Extras, in the trim colour. `back` goes behind the body, `worn` is clipped to it, `top` sits on it and
 * `face` goes in front of the eyes.
 */
export const EXTRAS: Record<AvatarConfig['extra'], { back?: (shape: Shape) => ReactNode; worn?: ReactNode; top?: (shape: Shape, id: string) => ReactNode; face?: ReactNode }> = {
  none: {},
  headband: {
    worn: (
      <>
        <rect y="24" width="100" height="10.5" />
        <rect y="32.8" width="100" height="1.7" fill={shade} />
      </>
    ),
  },
  cap: {
    top: (shape, id) => (
      <>
        {crown(shape, id, 33)}
        <rect x="46" y="27" width={shape.brow + 16} height="7" rx="3.5" />
        <path d={`M49 27.6H${54 + shape.brow}`} stroke={shade} strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
  },
  beanie: {
    top: (shape, id) => (
      <>
        {crown(shape, id, 28)}
        <rect x={46 - shape.brow} y="21.5" width={shape.brow * 2 + 8} height="13" rx="5" />
        <path d={`M${50 - shape.brow} 21.9H${50 + shape.brow}`} stroke={shade} strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
  },
  headphones: {
    back: ({ side }) => <path d={`M${50 - side} 50V46A${side} 38 0 0 1 ${50 + side} 46V50`} fill="none" stroke="currentColor" strokeWidth="6" />,
    top: ({ side }) => [-1, 1].map((s) => <rect key={s} x={50 + s * (side + 1.5) - 6} y="38" width="12" height="26" rx="6" />),
  },
  glasses: {
    face: (
      <g fill="none" stroke="currentColor" strokeWidth="3.4">
        {both((x, i) => <rect key={i} x={x - 11.2} y={FACE.y - 12} width="22.4" height="24" rx="9" />)}
      </g>
    ),
  },
  visor: {
    top: ({ side }) => (
      <>
        <rect x={47 - side} y="33" width={side * 2 + 6} height="32" rx="14" />
        <rect x={50 - side} y="36" width={side * 2} height="26" rx="11" fill="#0d1424" />
        <path d={`M${58 - side} 40H${72 - side}`} stroke="#fff" strokeOpacity=".3" strokeWidth="2.4" strokeLinecap="round" />
      </>
    ),
  },
}
