import type { Metadata } from 'next';
import './globals.css';
import { QueryProvider } from '../components/QueryProvider';

export const metadata: Metadata = {
  title: 'Facesmash by Claude',
  description: 'Pick who is hotter — pairwise rating with Glicko-2.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
