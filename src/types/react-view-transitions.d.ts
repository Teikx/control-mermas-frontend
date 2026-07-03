// Type augmentation for React canary APIs (ViewTransition, addTransitionType)
// These are available in react@canary but not yet in @types/react stable.

import 'react';

declare module 'react' {
  /**
   * Wraps content to participate in view transitions.
   * Auto-assigns a unique `view-transition-name` and calls
   * `document.startViewTransition` behind the scenes.
   */
  export const ViewTransition: React.FC<ViewTransitionProps>;

  interface ViewTransitionClassPerType {
    default: string;
    [type: string]: string;
  }

  interface ViewTransitionProps {
    children: React.ReactNode;
    /** Unique name for shared element transitions */
    name?: string;
    /** CSS class or type map for enter animations */
    enter?: string | ViewTransitionClassPerType;
    /** CSS class or type map for exit animations */
    exit?: string | ViewTransitionClassPerType;
    /** CSS class or type map for update animations */
    update?: string | ViewTransitionClassPerType;
    /** CSS class or type map for shared element animations */
    share?: string | ViewTransitionClassPerType;
    /** Default animation: "auto" | "none" | CSS class name */
    default?: string;
  }

  /**
   * Tags the current transition with a type string.
   * Must be called inside `startTransition`.
   * Can be called multiple times to stack types.
   */
  export function addTransitionType(type: string): void;
}
