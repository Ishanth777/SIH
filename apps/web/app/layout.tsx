import './globals.css';
import React from 'react';
import { LanguageProvider } from '@/context/LanguageContext';
import { SiteShell } from '@/components/layout/SiteShell';

export const metadata = {
  title: 'BharatGig | Cooperative Labour Marketplace',
  description:
    'Fair wages for artisans, trusted services for households, owned by cooperative guilds.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F8FAFC] text-[#0D1829] flex flex-col font-sans selection:bg-[#D1FAE5] selection:text-[#047857]">
        <LanguageProvider>
          <SiteShell>{children}</SiteShell>
        </LanguageProvider>
      </body>
    </html>
  );
}
