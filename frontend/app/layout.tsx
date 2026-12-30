import type { Metadata } from 'next';
import { Alatsi, Instrument_Sans, Red_Hat_Mono } from 'next/font/google';
import { ThemeProvider } from '@/components/ThemeProvider';
import './globals.css';

const alatsi = Alatsi({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-alatsi',
  display: 'swap',
});

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-instrument-sans',
  display: 'swap',
});

const redHatMono = Red_Hat_Mono({
  subsets: ['latin'],
  variable: '--font-red-hat-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Memory Match Game',
  description: 'A configurable memory-match game with an admin console.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${alatsi.variable} ${instrumentSans.variable} ${redHatMono.variable}`}>
      <body className="antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
