import React, { createContext, useContext } from 'react';
import type { useSchoolDataManager } from './useSchoolDataManager';

export type SchoolDataContextValue = ReturnType<typeof useSchoolDataManager>;

const SchoolDataContext = createContext<SchoolDataContextValue | null>(null);

export const SchoolDataProvider: React.FC<{
  value: SchoolDataContextValue;
  children: React.ReactNode;
}> = ({ value, children }) => (
  <SchoolDataContext.Provider value={value}>
    {children}
  </SchoolDataContext.Provider>
);

export function useSchoolData(): SchoolDataContextValue {
  const ctx = useContext(SchoolDataContext);
  if (!ctx) {
    throw new Error('useSchoolData must be used inside <SchoolDataProvider>');
  }
  return ctx;
}

export function useOptionalSchoolData(): SchoolDataContextValue | null {
  return useContext(SchoolDataContext);
}
