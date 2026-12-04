import React, { useEffect, useMemo, useState } from 'react';

export const StudentAvatar: React.FC<{
  src?: string;
  firstNameTh?: string;
  lastNameTh?: string;
  firstNameEn?: string;
  size?: 'sm' | 'lg';
}> = ({ src, firstNameTh, lastNameTh, firstNameEn, size = 'sm' }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const initials = useMemo(() => {
    const f = (firstNameTh || firstNameEn || '')
      .replace(/^(เด็กชาย|เด็กหญิง|นาย|นางสาว|นาง|ด\.ช\.|ด\.ญ\.)\s*/u, '')
      .trim();
    const l = (lastNameTh || '').trim();
    const c1 = f.charAt(0);
    const c2 = l.charAt(0);
    return (c1 + c2).toUpperCase() || 'ST';
  }, [firstNameTh, lastNameTh, firstNameEn]);

  const sizeClasses = size === 'lg' ? 'w-14 h-14 rounded-2xl text-base' : 'w-9 h-9 rounded-full text-xs';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={firstNameTh || firstNameEn || 'Student'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClasses} object-cover border border-[var(--color-border)] shrink-0 bg-[var(--color-card-subtle)]`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClasses} inline-flex items-center justify-center font-semibold shrink-0 border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] select-none`}
    >
      {initials}
    </span>
  );
};

export function formatCompactGradeLabel(gradeLevel: string): string {
  const g = (gradeLevel || '').trim();
  if (!g) return '';
  if (/อนุบาล\s*([1-3])/i.test(g)) return g.replace(/.*อนุบาล\s*([1-3]).*/i, 'อ.$1');
  if (/ประถมศึกษาปีที่\s*([1-6])/i.test(g)) return g.replace(/.*ประถมศึกษาปีที่\s*([1-6]).*/i, 'ป.$1');
  if (/มัธยมศึกษาปีที่\s*([1-6])/i.test(g)) return g.replace(/.*มัธยมศึกษาปีที่\s*([1-6]).*/i, 'ม.$1');
  return g;
}
