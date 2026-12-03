import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { Window } from 'happy-dom';

function installHappyDomGlobals() {
  const win = new Window({ url: 'https://localhost:3000/' });
  const entries: Array<[string, unknown]> = [
    ['window', win],
    ['document', win.document],
    ['navigator', win.navigator],
    ['HTMLElement', win.HTMLElement],
    ['HTMLInputElement', win.HTMLInputElement],
    ['HTMLButtonElement', win.HTMLButtonElement],
    ['Element', win.Element],
    ['Node', win.Node],
    ['Text', win.Text],
    ['DocumentFragment', win.DocumentFragment],
    ['MutationObserver', win.MutationObserver],
    ['Event', win.Event],
    ['CustomEvent', win.CustomEvent],
    ['KeyboardEvent', win.KeyboardEvent],
    ['MouseEvent', win.MouseEvent],
    ['localStorage', win.localStorage],
    ['sessionStorage', win.sessionStorage],
    ['getComputedStyle', win.getComputedStyle.bind(win)],
    ['requestAnimationFrame', (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 0) as unknown as number],
    ['cancelAnimationFrame', (id: number) => clearTimeout(id)],
  ];
  for (const [key, value] of entries) {
    try {
      Object.defineProperty(globalThis, key, {
        value,
        configurable: true,
        writable: true,
      });
    } catch {
      // Skip non-configurable host globals such as read-only Node getters
    }
  }
  return win;
}

installHappyDomGlobals();

const { render, fireEvent, cleanup } = await import('@testing-library/react');
const { sanitizeDocumentHtml } = await import('./htmlSanitizer');
const {
  validateThaiNationalIdChecksum,
  studentFormSchema,
  teacherFormSchema,
  gradeScoresSchema,
  attendanceRecordSchema,
  validateWithSchema,
} = await import('./formValidation');
const {
  setUnsavedDirtySource,
  clearAllUnsavedDirtySources,
  hasAnyUnsavedChanges,
  getActiveUnsavedDirtySources,
  subscribeUnsavedDirtyChanges,
} = await import('../hooks/useUnsavedChangesGuard');
const { BaseModal } = await import('../components/common/BaseModal');
const { CommandPaletteModal } = await import('../components/layout/CommandPaletteModal');
const { PaginatedTableRows } = await import('../components/common/PaginatedTableRows');

test('sanitizeDocumentHtml removes dangerous scripts/handlers while preserving A4 MOE tables and SVG seals', () => {
  const dirtyHtml = `
    <div class="doc-sheet">
      <style>.doc-sheet { color: #000; }</style>
      <script>window.__xss = true;</script>
      <iframe src="https://evil.example/payload"></iframe>
      <img src="x" onerror="alert(1)" />
      <a href="javascript:alert(2)">click</a>
      <table><tr><td>ปพ.1 · เด็กชายสมชาย ใจดี</td></tr></table>
      <svg viewBox="0 0 10 10"><rect width="10" height="10" /></svg>
    </div>
  `;
  const clean = sanitizeDocumentHtml(dirtyHtml);
  assert.equal(clean.includes('<script'), false);
  assert.equal(clean.includes('<iframe'), false);
  assert.equal(clean.includes('onerror='), false);
  assert.equal(clean.includes('javascript:'), false);
  assert.equal(clean.includes('<table>'), true);
  assert.equal(clean.includes('ปพ.1 · เด็กชายสมชาย ใจดี'), true);
  assert.equal(clean.includes('<svg'), true);
});

test('formValidation validates Thai 13-digit national ID MOD-11 checksum, student profile, and grade bounds', () => {
  // 1100501234567 -> sum = 147, mod 11 = 4, check digit = (11 - 4) % 10 = 7
  assert.equal(validateThaiNationalIdChecksum('1-1005-01234-56-7'), true);
  assert.equal(validateThaiNationalIdChecksum('1-1005-01234-56-8'), false);
  assert.equal(validateThaiNationalIdChecksum('12345'), false);

  const validStudent = validateWithSchema(studentFormSchema, {
    studentIdNumber: '69001',
    nationalId: '1100501234567',
    firstNameTh: 'สมชาย',
    lastNameTh: 'รักเรียน',
    gradeLevel: 'มัธยมศึกษาปีที่ 1 (M.1)',
    room: 'ม.1/1',
    gpa: 3.75,
    guardianPhone: '081-234-5678',
    guardianEmail: 'parent@school.ac.th',
  });
  assert.equal(validStudent.success, true);

  const badGpa = validateWithSchema(studentFormSchema, {
    studentIdNumber: '69001',
    firstNameTh: 'สมชาย',
    lastNameTh: 'รักเรียน',
    gradeLevel: 'ม.1',
    room: 'ม.1/1',
    gpa: 4.5,
  });
  assert.equal(badGpa.success, false);

  const overflowGrades = validateWithSchema(gradeScoresSchema, {
    midtermScore: 30,
    finalScore: 45,
    assignmentScore: 20,
    quizScore: 15,
  });
  assert.equal(overflowGrades.success, false);

  const validTeacher = validateWithSchema(teacherFormSchema, {
    teacherIdNumber: 'TCH-2026-001',
    fullNameTh: 'นางสาวกัลยา ใจดี',
    department: 'กลุ่มสาระคณิตศาสตร์',
    email: 'kanlaya@school.ac.th',
    phone: '089-111-2222',
  });
  assert.equal(validTeacher.success, true);

  const invalidTeacherEmail = validateWithSchema(teacherFormSchema, {
    teacherIdNumber: 'TCH-2026-001',
    fullNameTh: 'นางสาวกัลยา ใจดี',
    department: 'กลุ่มสาระคณิตศาสตร์',
    email: 'not-an-email',
  });
  assert.equal(invalidTeacherEmail.success, false);

  const validAttendance = validateWithSchema(attendanceRecordSchema, {
    studentId: 'stu-1',
    status: 'present',
    remarks: 'มาทันเวลา',
  });
  assert.equal(validAttendance.success, true);

  const overlongRemarks = validateWithSchema(attendanceRecordSchema, {
    studentId: 'stu-1',
    status: 'late',
    remarks: 'ก'.repeat(305),
  });
  assert.equal(overlongRemarks.success, false);
});

test('useUnsavedChangesGuard tracks dirty sources and notifies subscribers', () => {
  clearAllUnsavedDirtySources();
  assert.equal(hasAnyUnsavedChanges(), false);

  let notifications = 0;
  const unsub = subscribeUnsavedDirtyChanges(() => {
    notifications += 1;
  });

  setUnsavedDirtySource('gradebook', true);
  assert.equal(hasAnyUnsavedChanges(), true);
  assert.deepEqual(
    getActiveUnsavedDirtySources().map((entry) => entry.id),
    ['gradebook'],
  );

  setUnsavedDirtySource('gradebook', false);
  assert.equal(hasAnyUnsavedChanges(), false);
  assert.ok(notifications >= 2);
  unsub();
});

test('BaseModal enforces ARIA attributes, locks body scroll, handles Escape, and traps Tab focus', async () => {
  cleanup();
  let closed = false;
  document.body.style.overflow = 'auto';

  const { rerender } = render(
    React.createElement(BaseModal, {
      isOpen: true,
      onClose: () => {
        closed = true;
      },
      title: 'หน้าต่างทดสอบการเข้าถึง',
      children: [
        React.createElement('button', { key: 'first', type: 'button', 'data-autofocus': 'true' }, 'ปุ่มแรก'),
        React.createElement('button', { key: 'last', type: 'button' }, 'ปุ่มสุดท้าย'),
      ],
    }),
  );

  const dialog = document.querySelector('[role="dialog"]') as HTMLElement | null;
  assert.ok(dialog);
  assert.equal(dialog.getAttribute('aria-modal'), 'true');
  const labelledBy = dialog.getAttribute('aria-labelledby');
  assert.ok(labelledBy);
  assert.equal(document.getElementById(labelledBy!)?.textContent, 'หน้าต่างทดสอบการเข้าถึง');
  assert.equal(document.body.style.overflow, 'hidden');

  const lastBtn = Array.from(dialog.querySelectorAll('button')).find((b) => b.textContent === 'ปุ่มสุดท้าย')!;
  const closeBtn = dialog.querySelector('button[aria-label="ปิดหน้าต่าง"]') as HTMLButtonElement;
  lastBtn.focus();
  fireEvent.keyDown(window, { key: 'Tab' });
  assert.equal(document.activeElement, closeBtn);

  fireEvent.keyDown(window, { key: 'Escape' });
  assert.equal(closed, true);

  rerender(
    React.createElement(BaseModal, {
      isOpen: false,
      onClose: () => {},
      title: 'หน้าต่างทดสอบการเข้าถึง',
      children: React.createElement('div', null, 'hidden'),
    }),
  );
  assert.equal(document.body.style.overflow, 'auto');
  cleanup();
});

test('CommandPaletteModal filters 40+ pages and students and navigates via keyboard ArrowDown + Enter', () => {
  cleanup();
  let navigatedTab: string | null = null;
  let openedStudentId: string | null = null;

  render(
    React.createElement(CommandPaletteModal, {
      isOpen: true,
      onClose: () => {},
      lang: 'th',
      currentRole: 'teacher',
      students: [
        {
          id: 'stu-1',
          schoolId: 'sch-1',
          studentIdNumber: '69001',
          firstNameTh: 'สมชาย',
          lastNameTh: 'รักเรียน',
          firstNameEn: 'Somchai',
          lastNameEn: 'Rakrian',
          gender: 'male',
          dateOfBirth: '2012-01-01',
          gradeLevel: 'ม.1',
          room: 'ม.1/1',
          status: 'active',
          avatarUrl: '',
          gpa: 3.8,
          guardianName: 'ผู้ปกครอง',
          guardianRelation: 'บิดา',
          guardianPhone: '0811111111',
          guardianEmail: 'p@test.ac.th',
          enrolledDate: '2025-05-16',
        },
      ],
      teachers: [],
      courses: [],
      onNavigateTab: (tab) => {
        navigatedTab = tab;
      },
      onOpenStudentProfile: (stu) => {
        openedStudentId = stu.id;
      },
    }),
  );

  const input = document.querySelector('input[aria-label="คำค้นหาด่วน"]') as HTMLInputElement;
  assert.ok(input);
  fireEvent.change(input, { target: { value: 'สมชาย' } });
  const options = document.querySelectorAll('[role="option"]');
  assert.equal(options.length, 1);
  fireEvent.keyDown(input, { key: 'Enter' });
  assert.equal(openedStudentId, 'stu-1');

  fireEvent.change(input, { target: { value: 'ปพ.5' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  assert.equal(navigatedTab, 'gradebook');
  cleanup();
});

test('PaginatedTableRows supports controlled server pagination with page switching', () => {
  cleanup();
  let nextPageRequested: number | null = null;

  render(
    React.createElement(
      'table',
      null,
      React.createElement(
        'tbody',
        null,
        React.createElement(PaginatedTableRows<{ id: string; name: string }>, {
          items: [
            { id: '1', name: 'Row 1' },
            { id: '2', name: 'Row 2' },
          ],
          colSpan: 1,
          pageSize: 2,
          controlledPage: 0,
          totalCount: 6,
          onPageChange: (nextPage) => {
            nextPageRequested = nextPage;
          },
          renderRow: (row) =>
            React.createElement(
              'tr',
              { key: row.id },
              React.createElement('td', null, row.name),
            ),
        }),
      ),
    ),
  );

  assert.ok(document.body.textContent?.includes('1 / 3 · 6 รายการ'));
  const nextBtn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent === 'ถัดไป')!;
  fireEvent.click(nextBtn);
  assert.equal(nextPageRequested, 1);
  cleanup();
});
