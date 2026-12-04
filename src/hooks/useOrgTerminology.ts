import { useMemo } from 'react';
import type { AppLanguage, OrganizationType, UserRole } from '../types';
import { useOptionalSchoolData } from '../features/school/SchoolDataContext';
import {
  getOrgTerms,
  getRoleDetailMeta,
  getRoleDisplayLabel,
  normalizeOrganizationType,
  resolveBrandIdentity,
  type BrandIdentity,
  type OrgTerminology,
} from '../lib/orgTerminology';

export interface UseOrgTerminologyResult {
  orgType: OrganizationType;
  isSchool: boolean;
  terms: OrgTerminology;
  brand: BrandIdentity;
  getRoleLabel: (role: UserRole) => string;
  getRoleMeta: (role: UserRole) => { role: UserRole; label: string; description: string };
}

export function useOrgTerminology(
  lang: AppLanguage = 'th',
  explicitOrgType?: OrganizationType | string | null
): UseOrgTerminologyResult {
  const schoolData = useOptionalSchoolData();
  const orgType = normalizeOrganizationType(
    explicitOrgType ?? schoolData?.activeSchool?.organizationType
  );

  return useMemo(() => {
    const terms = getOrgTerms(orgType, lang);
    const brand = resolveBrandIdentity({ organizationType: orgType });
    return {
      orgType,
      isSchool: orgType === 'school',
      terms,
      brand,
      getRoleLabel: (role: UserRole) => getRoleDisplayLabel(role, orgType, lang),
      getRoleMeta: (role: UserRole) => getRoleDetailMeta(role, orgType, lang),
    };
  }, [orgType, lang]);
}
