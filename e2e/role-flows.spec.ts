import { expect, test, type Page, type Route } from '@playwright/test';

type TestRole = 'admin' | 'teacher' | 'student' | 'parent';

async function fulfillPostgrestRows(route: Route, rows: unknown[]) {
  const req = route.request();
  if (req.method() === 'HEAD') {
    return route.fulfill({
      status: 200,
      headers: {
        'content-range': `0-0/${rows.length}`,
      },
      body: '',
    });
  }

  const accept = (req.headers()['accept'] || '').toLowerCase();
  if (accept.includes('application/vnd.pgrst.object+json')) {
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(rows[0] ?? null),
    });
  }

  return route.fulfill({
    status: 200,
    contentType: 'application/json',
    headers: {
      'content-range': rows.length > 0 ? `0-${rows.length - 1}/${rows.length}` : '*/0',
    },
    body: JSON.stringify(rows),
  });
}

async function installRoleSessionStubs(
  page: Page,
  role: TestRole,
  options?: { forceDesktopView?: boolean },
) {
  const emptyImageSourceErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' && message.text().includes('empty string') && message.text().includes('src attribute')) {
      emptyImageSourceErrors.push(message.text());
    }
  });

  const userIdByRole: Record<TestRole, string> = {
    admin: 'user-admin-001',
    teacher: 'user-teacher-001',
    student: 'user-student-001',
    parent: 'user-parent-001',
  };

  const nameThByRole: Record<TestRole, string> = {
    admin: 'ผอ.สมชาย บริหารดี',
    teacher: 'ครูสมศรี ใจดี',
    student: 'ด.ช.ต้นกล้า รักเรียน',
    parent: 'คุณแม่มาลี รักเรียน',
  };

  const nameEnByRole: Record<TestRole, string> = {
    admin: 'Director Somchai',
    teacher: 'Somsri Jaidee',
    student: 'Tonkla Rakrian',
    parent: 'Malee Rakrian',
  };

  const userId = userIdByRole[role];
  const fullNameTh = nameThByRole[role];
  const fullNameEn = nameEnByRole[role];
  const email = `${role}@test-school.ac.th`;
  const forceDesktopView = Boolean(options?.forceDesktopView);

  await page.addInitScript(
    ({ useDesktop }) => {
      window.localStorage.setItem('eduverse_supabase_url', 'https://e2e-mock.supabase.co');
      window.localStorage.setItem('eduverse_supabase_anon_key', 'e2e-mock-anon-key');
      if (useDesktop) {
        window.sessionStorage.setItem('eduverse:device-view-pref', 'desktop');
      }
    },
    { useDesktop: forceDesktopView },
  );

  const schoolRow = {
    id: 'school-e2e-1',
    code: 'E2E001',
    name_th: 'โรงเรียนสาธิต E2E',
    name_en: 'E2E Demonstration School',
    slug: 'e2e-demo',
    type: 'private',
    organization_type: 'school',
    province: 'กรุงเทพมหานคร',
    district: 'ปทุมวัน',
    primary_color: '#1d4ed8',
    students_count: 1,
    teachers_count: 1,
    academic_year: '2569',
    current_semester: '1',
    package_tier: 'level_4',
    ai_student_enabled: true,
    feature_flags: null,
    status: 'active',
    created_at: '2026-01-01T00:00:00.000Z',
  };

  const studentRow = {
    id: 'stu-e2e-1',
    school_id: 'school-e2e-1',
    student_id_number: '69001',
    first_name_en: 'Tonkla',
    last_name_en: 'Rakrian',
    first_name_th: 'ต้นกล้า',
    last_name_th: 'รักเรียน',
    gender: 'male',
    grade_level: 'ป.4',
    room: '1',
    status: 'active',
    avatar_url: '',
    gpa: 3.75,
    guardian_name: 'คุณแม่มาลี รักเรียน',
    guardian_relation: 'มารดา',
    guardian_phone: '0812345678',
    guardian_email: 'parent@test-school.ac.th',
    enrolled_date: '2026-05-01',
  };

  const teacherRow = {
    id: 'tch-e2e-1',
    school_id: 'school-e2e-1',
    teacher_id_number: 'T6901',
    full_name_th: 'ครูสมศรี ใจดี',
    full_name_en: 'Somsri Jaidee',
    gender: 'female',
    email: 'teacher@test-school.ac.th',
    phone: '0890001111',
    avatar_url: '',
    academic_degree: 'ค.บ.',
    major: 'คณิตศาสตร์',
    academic_standing: 'ชำนาญการ',
    position_title: 'ครูผู้สอน',
    department: 'คณิตศาสตร์',
    teacher_license_no: 'TL-6901',
    teaching_subjects: ['คณิตศาสตร์'],
    homeroom_classes: ['ป.4/1'],
    teaching_grades: ['ป.4'],
    is_school_admin: false,
    other_skills: [],
    certifications: [],
    pa_portfolio: [],
  };

  const userProfile = {
    id: userId,
    school_id: 'school-e2e-1',
    student_id: role === 'student' || role === 'parent' ? 'stu-e2e-1' : null,
    role,
    status: 'active',
    full_name_th: fullNameTh,
    full_name_en: fullNameEn,
    avatar_url: '',
    phone: role === 'parent' ? '0812345678' : null,
    must_change_password: false,
    temporary_password_issued_at: null,
    temporary_password_expires_at: null,
  };

  const authUser = {
    id: userId,
    email,
    aud: 'authenticated',
    role: 'authenticated',
    email_confirmed_at: '2026-01-01T00:00:00.000Z',
    confirmed_at: '2026-01-01T00:00:00.000Z',
    user_metadata: {
      full_name: fullNameTh,
      full_name_th: fullNameTh,
      role,
    },
    app_metadata: {
      provider: 'email',
      providers: ['email'],
    },
  };

  await page.route('**/auth/v1/**', async (route) => {
    const url = route.request().url();
    if (url.includes('/token')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: `e2e-jwt-${role}`,
          token_type: 'bearer',
          expires_in: 3600,
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          refresh_token: `e2e-refresh-${role}`,
          user: authUser,
        }),
      });
    }
    if (url.includes('/user')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(authUser),
      });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });

  await page.route('**/rest/v1/**', async (route) => {
    const url = route.request().url();

    if (url.includes('/rest/v1/rpc/get_my_operational_role')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(role === 'teacher' ? 'teacher' : 'admin'),
      });
    }
    if (url.includes('/rest/v1/rpc/set_my_operational_role')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(role === 'teacher' ? 'teacher' : 'admin'),
      });
    }
    if (url.includes('/rest/v1/rpc/get_my_role_permissions')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: 'null',
      });
    }
    if (url.includes('/rest/v1/rpc/list_central_exam_packs')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '[]',
      });
    }
    if (url.includes('/rest/v1/rpc/')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
    }

    if (url.includes('/rest/v1/user_profiles')) {
      return fulfillPostgrestRows(route, [userProfile]);
    }
    if (url.includes('/rest/v1/schools')) {
      return fulfillPostgrestRows(route, [schoolRow]);
    }
    if (url.includes('/rest/v1/students')) {
      return fulfillPostgrestRows(route, [studentRow]);
    }
    if (url.includes('/rest/v1/teachers')) {
      return fulfillPostgrestRows(route, [teacherRow]);
    }
    if (url.includes('/rest/v1/parent_student_links')) {
      return fulfillPostgrestRows(route, [
        { id: 'psl-1', profile_id: userId, student_id: 'stu-e2e-1', school_id: 'school-e2e-1' },
      ]);
    }
    return fulfillPostgrestRows(route, []);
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

  await page.route('**/api/school-care/**', async (route) => {
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true, passes: [], remediations: [] }),
    });
  });

  await page.route('**/api/attendance/**', async (route) => {
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true, cleaned: 0 }),
    });
  });

  await page.route('**/api/tuition/**', async (route) => {
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        invoices: [],
        receipts: [],
        feeStructures: [],
      }),
    });
  });

  await page.route('**/api/telemetry/**', async (route) => {
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true }),
    });
  });

  // Perform sign-in through AuthScreen
  await page.goto('/');
  await page.locator('input[type="email"]').first().fill(email);
  await page.locator('input[type="password"]').first().fill('Password123!');
  await page.locator('form button[type="submit"]').first().click();
  return emptyImageSourceErrors;
}

async function clickSidebarNavigation(page: Page, isMobile: boolean, labelPattern: RegExp) {
  if (isMobile) {
    const mobileMenuButton = page.getByRole('button', { name: /เปิดเมนู|Open menu/i }).first();
    if (await mobileMenuButton.isVisible().catch(() => false)) {
      await mobileMenuButton.click();
    }
  }
  const navButton = page.locator('aside.app-sidebar').getByRole('button', { name: labelPattern }).first();
  await expect(navButton).toBeVisible({ timeout: 10000 });
  await navButton.click();
}

async function expectNoEmptyImageSources(page: Page, consoleErrors: string[]) {
  const emptySources = await page.locator('img').evaluateAll((images) =>
    images.filter((image) => image.getAttribute('src') === '').map((image) => image.outerHTML),
  );
  expect(emptySources, `Images with empty src: ${emptySources.join(', ')}`).toEqual([]);
  expect(consoleErrors).toEqual([]);
}

test.describe('Post-Login Role Flows (Admin / Teacher / Student / Parent)', () => {
  test('Admin: signs in, opens Tuition Billing + e-Receipt & Gate Kiosk Bridge', async ({ page, isMobile }) => {
    const emptyImageSourceErrors = await installRoleSessionStubs(page, 'admin', { forceDesktopView: isMobile });

    await expect(
      page.locator('main').getByRole('heading', { name: /ภาพรวมโรงเรียน|School Overview/i }).first(),
    ).toBeVisible({ timeout: 15000 });

    // Open Tuition Billing via sidebar/navigation
    await clickSidebarNavigation(page, isMobile, /ค่าเทอม|Tuition Billing/i);
    await expect(
      page.locator('main').getByRole('heading', { name: /ระบบจัดเก็บค่าเทอม|e-Receipt/i }).first(),
    ).toBeVisible();

    // Open Attendance -> Gate Kiosk Bridge (Admin only)
    await clickSidebarNavigation(page, isMobile, /เช็คชื่อ|Check-in/i);
    const kioskTab = page.getByRole('button', { name: /Gate Kiosk|เครื่องสแกน Gate Kiosk/i }).first();
    await expect(kioskTab).toBeVisible();
    await kioskTab.click();
    await expect(page.locator('main').getByText(/USB-HID|RFID/i).first()).toBeVisible();
    await expectNoEmptyImageSources(page, emptyImageSourceErrors);
  });

  test('Teacher: signs in, accesses Gradebook & Parent Chat while Tuition Admin stays hidden', async ({ page, isMobile }) => {
    const emptyImageSourceErrors = await installRoleSessionStubs(page, 'teacher', { forceDesktopView: isMobile });

    await expect(
      page.locator('main').getByRole('heading', { name: /โต๊ะทำงานครู|Teacher's Desk/i }).first(),
    ).toBeVisible({ timeout: 15000 });

    // Teacher should see Parent Chat
    await clickSidebarNavigation(page, isMobile, /แชทครู–ผู้ปกครอง|Parent Chat/i);
    await expect(
      page.locator('main').getByRole('button', { name: /เวลาทำการครู|Office Hours/i }).first(),
    ).toBeVisible();

    // Teacher should NOT have Admin Tuition Billing management tab in sidebar
    if (isMobile) {
      const mobileMenuButton = page.getByRole('button', { name: /เปิดเมนู|Open menu/i }).first();
      if (await mobileMenuButton.isVisible().catch(() => false)) {
        await mobileMenuButton.click();
      }
    }
    await expect(page.getByRole('button', { name: /ค่าเทอม & ใบเสร็จ e-Receipt/i })).toHaveCount(0);
    await expectNoEmptyImageSources(page, emptyImageSourceErrors);
  });

  test('Student: signs in and sees student portal only without staff billing/chat tools', async ({ page }) => {
    const emptyImageSourceErrors = await installRoleSessionStubs(page, 'student');

    await expect(page.getByText(/ต้นกล้า|รักเรียน/i).first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: /ค่าเทอม & ใบเสร็จ e-Receipt/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /แชทครู–ผู้ปกครอง/i })).toHaveCount(0);
    await expectNoEmptyImageSources(page, emptyImageSourceErrors);
  });

  test('Parent: signs in into Parent Portal, opens Tuition PromptPay & Teacher Chat tabs', async ({ page, isMobile }) => {
    const emptyImageSourceErrors = await installRoleSessionStubs(page, 'parent', { forceDesktopView: isMobile });

    await expect(page.getByText(/ต้นกล้า|ผู้ปกครอง/i).first()).toBeVisible({ timeout: 15000 });

    const tuitionTab = page.getByRole('button', { name: /ค่าเทอม & ใบเสร็จ/i }).first();
    await expect(tuitionTab).toBeVisible({ timeout: 15000 });
    await tuitionTab.scrollIntoViewIfNeeded();
    await tuitionTab.click();
    await expect(page.getByText(/ยอดค้างชำระ|ใบแจ้งหนี้ค่าเทอม/i).first()).toBeVisible({ timeout: 15000 });

    const chatTab = page.getByRole('button', { name: /ติดต่อครู & นัดหมาย/i }).first();
    await expect(chatTab).toBeVisible({ timeout: 15000 });
    await chatTab.scrollIntoViewIfNeeded();
    await chatTab.click();
    await expect(page.getByText(/เวลาติดต่อ|นัดหมาย/i).first()).toBeVisible({ timeout: 15000 });
    await expectNoEmptyImageSources(page, emptyImageSourceErrors);
  });
});
