import { Instrument_Sans, Noto_Sans } from 'next/font/google';
import localFont from 'next/font/local';

export const instrumentSans = Instrument_Sans({ subsets: ['latin'], variable: '--font-instrument-sans' });

export const bricolage = localFont({
  src: '../fonts/bricolage-grotesque-800.woff2',
  weight: '800',
  variable: '--font-bricolage'
});

/** For the picture of a Discord message on Embeds. */
export const notoSans = Noto_Sans({ subsets: ['latin'], preload: false });
