import { z } from 'zod';

/**
 * Validates the standard Thai 13-digit citizen ID including the MOD-11 check digit.
 */
export function validateThaiNationalIdChecksum(raw: string): boolean {
  const digits = String(raw || '').replace(/[\s-]/g, '');
  if (!/^\d{13}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += Number(digits[i]) * (13 - i);
  }
  const checkDigit = (11 - (sum % 11)) % 10;
  return checkDigit === Number(digits[12]);
}

const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .default('')
  .refine((val) => !val || /^[0-9+\-\s()]{8,20}$/.test(val), {
    message: 'เบอร์โทรศัพท์ควรมีตัวเลข 8-20 หลัก',
  });

const optionalEmailSchema = z
  .string()
  .trim()
  .optional()
  .default('')
  .refine((val) => !val || z.string().email().safeParse(val).success, {
    message: 'รูปแบบอีเมลไม่ถูกต้อง',
  });

export const studentFormSchema = z.object({
  studentIdNumber: z
    .string()
    .trim()
    .min(2, 'กรุณากรอกรหัสนักเรียนอย่างน้อย 2 ตัวอักษร')
    .max(32, 'รหัสนักเรียนยาวเกิน 32 ตัวอักษร'),
  nationalId: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine(
      (val) => {
        if (!val) return true;
        const clean = val.replace(/[\s-]/g, '');
        return /^\d{13}$/.test(clean) && validateThaiNationalIdChecksum(clean);
      },
      { message: 'เลขประจำตัวประชาชนต้องเป็นตัวเลข 13 หลักและถูกต้องตามหลักตรวจสอบ' },
    ),
  firstNameTh: z.string().trim().min(1, 'กรุณากรอกชื่อ (ภาษาไทย)').max(120),
  lastNameTh: z.string().trim().min(1, 'กรุณากรอกนามสกุล (ภาษาไทย)').max(120),
  firstNameEn: z.string().trim().max(120).optional().default(''),
  lastNameEn: z.string().trim().max(120).optional().default(''),
  gradeLevel: z.string().trim().min(1, 'กรุณาเลือกระดับชั้น'),
  room: z.string().trim().min(1, 'กรุณาระบุห้องเรียน').max(40),
  gpa: z.coerce
    .number()
    .min(0, 'เกรดเฉลี่ยต้องอยู่ระหว่าง 0.00 - 4.00')
    .max(4, 'เกรดเฉลี่ยต้องอยู่ระหว่าง 0.00 - 4.00')
    .optional()
    .default(0),
  guardianPhone: optionalPhoneSchema,
  guardianEmail: optionalEmailSchema,
});

export const teacherFormSchema = z.object({
  teacherIdNumber: z.string().trim().min(2, 'กรุณากรอกรหัสบุคลากร').max(32),
  fullNameTh: z.string().trim().min(2, 'กรุณากรอกชื่อ-นามสกุล (ไทย)').max(140),
  fullNameEn: z.string().trim().max(140).optional().default(''),
  department: z.string().trim().min(1, 'กรุณาระบุกลุ่มสาระ/ฝ่าย').max(100),
  email: optionalEmailSchema,
  phone: optionalPhoneSchema,
});

export const gradeScoresSchema = z
  .object({
    midtermScore: z.coerce.number().finite().min(0, 'คะแนนกลางภาคต้องไม่ติดลบ').max(100, 'คะแนนกลางภาคต้องไม่เกิน 100'),
    finalScore: z.coerce.number().finite().min(0, 'คะแนนปลายภาคต้องไม่ติดลบ').max(100, 'คะแนนปลายภาคต้องไม่เกิน 100'),
    assignmentScore: z.coerce.number().finite().min(0, 'คะแนนเก็บ/ชิ้นงานต้องไม่ติดลบ').max(100, 'คะแนนเก็บ/ชิ้นงานต้องไม่เกิน 100'),
    quizScore: z.coerce.number().finite().min(0, 'คะแนนทดสอบย่อยต้องไม่ติดลบ').max(100, 'คะแนนทดสอบย่อยต้องไม่เกิน 100'),
  })
  .refine(
    (data) => data.midtermScore + data.finalScore + data.assignmentScore + data.quizScore <= 100,
    {
      message: 'ผลรวมคะแนนทั้ง 4 ช่องต้องไม่เกิน 100 คะแนน',
      path: ['totalScore'],
    },
  );

export const attendanceRecordSchema = z.object({
  studentId: z.string().trim().min(1, 'กรุณาระบุรหัสนักเรียน/บุคลากร'),
  status: z.enum(['present', 'late', 'absent', 'leave', 'sick']),
  remarks: z.string().trim().max(300, 'หมายเหตุยาวเกิน 300 ตัวอักษร').optional().default(''),
});

export interface SchemaValidationResult<T> {
  success: boolean;
  data?: T;
  errors: Record<string, string>;
  firstError?: string;
}

export function validateWithSchema<T extends z.ZodTypeAny>(
  schema: T,
  input: unknown,
): SchemaValidationResult<z.infer<T>> {
  const parsed = schema.safeParse(input);
  if (parsed.success) {
    return { success: true, data: parsed.data, errors: {} };
  }
  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path.join('.') || '_form';
    if (!errors[key]) {
      errors[key] = issue.message;
    }
  }
  const firstError = parsed.error.issues[0]?.message || 'ข้อมูลไม่ถูกต้องตามรูปแบบที่กำหนด';
  return { success: false, errors, firstError };
}
