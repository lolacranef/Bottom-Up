import type { Metadata } from 'next';
import { Bodoni_Moda, Cinzel_Decorative, JetBrains_Mono, Manrope, Newsreader, Unbounded } from 'next/font/google';
import './globals.css';

const bodoni = Bodoni_Moda({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--font-bodoni', display: 'swap' });
const wordmark = Cinzel_Decorative({ subsets: ['latin'], weight: ['400', '700', '900'], variable: '--font-wordmark', display: 'swap' });
const unbounded = Unbounded({ subsets: ['latin'], variable: '--font-unbounded', display: 'swap' });
const newsreader = Newsreader({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--font-newsreader', display: 'swap' });
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

export const metadata: Metadata = {
  title: 'PROVENANCE: A Game of Luminous Supply',
  description: 'Build a product from the bedrock up. Every choice glows, or bleeds.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={[bodoni.variable, wordmark.variable, unbounded.variable, newsreader.variable, manrope.variable, mono.variable].join(' ')}>
      <body>{children}</body>
    </html>
  );
}
