import type { Metadata, Viewport } from 'next';

import { Toaster } from '@/components/ui/toaster';
import { bricolage, instrumentSans } from '@/lib/fonts';

import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.UPLOADER_URL ?? 'https://uploader.kars.bio'),
  title: { default: 'Uploader', template: '%s, Uploader' },
  description: 'Invite only file uploader'
};

export const viewport: Viewport = { themeColor: '#0b0b0b', colorScheme: 'dark' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang='en' className={`${instrumentSans.variable} ${bricolage.variable}`}>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
