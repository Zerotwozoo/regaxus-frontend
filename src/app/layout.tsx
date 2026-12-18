import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'rega88 — Temukan Keseruanmu',
  description: 'Jelajahi pilihan permainan dan temukan pengalaman seru di rega88.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="antialiased">{children}</body>
    </html>
  );
}
