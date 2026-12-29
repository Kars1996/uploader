import { useId } from 'react';

import { CLIP_WIRE as WIRE } from '@/components/global/paper-clip';

/** Everything but the short leg, which goes behind the paper. */
const FRONT = 'M0-20H100V110H0ZM45 36H55V64H45Z';

const TONES = {
  white: { stops: ['#ffffff', '#f4f7ff', '#cfdcff'], edge: '#9db6f5', shine: 0.95 },
  blue: { stops: ['#3d72ff', '#1b4af2', '#0b2bd0'], edge: '#0a26ba', shine: 0.5 }
};

type WireClipProps = Omit<React.ComponentProps<'svg'>, 'children'> & {
  /** The whole clip, or only what lies in front of the paper. */
  part: 'whole' | 'front';
  tone: keyof typeof TONES;
};

export function WireClip({ part, tone, ...props }: WireClipProps) {
  const id = useId();
  const { stops, edge, shine } = TONES[tone];

  return (
    <svg viewBox='0 0 100 100' aria-hidden {...props}>
      <defs>
        <linearGradient id={`${id}-metal`} gradientUnits='userSpaceOnUse' x1='50' y1='25' x2='50' y2='77'>
          <stop offset='0' stopColor={stops[0]} />
          <stop offset='.45' stopColor={stops[1]} />
          <stop offset='1' stopColor={stops[2]} />
        </linearGradient>
        <filter id={`${id}-soft`} x='-20%' y='-20%' width='140%' height='140%'>
          <feGaussianBlur stdDeviation='.55' />
        </filter>
        <clipPath id={`${id}-front`}>
          <path clipRule='evenodd' d={FRONT} />
        </clipPath>
      </defs>
      <g
        clipPath={part === 'front' ? `url(#${id}-front)` : undefined}
        fill='none'
        strokeLinecap='round'
        strokeLinejoin='round'
      >
        <path d={WIRE} stroke={edge} strokeWidth='7' />
        <path d={WIRE} stroke={`url(#${id}-metal)`} strokeWidth='6.5' />
        <path
          d={WIRE}
          stroke={edge}
          strokeOpacity='.5'
          strokeWidth='1.6'
          filter={`url(#${id}-soft)`}
          transform='translate(1.7 1)'
        />
        <path
          d={WIRE}
          stroke='#fff'
          strokeOpacity={shine}
          strokeWidth='1.2'
          filter={`url(#${id}-soft)`}
          transform='translate(-1.5 -.8)'
        />
      </g>
    </svg>
  );
}
