import React from 'react';
import {
  ArrowUpRight,
  BarChart3,
  BrainCircuit,
  Camera,
  Flame,
  FlaskConical,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import type { AppLanguage, OrganizationType } from '../../types';
import type { NavTab } from '../../components/layout/Sidebar';
import { getOrgTerms, normalizeOrganizationType } from '../../lib/orgTerminology';

interface DashboardInnovationHubPanelProps {
  lang: AppLanguage;
  organizationType?: OrganizationType;
  canViewEarlyWarning: boolean;
  isModuleEnabled: (tab: NavTab) => boolean;
  innovationPage: number;
  onChangeInnovationPage: (page: number) => void;
  onNavigate: (tab: NavTab) => void;
  onOpenEarlyWarning: () => void;
}

export const DashboardInnovationHubPanel: React.FC<DashboardInnovationHubPanelProps> = ({
  lang,
  organizationType,
  canViewEarlyWarning,
  isModuleEnabled,
  innovationPage,
  onChangeInnovationPage,
  onNavigate,
  onOpenEarlyWarning,
}) => {
  const orgType = normalizeOrganizationType(organizationType);
  const orgTerms = getOrgTerms(orgType, lang);
  const isSchoolOrg = orgType === 'school';
  const hasUnifiedIsland = isModuleEnabled('games');
  const hubItems = [
    {
      id: 'games',
      title: 'LifeTown 3D',
      desc:
        lang === 'th'
          ? 'เมืองจำลองชีวิต 3D ที่มีบ้านของคุณอยู่ใจกลางย่าน ทำฟาร์มหลังบ้าน ทำงานอาชีพ และสร้างเมือง'
          : 'Cozy Voxel 3D city where your home and backyard farm live alongside 16 careers',
      icon: Swords,
      color:
        'bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-200 border-purple-300 dark:border-purple-700',
      badge: 'LifeTown 3D',
      actionLabel: lang === 'th' ? 'เข้าสู่ LifeTown 3D' : 'Enter LifeTown 3D',
    },
    {
      id: 'socratic_tutor',
      title: 'Socratic AI Tutor',
      desc:
        lang === 'th'
          ? 'ผู้ช่วยติวอัจฉริยะที่ใช้หลักตั้งคำถามกระตุ้นกระบวนการคิด'
          : 'Inquiry-based AI learning mentor guiding critical thinking',
      icon: BrainCircuit,
      color: 'bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-200 border-cyan-300 dark:border-cyan-700',
      badge: 'AI Powered',
      actionLabel: lang === 'th' ? 'เริ่มติว' : 'Start Tutoring',
    },
    ...(!hasUnifiedIsland
      ? [
          {
            id: 'study_streak',
            title: 'Study Streak & Quest Pass',
            desc:
              lang === 'th'
                ? 'สะสมแต้มการเข้าเรียนต่อเนื่อง ปลดล็อกสกินการ์ดและเหรียญรางวัล'
                : 'Daily streak challenges, avatar card borders, and rewards',
            icon: Flame,
            color:
              'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700',
            badge: 'Gamified',
            actionLabel: lang === 'th' ? 'ดูเควสต์' : 'View Quests',
          },
          {
            id: 'school_farm',
            title: lang === 'th' ? 'สวนหลังบ้าน LifeTown 3D' : 'LifeTown 3D Backyard',
            desc:
              lang === 'th'
                ? 'ทำฟาร์ม คาเฟ่ และเชื่อมโยงกับบ้านของคุณในเมือง LifeTown 3D โดยตรง'
                : 'Backyard farm & cafe synced directly with your home in LifeTown 3D',
            icon: Sparkles,
            color:
              'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700',
            badge: 'LifeTown 3D',
            actionLabel: lang === 'th' ? 'เข้าสู่เมือง 3D' : 'Enter LifeTown 3D',
          },
          {
            id: 'boss_raid',
            title: 'Co-op Boss Raid',
            desc:
              lang === 'th'
                ? 'รวมพลังตอบโจทย์ความยากระดับบอส ประสานงานพิชิตด่านร่วมกัน'
                : 'Collaborative classroom quiz raid with team boss battles',
            icon: ShieldAlert,
            color: 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-700',
            badge: 'Multiplayer',
            actionLabel: lang === 'th' ? 'เข้าร่วมเรดบอส' : 'Join Boss Raid',
          },
          {
            id: 'subject_labs',
            title: 'Subject Lab Simulation',
            desc:
              lang === 'th'
                ? 'ห้องทดลองวิทยาศาสตร์และฟิสิกส์เสมือนจริง ทดลองผสมสารได้อย่างปลอดภัย'
                : 'Interactive STEM lab simulator with chemistry & optics modules',
            icon: FlaskConical,
            color:
              'bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200 border-indigo-300 dark:border-indigo-700',
            badge: 'Interactive Lab',
            actionLabel: lang === 'th' ? 'เปิดห้องแล็บ' : 'Launch Lab',
          },
          {
            id: 'hall_of_fame',
            title: '3D Hall of Fame',
            desc:
              isSchoolOrg
                ? (lang === 'th'
                    ? 'หอเกียรติยศ 3 มิติ จัดแสดงผลงานยอดเยี่ยมและถ้วยรางวัลโรงเรียน'
                    : 'Immersive 3D gallery honoring top academic and sports achievers')
                : (lang === 'th'
                    ? `หอเกียรติยศ 3 มิติ จัดแสดงผลงานยอดเยี่ยมและรางวัล${orgTerms.orgUnit}`
                    : `Immersive 3D gallery honoring top ${orgTerms.orgUnit.toLowerCase()} achievers`),
            icon: Trophy,
            color:
              'bg-yellow-100 dark:bg-yellow-950 text-yellow-800 dark:text-yellow-200 border-yellow-300 dark:border-yellow-700',
            badge: '3D Gallery',
            actionLabel: lang === 'th' ? 'ชมหอเกียรติยศ' : 'Visit Hall of Fame',
          },
        ]
      : []),
    {
      id: 'realworld_quests',
      title: 'Real-World Snap Quest',
      desc:
        lang === 'th'
          ? 'ถ่ายภาพปรากฏการณ์รอบตัวส่งตรวจด้วยการวิเคราะห์เชิงวิทยาศาสตร์'
          : 'Camera quest assignments linking real life to coursework',
      icon: Camera,
      color:
        'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700',
      badge: 'Hands-on',
      actionLabel: lang === 'th' ? 'ส่งเควสต์ภาพ' : 'Snap Quests',
    },
    {
      id: 'ai_diagnostic',
      title: 'AI Diagnostic Learning',
      desc:
        lang === 'th'
          ? 'ระบบตรวจวินิจฉัยจุดอ่อนรายบุคคล แนะนำเนื้อหาเสริมเฉพาะจุดอย่างแม่นยำ'
          : 'Personalized diagnostic learning paths detecting knowledge gaps',
      icon: BarChart3,
      color: 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-200 border-blue-300 dark:border-blue-700',
      badge: 'Adaptive',
      actionLabel: lang === 'th' ? 'ดูผลวินิจฉัย' : 'View Diagnostics',
    },
    ...(canViewEarlyWarning
      ? [
          {
            id: 'executive_warning',
            title: isSchoolOrg ? 'Executive Early Warning' : orgTerms.earlyWarningTitle,
            desc:
              isSchoolOrg
                ? (lang === 'th'
                    ? 'ระบบเตือนภัยล่วงหน้าตรวจจับนักเรียนเสี่ยงตกหล่นหรือขาดเรียนบ่อย'
                    : 'Early warning intelligence identifying attendance & academic drop risks')
                : (lang === 'th'
                    ? `ระบบเตือนภัยล่วงหน้าตรวจจับ${orgTerms.memberPlural}ที่มีความเสี่ยงขาด-ลาบ่อยหรือผลงานลดลง`
                    : `Early warning intelligence identifying attendance & performance risks for ${orgTerms.memberPlural.toLowerCase()}`),
            icon: ShieldAlert,
            color: 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-200 border-red-300 dark:border-red-700',
            badge: 'Executive',
            actionLabel: lang === 'th' ? 'วิเคราะห์ความเสี่ยง' : 'View Risk Alerts',
          },
        ]
      : []),
  ].filter((item) => (item.id === 'executive_warning' ? canViewEarlyWarning : isModuleEnabled(item.id as NavTab)));

  const totalHubPages = Math.max(1, Math.ceil(hubItems.length / 3));
  const safeHubPage = Math.min(innovationPage, totalHubPages - 1);

  return (
    <div className="space-y-3 animate-in fade-in duration-150">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--color-primary-text)]" />
          <h2 className="type-section-title">
            {lang === 'th' ? 'นวัตกรรมการเรียนรู้ดิจิทัล' : 'Digital Learning Hub'}
          </h2>
        </div>
        {totalHubPages > 1 && (
          <div className="saas-control-group">
            {Array.from({ length: totalHubPages }, (_, page) => (
              <button
                key={page}
                type="button"
                onClick={() => onChangeInnovationPage(page)}
                className={`px-2.5 py-1 rounded-md type-meta font-semibold cursor-pointer ${
                  safeHubPage === page
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'text-[var(--color-text-body)] hover:bg-[var(--color-card)]'
                }`}
              >
                {page + 1} / {totalHubPages}
              </button>
            ))}
          </div>
        )}
      </div>
      {hubItems.length === 0 ? (
        <div className="saas-card saas-card-body py-10 text-center text-xs text-[var(--color-text-muted)]">
          {lang === 'th'
            ? 'โมดูลนวัตกรรมและ AI ยังไม่ได้เปิดใช้งานสำหรับแพ็กเกจหรือสิทธิ์ของคุณ'
            : 'No innovation or AI modules enabled for your role/package'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {hubItems
            .filter((_, index) => Math.floor(index / 3) === safeHubPage)
            .map((item) => (
              <div
                key={item.id}
                className="saas-card saas-card-body hover:border-[var(--color-primary)] transition flex flex-col justify-between group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className={`p-2 rounded-xl border ${item.color}`}>
                      <item.icon className="w-4 h-4" />
                    </div>
                    <span className="type-meta font-semibold">{item.badge}</span>
                  </div>

                  <div>
                    <h3 className="type-section-title group-hover:text-[var(--color-primary-text)] transition">
                      {item.title}
                    </h3>
                    <p className="type-body text-[var(--color-text-muted)] mt-1 line-clamp-2">{item.desc}</p>
                  </div>
                </div>

                <div className="pt-3 mt-3 border-t border-[var(--color-border)] flex items-center justify-between">
                  <span className="type-meta">{lang === 'th' ? 'พร้อมใช้งาน' : 'Ready'}</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (item.id === 'executive_warning') {
                        onOpenEarlyWarning();
                        return;
                      }
                      onNavigate(item.id as NavTab);
                    }}
                    className="btn-tool-tone px-3 py-1.5"
                  >
                    <span>{item.actionLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
};
