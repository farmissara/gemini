import React, { createContext, useContext } from 'react';
import type { useTabNavigation } from './useTabNavigation';

export type NavigationContextValue = ReturnType<typeof useTabNavigation>;

const NavigationContext = createContext<NavigationContextValue | null>(null);

export const NavigationProvider: React.FC<{
  value: NavigationContextValue;
  children: React.ReactNode;
}> = ({ value, children }) => (
  <NavigationContext.Provider value={value}>
    {children}
  </NavigationContext.Provider>
);

export function useNavigation(): NavigationContextValue {
  const ctx = useContext(NavigationContext);
  if (!ctx) {
    throw new Error('useNavigation must be used inside <NavigationProvider>');
  }
  return ctx;
}

export function useOptionalNavigation(): NavigationContextValue | null {
  return useContext(NavigationContext);
}
