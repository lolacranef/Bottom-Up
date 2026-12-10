import type { Metadata } from 'next';
import { Bodoni_Moda, Cinzel_Decorative, JetBrains_Mono, Lilita_One, Manrope, Newsreader, Nunito, Unbounded } from 'next/font/google';
import './globals.css';

const bodoni = Bodoni_Moda({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--font-bodoni', display: 'swap' });
const wordmark = Cinzel_Decorative({ subsets: ['latin'], weight: ['400', '700', '900'], variable: '--font-wordmark', display: 'swap' });
const unbounded = Unbounded({ subsets: ['latin'], variable: '--font-unbounded', display: 'swap' });
const newsreader = Newsreader({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--font-newsreader', display: 'swap' });
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });
const lilita = Lilita_One({ subsets: ['latin'], weight: '400', variable: '--font-display', display: 'swap' });
const nunito = Nunito({ subsets: ['latin'], weight: ['600', '700', '800', '900'], variable: '--font-body', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

const SITE_ORIGIN = process.env.NEXT_PUBLIC_SITE_ORIGIN || 'https://lolacranef.github.io';
const DESCRIPTION = 'Build a product from the bedrock up. Choose where the earth is opened, who refines it, who forges it, and which seas carry it. Every choice glows, or bleeds.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: 'PROVENANCE: A Game of Luminous Supply',
  description: DESCRIPTION,
  applicationName: 'Provenance',
  openGraph: { type: 'website', siteName: 'Provenance', title: 'PROVENANCE: A Game of Luminous Supply', description: DESCRIPTION },
  twitter: { card: 'summary_large_image', title: 'PROVENANCE: A Game of Luminous Supply', description: DESCRIPTION },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={[bodoni.variable, wordmark.variable, unbounded.variable, newsreader.variable, manrope.variable, mono.variable, lilita.variable, nunito.variable].join(' ')}>
      <body>{children}</body>
    </html>
  );
}
