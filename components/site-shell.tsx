import type { PropsWithChildren } from 'react';

import { Footer } from '@/components/footer/footer';
import { Header } from '@/components/header';
import { StarfieldBackground } from '@/components/starfield-background';

export function SiteShell({ children }: PropsWithChildren) {
  return (
    <div>
      <StarfieldBackground />
      <Header />
      <main id="skip" className="flex flex-col justify-center px-8">
        {children}
      </main>
      <Footer />
    </div>
  );
}
