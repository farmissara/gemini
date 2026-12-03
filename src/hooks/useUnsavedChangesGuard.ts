import { useEffect } from 'react';

interface DirtySourceEntry {
  id: string;
  label: string;
  isDirty: boolean;
}

const dirtySources = new Map<string, DirtySourceEntry>();
const listeners = new Set<() => void>();

function notifyListeners(): void {
  listeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // Ignore subscriber failure
    }
  });
}

export function setUnsavedDirtySource(id: string, isDirty: boolean, label = 'แบบฟอร์มที่กำลังแก้ไข'): void {
  const prev = dirtySources.get(id);
  if (isDirty) {
    if (prev && prev.isDirty && prev.label === label) return;
    dirtySources.set(id, { id, label, isDirty: true });
    notifyListeners();
  } else if (prev) {
    dirtySources.delete(id);
    notifyListeners();
  }
}

export function clearAllUnsavedDirtySources(): void {
  if (dirtySources.size === 0) return;
  dirtySources.clear();
  notifyListeners();
}

export function getActiveUnsavedDirtySources(): DirtySourceEntry[] {
  return Array.from(dirtySources.values()).filter((entry) => entry.isDirty);
}

export function hasAnyUnsavedChanges(): boolean {
  return getActiveUnsavedDirtySources().length > 0;
}

export function subscribeUnsavedDirtyChanges(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export interface UseUnsavedChangesGuardOptions {
  sourceId: string;
  isDirty: boolean;
  label?: string;
}

/**
 * Registers a form/editor as dirty in the global navigation guard and prevents
 * accidental browser tab close/refresh via `beforeunload` while unsaved edits exist.
 */
export function useUnsavedChangesGuard(
  sourceId: string,
  isDirty: boolean,
  label?: string,
): void;
export function useUnsavedChangesGuard(options: UseUnsavedChangesGuardOptions): void;
export function useUnsavedChangesGuard(
  sourceIdOrOptions: string | UseUnsavedChangesGuardOptions,
  isDirtyArg?: boolean,
  labelArg = 'ข้อมูลที่กำลังแก้ไข',
): void {
  const sourceId =
    typeof sourceIdOrOptions === 'string' ? sourceIdOrOptions : sourceIdOrOptions.sourceId;
  const isDirty =
    typeof sourceIdOrOptions === 'string' ? Boolean(isDirtyArg) : sourceIdOrOptions.isDirty;
  const label =
    typeof sourceIdOrOptions === 'string'
      ? labelArg
      : sourceIdOrOptions.label || 'ข้อมูลที่กำลังแก้ไข';

  useEffect(() => {
    setUnsavedDirtySource(sourceId, isDirty, label);
    return () => {
      setUnsavedDirtySource(sourceId, false, label);
    };
  }, [sourceId, isDirty, label]);

  useEffect(() => {
    if (!isDirty || typeof window === 'undefined') return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
      return '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);
}
