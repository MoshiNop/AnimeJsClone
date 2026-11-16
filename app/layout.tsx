import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Anime.js | JavaScript Animation Engine',
  description: 'A fast, multipurpose and lightweight JavaScript animation library',
  icons: {
    icon: '/assets/images/favicon.png',
  },
  openGraph: {
    title: 'Anime.js | JavaScript Animation Engine',
    description: 'A fast, multipurpose and lightweight JavaScript animation library',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Anime.js | JavaScript Animation Engine',
    description: 'A fast, multipurpose and lightweight JavaScript animation library',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="darkreader-lock" />
      </head>
      <body data-template="home" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
