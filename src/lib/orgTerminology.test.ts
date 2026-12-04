import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BRAND_IDENTITIES,
  getCategoryLabelOverride,
  getNavLabelOverride,
  getOrgTerms,
  getPlatformRoleMeta,
  getRoleDetailMeta,
  getRoleDisplayLabel,
  isNonSchoolOrganization,
  normalizeOrganizationType,
  resolveBrandIdentity,
  VALID_ORGANIZATION_TYPES,
} from './orgTerminology';
import { getCategoryGroupMeta, getModuleGroupMeta } from './moduleTheme';

describe('orgTerminology — normalization & terminology mapping', () => {
  it('normalizes unknown or missing organizationType values safely to school', () => {
    assert.equal(normalizeOrganizationType(undefined), 'school');
    assert.equal(normalizeOrganizationType(null), 'school');
    assert.equal(normalizeOrganizationType('invalid_org'), 'school');
    assert.equal(normalizeOrganizationType('company'), 'company');
    assert.equal(normalizeOrganizationType('government'), 'government');
    assert.equal(normalizeOrganizationType('training_center'), 'training_center');

    assert.equal(isNonSchoolOrganization('school'), false);
    assert.equal(isNonSchoolOrganization('company'), true);
    assert.equal(isNonSchoolOrganization('government'), true);
    assert.equal(isNonSchoolOrganization('training_center'), true);
  });

  it('adapts member, leader, group, and role terms across all 4 organization types in TH and EN', () => {
    const schoolTh = getOrgTerms('school', 'th');
    assert.equal(schoolTh.member, 'นักเรียน');
    assert.equal(schoolTh.leader, 'ครูผู้สอน');
    assert.equal(schoolTh.groupSub, 'ห้องเรียน');
    assert.equal(schoolTh.roleLabels.teacher, 'อาจารย์');
    assert.equal(schoolTh.registerAction, 'ลงทะเบียนโรงเรียน');
    assert.equal(schoolTh.orgCodeLabel, 'รหัสโรงเรียน');

    const companyTh = getOrgTerms('company', 'th');
    assert.equal(companyTh.member, 'พนักงาน');
    assert.equal(companyTh.leader, 'หัวหน้างาน / HR');
    assert.equal(companyTh.groupSub, 'แผนก / สาขา');
    assert.equal(companyTh.roleLabels.student, 'พนักงาน');
    assert.equal(companyTh.roleLabels.teacher, 'หัวหน้าแผนก / ผู้จัดการ');

    const companyEn = getOrgTerms('company', 'en');
    assert.equal(companyEn.member, 'Employee');
    assert.equal(companyEn.groupSub, 'Department / Branch');

    const govTh = getOrgTerms('government', 'th');
    assert.equal(govTh.member, 'เจ้าหน้าที่');
    assert.equal(govTh.group, 'สำนัก / กอง');
    assert.equal(govTh.roleLabels.teacher, 'ผอ.กอง / หัวหน้าฝ่าย');

    const trainTh = getOrgTerms('training_center', 'th');
    assert.equal(trainTh.member, 'ผู้เข้าอบรม');
    assert.equal(trainTh.leader, 'วิทยากร / ผู้สอน');
    assert.equal(trainTh.group, 'หลักสูตร');
  });

  it('resolves Option B dual-brand identity from org type, query parameters, and hostname', () => {
    assert.equal(
      resolveBrandIdentity({ organizationType: 'school', hostname: 'app.baanpakkru.com', search: '' }).brandKey,
      'baanpakkru'
    );
    assert.equal(
      resolveBrandIdentity({ organizationType: 'company', hostname: 'app.baanpakkru.com', search: '' }).brandKey,
      'orgverse'
    );
    assert.equal(
      resolveBrandIdentity({ organizationType: 'training_center', hostname: 'localhost', search: '' }).brandKey,
      'orgverse'
    );
    assert.equal(
      resolveBrandIdentity({ search: '?brand=org', hostname: 'app.baanpakkru.com' }).brandKey,
      'orgverse'
    );
    assert.equal(
      resolveBrandIdentity({ search: '?org_mode=1', hostname: 'app.baanpakkru.com' }).brandKey,
      'orgverse'
    );
    assert.equal(
      resolveBrandIdentity({ organizationType: 'company', search: '?brand=school', hostname: 'orgverse.app' }).brandKey,
      'baanpakkru'
    );
    assert.equal(
      resolveBrandIdentity({ hostname: 'orgverse.app', search: '' }).brandKey,
      'orgverse'
    );
    assert.equal(
      resolveBrandIdentity({ hostname: 'hr.example.com', search: '' }).brandKey,
      'orgverse'
    );
    assert.equal(BRAND_IDENTITIES.baanpakkru.brandName, 'BaanPakKru');
    assert.equal(BRAND_IDENTITIES.orgverse.brandName, 'OrgVerse');
  });

  it('overrides navigation and category labels only for non-school organizations', () => {
    assert.equal(getNavLabelOverride('students', 'school', 'th', 'รายชื่อนักเรียน'), 'รายชื่อนักเรียน');
    assert.equal(getNavLabelOverride('students', 'company', 'th', 'รายชื่อนักเรียน'), 'ทะเบียนพนักงาน');
    assert.equal(getNavLabelOverride('teachers', 'company', 'th', 'รายชื่อครู'), 'ผู้จัดการ & หัวหน้าฝ่าย');
    assert.equal(getNavLabelOverride('gradebook', 'company', 'th', 'บันทึกคะแนน'), 'ประเมินผล KPI & โบนัส');
    assert.equal(getNavLabelOverride('central_exam_hub', 'government', 'th', 'คลังข้อสอบ'), 'คลังข้อสอบวัดสมรรถนะเจ้าหน้าที่');
    assert.equal(getNavLabelOverride('dashboard', 'company', 'th', 'ภาพรวม', 'teacher'), 'โต๊ะทำงานหัวหน้างาน');

    assert.equal(getCategoryLabelOverride('academic_setup', 'school', 'th', 'ข้อมูลพื้นฐาน'), 'ข้อมูลพื้นฐาน');
    assert.equal(
      getCategoryLabelOverride('academic_setup', 'company', 'th', 'ข้อมูลพื้นฐาน'),
      'บุคลากร หลักสูตร & โครงสร้างองค์กร'
    );
    assert.equal(
      getCategoryLabelOverride('academic_setup', 'training_center', 'th', 'ข้อมูลพื้นฐาน'),
      'ทะเบียนผู้เรียน วิทยากร & หลักสูตร'
    );
    assert.equal(getNavLabelOverride('infirmary', 'company', 'th', 'ห้องพยาบาล'), 'ห้องพยาบาล & สวัสดิการพนักงาน');
    assert.equal(getNavLabelOverride('obec_executive_dashboard', 'government', 'th', 'แดชบอร์ด สพฐ.'), 'แดชบอร์ดผู้บริหารองค์กร');
  });

  it('provides org-specific role labels, descriptions, and multi-org platform role metadata', () => {
    assert.equal(getRoleDisplayLabel('student', 'company', 'th'), 'พนักงาน');
    assert.equal(getRoleDisplayLabel('parent', 'company', 'th'), 'ผู้ประสานงาน / บุคคลติดต่อ');
    assert.equal(getRoleDisplayLabel('teacher', 'training_center', 'th'), 'วิทยากร / ติวเตอร์');
    assert.equal(getRoleDisplayLabel('admin', 'government', 'th'), 'ผู้บริหาร / ปลัด / ผอ.สำนัก');
    assert.equal(getRoleDetailMeta('student', 'school', 'th').label, 'นักเรียน');
    assert.ok(getRoleDetailMeta('teacher', 'company', 'th').description.includes('KPI'));

    const platformTeacher = getPlatformRoleMeta('teacher', 'th');
    assert.ok(platformTeacher.label.includes('หัวหน้างาน'));
    assert.ok(platformTeacher.label.includes('วิทยากร'));
  });

  it('applies admin customMenuLabels overrides across all organization types including school', () => {
    const customLabels = {
      students: { th: 'รายชื่อผู้รับบริการ', en: 'Member Roster' },
      'cat:daily_work': { th: 'งานหน้างานประจำวัน', en: 'Daily Field Ops' },
    };
    assert.equal(getNavLabelOverride('students', 'school', 'th', 'ทะเบียนนักเรียน', 'admin', customLabels), 'รายชื่อผู้รับบริการ');
    assert.equal(getNavLabelOverride('students', 'company', 'en', 'Employee Directory', 'admin', customLabels), 'Member Roster');
    assert.equal(getNavLabelOverride('courses', 'company', 'th', 'รายวิชา', 'admin', customLabels), 'โครงการ & หลักสูตรอบรม');
    assert.equal(getCategoryLabelOverride('daily_work', 'school', 'th', 'งานประจำวัน', customLabels), 'งานหน้างานประจำวัน');
    assert.equal(getCategoryLabelOverride('daily_work', 'government', 'en', 'Daily Operations', customLabels), 'Daily Field Ops');
  });

  it('ensures zero school-only jargon leaks into company or government terminology and theme groups', () => {
    const forbiddenSchoolTerms = ['นักเรียน', 'ผู้ปกครอง', 'สพฐ.', 'หน้าเสาธง', 'ปพ.', 'คุณครู', 'โรงเรียน'];
    const inspectedTabs = [
      'dashboard',
      'students',
      'teachers',
      'courses',
      'timetable',
      'attendance',
      'gradebook',
      'homework',
      'announcements',
      'parent_chat',
      'hr_payroll',
      'school_operations',
      'obec_executive_dashboard',
    ] as const;

    for (const orgType of VALID_ORGANIZATION_TYPES) {
      for (const lang of ['th', 'en'] as const) {
        const terms = getOrgTerms(orgType, lang);
        assert.ok(terms.orgUnit.trim().length > 0);
        assert.ok(terms.member.trim().length > 0);
        assert.ok(terms.leader.trim().length > 0);
        assert.ok(terms.registerAction.trim().length > 0);

        for (const role of ['admin', 'teacher', 'student', 'parent'] as const) {
          const detail = getRoleDetailMeta(role, orgType, lang);
          assert.ok(detail.label.trim().length > 0);
          assert.ok(detail.description.trim().length > 0);
        }
      }
    }

    for (const orgType of ['company', 'government'] as const) {
      const termsTh = getOrgTerms(orgType, 'th');
      const allStrings: string[] = [
        termsTh.orgUnit,
        termsTh.orgPlural,
        termsTh.orgCodeLabel,
        termsTh.member,
        termsTh.memberPlural,
        termsTh.memberIdLabel,
        termsTh.leader,
        termsTh.leaderPlural,
        termsTh.homeroomLeader,
        termsTh.group,
        termsTh.groupSub,
        termsTh.periodUnit,
        termsTh.course,
        termsTh.evaluation,
        termsTh.evaluationDoc,
        termsTh.task,
        termsTh.guardian,
        termsTh.attendanceTitle,
        termsTh.idCardTitle,
        termsTh.billingTitle,
        termsTh.operationsTitle,
        termsTh.lmsTitle,
        termsTh.examHubTitle,
        termsTh.careTitle,
        termsTh.infirmaryTitle,
        termsTh.portfolioTitle,
        termsTh.consentDocTitle,
        termsTh.portalTitle,
        termsTh.earlyWarningTitle,
        termsTh.admissionsTitle,
        termsTh.registerAction,
        termsTh.registerHeading,
        termsTh.orgNameLabel,
        termsTh.adminLabel,
        ...Object.values(termsTh.roleLabels),
        ...Object.values(termsTh.roleDescriptions),
        ...termsTh.heroPoints,
        getModuleGroupMeta('gradebook', orgType).labelTh,
        getModuleGroupMeta('attendance', orgType).labelTh,
        getModuleGroupMeta('students', orgType).labelTh,
        getCategoryGroupMeta('daily_work', orgType).labelTh,
        ...inspectedTabs.map((tab) => getNavLabelOverride(tab, orgType, 'th', tab)),
      ];

      for (const value of allStrings) {
        for (const forbidden of forbiddenSchoolTerms) {
          assert.equal(
            value.includes(forbidden),
            false,
            `Unexpected school-only term "${forbidden}" found in "${value}" for orgType="${orgType}"`
          );
        }
      }
    }
  });
});
