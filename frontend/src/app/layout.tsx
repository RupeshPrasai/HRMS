import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';
import { themeBootScript } from '@/lib/theme';

export const metadata: Metadata = {
  title: 'HRMS - Human Resource Management System',
  description: 'Enterprise HR and Employee Management Platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript() }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
