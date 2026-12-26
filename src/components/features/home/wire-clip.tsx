import { useId } from 'react';

const WIRE = 'M65 40v18a15 15 0 0 1-30 0V36a7.5 7.5 0 0 1 15 0V56';
/** Everything but the short leg, which goes behind the paper. */
const FRONT = 'M0-20H100V110H0ZM45 36H55V64H45Z';

type WireClipProps = Omit<React.ComponentProps<'svg'>, 'children'> & {
  /** The whole clip, or only what lies in front of the paper. */
  part: 'whole' | 'front';
};

export function WireClip({ part, ...props }: WireClipProps) {
  const id = useId();

  return (
    <svg viewBox='0 0 100 100' aria-hidden {...props}>
      <defs>
        <linearGradient id={`${id}-metal`} gradientUnits='userSpaceOnUse' x1='50' y1='25' x2='50' y2='77'>
          <stop offset='0' stopColor='#ffffff' />
          <stop offset='.45' stopColor='#e6efff' />
          <stop offset='1' stopColor='#94b6ff' />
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
        <path d={WIRE} stroke='#5f8bf0' strokeWidth='7' />
        <path d={WIRE} stroke={`url(#${id}-metal)`} strokeWidth='6.3' />
        <path
          d={WIRE}
          stroke='#5f8bf0'
          strokeOpacity='.5'
          strokeWidth='1.6'
          filter={`url(#${id}-soft)`}
          transform='translate(1.7 1)'
        />
        <path
          d={WIRE}
          stroke='#fff'
          strokeOpacity='.95'
          strokeWidth='1.3'
          filter={`url(#${id}-soft)`}
          transform='translate(-1.5 -.8)'
        />
      </g>
    </svg>
  );
}
