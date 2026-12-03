import type { NavTab } from '../components/layout/Sidebar';
import type { MobileTab } from '../features/mobile-shell/types';
import type { UserRole } from '../types';

export const getMobileTabForNavTab = (tab: NavTab, currentRole: UserRole): MobileTab | null => {
  switch (tab) {
    case 'dashboard':
      return 'home';
    case 'super_admin_console':
      return currentRole === 'super_admin' ? 'super_schools' : null;
    case 'executive_monitor':
      return currentRole === 'parent' || currentRole === 'student' ? null : 'executive';
    case 'realtime_daily':
      return currentRole === 'teacher' || currentRole === 'admin' ? 'school_monitor' : null;
    case 'mobile_checkin':
      return currentRole === 'parent' ? 'attendance_history' : 'checkin';
    case 'gradebook':
      return currentRole === 'student' || currentRole === 'parent' ? 'student_grades' : 'gradebook';
    case 'portfolio':
      return 'portfolio';
    case 'career_quest':
      return currentRole === 'parent' ? null : 'career_quest';
    case 'timetable':
      return 'timetable';
    case 'games':
      return currentRole === 'parent' ? null : 'games';
    case 'homework':
      return 'homework';
    case 'announcements':
      return 'announcements';
    case 'behavior_sdq':
      return currentRole === 'parent' || currentRole === 'student' ? null : 'behavior_sdq';
    case 'infirmary':
      return currentRole === 'parent' || currentRole === 'student' ? null : 'infirmary';
    default:
      return null;
  }
};
