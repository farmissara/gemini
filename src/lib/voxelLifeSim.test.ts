import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AttendanceRecord, Student } from '../types';
import {
  createStarterSchoolLandBlocks,
  createStudentLifeSimAgents,
  deriveCheckedInStudentProfiles,
  extractVoxelStructureWaypoints,
  placeSchoolLandBlock,
  removeSchoolLandBlock,
  stampSchoolLandStructure,
  stepStudentLifeSimAgents,
} from './voxelLifeSim';

const SAMPLE_STUDENTS: Student[] = [
  {
    id: 'stu-1',
    studentIdNumber: '66001',
    firstNameTh: 'ธนภัทร',
    lastNameTh: 'วัฒนากูล',
    firstNameEn: 'Thanaphat',
    lastNameEn: 'Wattanakul',
    gender: 'male',
    dateOfBirth: '2010-05-12',
    gradeLevel: 'ม.4',
    room: '401',
    status: 'active',
    avatarUrl: '',
    gpa: 3.65,
    guardianName: 'ผู้ปกครอง 1',
    guardianRelation: 'บิดา',
    guardianPhone: '0811111111',
    guardianEmail: 'g1@example.com',
    enrolledDate: '2026-05-01',
  },
  {
    id: 'stu-2',
    studentIdNumber: '66002',
    firstNameTh: 'พิมพ์ชนก',
    lastNameTh: 'สุวรรณเมธา',
    firstNameEn: 'Pimchanok',
    lastNameEn: 'Suwannametha',
    gender: 'female',
    dateOfBirth: '2010-07-19',
    gradeLevel: 'ม.4',
    room: '401',
    status: 'active',
    avatarUrl: '',
    gpa: 3.9,
    guardianName: 'ผู้ปกครอง 2',
    guardianRelation: 'มารดา',
    guardianPhone: '0822222222',
    guardianEmail: 'g2@example.com',
    enrolledDate: '2026-05-01',
  },
  {
    id: 'stu-3',
    studentIdNumber: '66003',
    firstNameTh: 'กิตติภพ',
    lastNameTh: 'ใจดี',
    firstNameEn: 'Kittiphop',
    lastNameEn: 'Jaidee',
    gender: 'male',
    dateOfBirth: '2010-09-02',
    gradeLevel: 'ม.4',
    room: '402',
    status: 'active',
    avatarUrl: '',
    gpa: 3.1,
    guardianName: 'ผู้ปกครอง 3',
    guardianRelation: 'มารดา',
    guardianPhone: '0833333333',
    guardianEmail: 'g3@example.com',
    enrolledDate: '2026-05-01',
  },
];

describe('voxelLifeSim — checked-in student avatars & school land block builder', () => {
  it('filters checked-in students accurately and excludes absent or checked-out students', () => {
    const today = '2026-11-29';
    const attendance: AttendanceRecord[] = [
      {
        id: 'att-1',
        studentId: 'stu-1',
        userType: 'student',
        recordType: 'check_in',
        date: today,
        time: '07:40:00',
        status: 'present',
        checkinMethod: 'qr_scanner',
      },
      {
        id: 'att-2',
        studentId: 'stu-2',
        userType: 'student',
        recordType: 'check_in',
        date: today,
        time: '07:45:00',
        status: 'late',
        checkinMethod: 'selfie_geofence',
      },
      // stu-2 later checked out -> should not appear as active on campus
      {
        id: 'att-2-out',
        studentId: 'stu-2',
        userType: 'student',
        recordType: 'check_out',
        date: today,
        time: '15:30:00',
        status: 'present',
        checkinMethod: 'qr_scanner',
      },
      {
        id: 'att-3',
        studentId: 'stu-3',
        userType: 'student',
        recordType: 'check_in',
        date: today,
        time: '08:00:00',
        status: 'absent',
        checkinMethod: 'manual',
      },
    ];

    const profiles = deriveCheckedInStudentProfiles(SAMPLE_STUDENTS, attendance, {
      todayDates: [today],
    });
    assert.equal(profiles.length, 1);
    assert.equal(profiles[0].studentId, 'stu-1');
    assert.equal(profiles[0].status, 'present');
  });

  it('moves checked-in student avatars between buildings and triggers animations on arrival', () => {
    const waypoints = [
      { id: 'lib', nameTh: 'หอสมุด', x: 0, z: 0, preferredAnimation: 'read' as const },
      { id: 'garden', nameTh: 'สวน', x: 4, z: 0, preferredAnimation: 'garden' as const },
    ];
    const profiles = [
      {
        studentId: 'stu-1',
        nameTh: 'ธนภัทร วัฒนากูล',
        shortNameTh: 'ธนภัทร',
        room: 'ม.4 401',
        status: 'present' as const,
        checkinTime: '07:40:00',
        outfitColor: '#2563eb',
        hairColor: '#1e293b',
      },
    ];
    const agents = createStudentLifeSimAgents(profiles, waypoints);
    assert.equal(agents.length, 1);
    assert.equal(agents[0].state, 'walking');
    assert.equal(agents[0].animation, 'walk');

    // Advance simulation until arrival at garden
    for (let s = 0; s < 40; s++) {
      stepStudentLifeSimAgents(agents, waypoints, 0.1);
    }
    assert.equal(agents[0].state, 'performing');
    assert.equal(agents[0].animation, 'garden');

    // Advance past stayTimer so avatar starts walking to the next building, then arrives
    let resumedWalking = false;
    for (let s = 0; s < 35; s++) {
      stepStudentLifeSimAgents(agents, waypoints, 0.1);
      if (agents[0].state === 'walking') {
        resumedWalking = true;
        break;
      }
    }
    assert.equal(resumedWalking, true);
    assert.equal(agents[0].animation, 'walk');

    for (let s = 0; s < 40; s++) {
      stepStudentLifeSimAgents(agents, waypoints, 0.1);
    }
    assert.equal(agents[0].state, 'performing');
    assert.equal(agents[0].animation, 'read');
  });

  it('supports placing, stacking, removing, stamping structures, and extracting waypoints on School Land', () => {
    let blocks = createStarterSchoolLandBlocks();
    const initialCount = blocks.length;
    assert.ok(initialCount > 10);

    // Place valid block in empty cell (0, 0, 0)
    const placeRes = placeSchoolLandBlock(blocks, 0, 0, 0, 'wood', {
      name: 'ครูสมศรี',
      role: 'teacher',
    });
    assert.equal(placeRes.ok, true);
    blocks = placeRes.blocks;
    assert.equal(blocks.length, initialCount + 1);

    // Stack block on top (0, 1, 0)
    const stackRes = placeSchoolLandBlock(blocks, 0, 1, 0, 'lantern');
    assert.equal(stackRes.ok, true);
    blocks = stackRes.blocks;

    // Reject duplicate occupancy
    const dupRes = placeSchoolLandBlock(blocks, 0, 1, 0, 'brick');
    assert.equal(dupRes.ok, false);

    // Reject out-of-bounds
    const oobRes = placeSchoolLandBlock(blocks, 16, 0, 0, 'brick');
    assert.equal(oobRes.ok, false);

    // Stamp a structure in open corner (12, 12)
    const stampRes = stampSchoolLandStructure(blocks, 12, 12, 'garden_bed');
    assert.equal(stampRes.ok, true);
    assert.ok(stampRes.addedCount > 0);
    blocks = stampRes.blocks;

    const waypoints = extractVoxelStructureWaypoints(blocks);
    assert.ok(waypoints.length >= 3);

    // Remove stacked lantern block
    const remRes = removeSchoolLandBlock(blocks, 0, 1, 0);
    assert.equal(remRes.ok, true);
  });
});
