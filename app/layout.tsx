import type { Metadata } from 'next';
import { Bodoni_Moda, Instrument_Serif, Italiana, JetBrains_Mono, Manrope, Unbounded } from 'next/font/google';
import './globals.css';

const bodoni = Bodoni_Moda({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--font-bodoni', display: 'swap' });
const italiana = Italiana({ subsets: ['latin'], weight: '400', variable: '--font-italiana', display: 'swap' });
const unbounded = Unbounded({ subsets: ['latin'], variable: '--font-unbounded', display: 'swap' });
const instrument = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-instrument', display: 'swap' });
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

export const metadata: Metadata = {
  title: 'PROVENANCE: A Game of Luminous Supply',
  description: 'Build a product from the bedrock up. Every choice glows, or bleeds.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={[bodoni.variable, italiana.variable, unbounded.variable, instrument.variable, manrope.variable, mono.variable].join(' ')}>
      <body>{children}</body>
    </html>
  );
}
