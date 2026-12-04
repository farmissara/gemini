import { expect, test, type Page } from '@playwright/test';

type TestRole = 'admin' | 'teacher' | 'student' | 'parent';

async function installRoleSessionStubs(page: Page, role: TestRole) {
  const userIdByRole: Record<TestRole, string> = {
    admin: 'user-admin-001',
    teacher: 'user-teacher-001',
    student: 'user-student-001',
    parent: 'user-parent-001',
  };

  const nameByRole: Record<TestRole, string> = {
    admin: 'ผอ.สมชาย บริหารดี',
    teacher: 'ครูสมศรี ใจดี',
    student: 'ด.ช.ต้นกล้า รักเรียน',
    parent: 'คุณแม่มาลี รักเรียน',
  };

  const userId = userIdByRole[role];
  const fullName = nameByRole[role];
  const email = `${role}@test-school.ac.th`;

  const schoolRow = {
    id: 'school-e2e-1',
    school_code: 'E2E001',
    name_th: 'โรงเรียนสาธิต E2E',
    name_en: 'E2E Demonstration School',
    province: 'กรุงเทพมหานคร',
    district: 'ปทุมวัน',
    status: 'approved',
    package_level: 'level_4',
    academic_year: '2569',
    semester: '1',
    is_demo: false,
  };

  const studentRow = {
    id: 'stu-e2e-1',
    school_id: 'school-e2e-1',
    student_id_number: '69001',
    prefix_th: 'ด.ช.',
    first_name_th: 'ต้นกล้า',
    last_name_th: 'รักเรียน',
    grade_level: 'ป.4',
    classroom: '1',
    gender: 'male',
    status: 'active',
  };

  const teacherRow = {
    id: 'tch-e2e-1',
    school_id: 'school-e2e-1',
    teacher_code: 'T6901',
    prefix_th: 'นางสาว',
    first_name_th: 'สมศรี',
    last_name_th: 'ใจดี',
    subject_group: 'คณิตศาสตร์',
    homeroom_class: 'ป.4/1',
    status: 'active',
  };

  const userProfile = {
    id: userId,
    school_id: 'school-e2e-1',
    email,
    role,
    status: 'active',
    full_name: fullName,
    display_name: fullName,
    linked_student_id: role === 'student' || role === 'parent' ? 'stu-e2e-1' : null,
    teacher_id: role === 'teacher' ? 'tch-e2e-1' : null,
  };

  await page.route('**/auth/v1/**', async (route) => {
    const url = route.request().url();
    if (url.includes('/token') || url.includes('/user')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: `e2e-jwt-${role}`,
          token_type: 'bearer',
          expires_in: 3600,
          refresh_token: `e2e-refresh-${role}`,
          user: {
            id: userId,
            email,
            aud: 'authenticated',
            role: 'authenticated',
            user_metadata: { full_name: fullName, role },
          },
        }),
      });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });

  await page.route('**/rest/v1/**', async (route) => {
    const url = route.request().url();
    if (url.includes('user_profiles')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([userProfile]),
      });
    }
    if (url.includes('/schools')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([schoolRow]),
      });
    }
    if (url.includes('/students')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([studentRow]),
      });
    }
    if (url.includes('/teachers')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([teacherRow]),
      });
    }
    if (url.includes('parent_student_links')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ parent_user_id: userId, student_id: 'stu-e2e-1', school_id: 'school-e2e-1' }]),
      });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });

  await page.route('**/api/parent-chat/**', async (route) => {
    const url = route.request().url();
    if (url.includes('/workspace')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, officeHours: [], threads: [], messagesByThread: {} }),
      });
    }
    if (url.includes('/appointments')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, appointments: [] }),
      });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });

  await page.route('**/api/kiosk/**', async (route) => {
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true, devices: [], events: [] }),
    });
  });

  // Perform sign-in through AuthScreen
  await page.goto('/');
  await page.locator('input[type="email"]').first().fill(email);
  await page.locator('input[type="password"]').first().fill('Password123!');
  await page.locator('form button[type="submit"]').first().click();
}

test.describe('Post-Login Role Flows (Admin / Teacher / Student / Parent)', () => {
  test('Admin: signs in, opens Tuition Billing + e-Receipt & Gate Kiosk Bridge', async ({ page }) => {
    await installRoleSessionStubs(page, 'admin');

    await expect(page.getByText(/ผอ\.สมชาย|โรงเรียนสาธิต E2E/i).first()).toBeVisible({ timeout: 10000 });

    // Open Tuition Billing via sidebar/navigation
    const tuitionNav = page.getByRole('button', { name: /ค่าเทอม|Tuition Billing/i }).first();
    await expect(tuitionNav).toBeVisible();
    await tuitionNav.click();
    await expect(page.getByText(/ระบบจัดเก็บค่าเทอม|e-Receipt/i).first()).toBeVisible();

    // Open Attendance -> Gate Kiosk Bridge (Admin only)
    const attendanceNav = page.getByRole('button', { name: /เช็คชื่อ|Check-in/i }).first();
    await attendanceNav.click();
    const kioskTab = page.getByRole('button', { name: /Gate Kiosk|เครื่องสแกน Gate Kiosk/i }).first();
    await expect(kioskTab).toBeVisible();
    await kioskTab.click();
    await expect(page.getByText(/USB-HID|RFID/i).first()).toBeVisible();
  });

  test('Teacher: signs in, accesses Gradebook & Parent Chat while Tuition Admin stays hidden', async ({ page }) => {
    await installRoleSessionStubs(page, 'teacher');

    await expect(page.getByText(/ครูสมศรี|โรงเรียนสาธิต E2E/i).first()).toBeVisible({ timeout: 10000 });

    // Teacher should see Parent Chat
    const chatNav = page.getByRole('button', { name: /แชทครู–ผู้ปกครอง|Parent Chat/i }).first();
    await expect(chatNav).toBeVisible();
    await chatNav.click();
    await expect(page.getByText(/เวลาทำการครู|Office Hours/i).first()).toBeVisible();

    // Teacher should NOT have Admin Tuition Billing management tab in sidebar
    await expect(page.getByRole('button', { name: /ค่าเทอม & ใบเสร็จ e-Receipt/i })).toHaveCount(0);
  });

  test('Student: signs in and sees student portal only without staff billing/chat tools', async ({ page }) => {
    await installRoleSessionStubs(page, 'student');

    await expect(page.getByText(/ต้นกล้า|รักเรียน/i).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: /ค่าเทอม & ใบเสร็จ e-Receipt/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /แชทครู–ผู้ปกครอง/i })).toHaveCount(0);
  });

  test('Parent: signs in into Parent Portal, opens Tuition PromptPay & Teacher Chat tabs', async ({ page }) => {
    await installRoleSessionStubs(page, 'parent');

    await expect(page.getByText(/ต้นกล้า|ผู้ปกครอง/i).first()).toBeVisible({ timeout: 10000 });

    const tuitionTab = page.getByRole('button', { name: /ค่าเทอม & ใบเสร็จ/i }).first();
    await expect(tuitionTab).toBeVisible();
    await tuitionTab.click();
    await expect(page.getByText(/ยอดค้างชำระ|ใบแจ้งหนี้ค่าเทอม/i).first()).toBeVisible();

    const chatTab = page.getByRole('button', { name: /ติดต่อครู & นัดหมาย/i }).first();
    await expect(chatTab).toBeVisible();
    await chatTab.click();
    await expect(page.getByText(/เวลาติดต่อ|นัดหมาย/i).first()).toBeVisible();
  });
});
