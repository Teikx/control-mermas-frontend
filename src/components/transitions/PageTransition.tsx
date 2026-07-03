import { ViewTransition } from 'react';
import type { ReactNode } from 'react';

/**
 * Wraps a page component in a ViewTransition that responds to
 * `nav-forward` and `nav-back` transition types with directional slides.
 * 
 * All other transitions (Suspense resolves, revalidations, etc.) are
 * silenced via `default="none"`.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition
      enter={{
        'nav-forward': 'nav-forward',
        'nav-back': 'nav-back',
        'login-transition': 'login-enter',
        default: 'fade-in',
      }}
      exit={{
        'nav-forward': 'nav-forward',
        'nav-back': 'nav-back',
        'login-transition': 'login-exit',
        default: 'fade-out',
      }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
