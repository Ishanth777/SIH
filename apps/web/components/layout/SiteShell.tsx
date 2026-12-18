'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { FloatingAiAssistant } from '../matching/FloatingAiAssistant';

const PORTAL_PREFIXES = ['/customer', '/worker', '/society', '/federation', '/admin'];

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';

  const isPortalRoute = PORTAL_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const isLoginRoute = pathname === '/login' || pathname.startsWith('/login/');

  if (isPortalRoute) {
    return <main className="flex-1 min-h-screen">{children}</main>;
  }

  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      {!isLoginRoute && <FloatingAiAssistant />}
    </>
  );
}
