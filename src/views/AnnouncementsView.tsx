import React, { useState } from 'react';
import { Announcement, SystemConfig } from '../types';
import { 
  BellRing, 
  Plus, 
  MessageSquare, 
  Mail, 
  Pin, 
  Send, 
  CheckCircle2, 
  Users, 
  Calendar,
  Sparkles,
  AlertCircle,
  AlertTriangle,
  Sliders,
  Trash2
} from 'lucide-react';
import { getLocalDateString } from '../lib/date';
import { PagedList } from '../components/PagedList';
import { addConsentForm } from '../lib/campusDataStore';
import { useSchoolCustomPresets } from '../lib/schoolCustomPresets';
import { getAnnouncementDuplicateReasons } from '../lib/duplicateRecords';
import { getModuleTone } from '../lib/moduleTheme';
import { EmptyState } from '../components/common/EmptyState';
import { emitAppToast } from '../components/common/ToastProvider';
import { ModuleTourTrigger } from '../components/guide/GuideTourContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { TableActionMenu } from '../components/common/TableActionMenu';
import { FutureNavIcon } from '../components/common/FutureIcon';
import { BaseModal } from '../components/common/BaseModal';
import { PageHeader } from '../components/common/PageShell';
import { useOrgTerminology } from '../hooks/useOrgTerminology';

interface AnnouncementsViewProps {
  schoolId?: string;
  announcements: Announcement[];
  systemConfig: SystemConfig;
  onAddAnnouncement: (announcement: Announcement) => void;
  onConsentPublished?: (title: string) => void;
  currentUserName?: string;
  currentUserRoleLabel?: string;
}

export const AnnouncementsView: React.FC<AnnouncementsViewProps> = ({
  schoolId = 'default-school',
  announcements,
  systemConfig,
  onAddAnnouncement,
  onConsentPublished,
  currentUserName,
  currentUserRoleLabel,
}) => {
  const { terms: orgTerms, isSchool: isSchoolOrg } = useOrgTerminology('th');
  const { presets, updatePresets } = useSchoolCustomPresets(schoolId);
  const categoryOptions = presets.announcementCategories;

  const [showComposeModal, setShowComposeModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCategoryLabel, setNewCategoryLabel] = useState('');
  const [allowDuplicateConfirm, setAllowDuplicateConfirm] = useState(false);
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [consentTitle, setConsentTitle] = useState('');
  const [consentDesc, setConsentDesc] = useState('');
  const [consentEventDate, setConsentEventDate] = useState(getLocalDateString());
  const [consentDueDate, setConsentDueDate] = useState(getLocalDateString());
  const [filterAudience, setFilterAudience] = useState<string>('all');

  // Form
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'academic' as Announcement['category'],
    targetAudience: 'all' as Announcement['targetAudience'],
    pinned: false,
    author: currentUserName?.trim() || `ฝ่ายประชาสัมพันธ์${orgTerms.orgUnit}`,
    authorRole: currentUserRoleLabel?.trim() || orgTerms.adminLabel,
  });

  const duplicateAnnReasons = showComposeModal && formData.title.trim()
    ? getAnnouncementDuplicateReasons({ title: formData.title, targetAudience: formData.targetAudience }, announcements)
    : [];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.content) return;
    if (duplicateAnnReasons.length > 0 && !allowDuplicateConfirm) return;

    const newAnn: Announcement = {
      id: `ann-${Date.now()}`,
      title: formData.title,
      content: formData.content,
      category: formData.category,
      targetAudience: formData.targetAudience,
      publishedAt: `${getLocalDateString()} ${new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}`,
      author: formData.author,
      authorRole: formData.authorRole,
      pinned: formData.pinned,
      resendEmailSent: false,
    };

    onAddAnnouncement(newAnn);
    setAllowDuplicateConfirm(false);
    setShowComposeModal(false);
    emitAppToast({
      tone: 'success',
      title: 'เผยแพร่ประกาศแล้ว',
      message: `บันทึกประกาศ "${newAnn.title}" บนกระดานข่าวสาร${orgTerms.orgUnit}แล้ว`,
    });
  };

  const filteredAnnouncements = announcements.filter((a) => {
    if (filterAudience === 'all') return true;
    return a.targetAudience === filterAudience || a.targetAudience === 'all';
  });

  const audienceLabels: Record<string, string> = {
    all: 'ทุกคน',
    students: orgTerms.memberPlural,
    parents: orgTerms.guardian,
    teachers: orgTerms.leaderPlural,
  };

  return (
    <div className={`${getModuleTone('announcements')} h-full flex flex-col min-h-0 overflow-hidden space-y-2`}>
      <PageHeader
        compact
        icon={<FutureNavIcon tab="announcements" size={20} active />}
        title={`ประกาศและข่าวสาร${orgTerms.orgUnit}`}
        actions={
          <>
            <ModuleTourTrigger moduleId="announcements" lang="th" />
            <button
              type="button"
              data-guide-id="announcements-compose-btn"
              onClick={() => {
                setAllowDuplicateConfirm(false);
                setShowComposeModal(true);
              }}
              className="btn-action-primary px-3 py-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>สร้างประกาศใหม่</span>
            </button>
            <TableActionMenu
              size="md"
              ariaLabel="เครื่องมือจัดการประกาศ"
              menuWidth={240}
              items={[
                {
                  id: 'categories',
                  label: 'จัดการหมวดประกาศ',
                  icon: <Sliders className="w-3.5 h-3.5" />,
                  onClick: () => setShowCategoryModal(true),
                },
                {
                  id: 'consent',
                  label: `สร้าง${orgTerms.consentDocTitle}`,
                  icon: <CheckCircle2 className="w-3.5 h-3.5" />,
                  variant: 'success',
                  onClick: () => setShowConsentModal(true),
                },
              ]}
            />
          </>
        }
      />

      {/* Filter Tabs */}
      <div className="shrink-0 p-2 toolbar-filter-zone flex flex-wrap items-center justify-between gap-2">
        <div data-guide-id="announcements-filter-tabs" className="seg-tab-group overflow-x-auto no-scrollbar">
          {['all', 'students', 'parents', 'teachers'].map((aud) => (
            <button
              key={aud}
              type="button"
              data-active={filterAudience === aud}
              onClick={() => setFilterAudience(aud)}
              className="seg-tab-btn"
            >
              {audienceLabels[aud] || aud}
            </button>
          ))}
        </div>

        <span className="text-xs text-[var(--color-text-muted)] shrink-0 tabular-nums">
          แสดง <strong className="text-[var(--color-text-title)]">{filteredAnnouncements.length}</strong> รายการ
        </span>
      </div>

      {/* Announcements List */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
        <PagedList
          items={filteredAnnouncements}
          pageSize={2}
          emptyState={(
            <EmptyState
              icon={BellRing}
              title="ยังไม่มีประกาศสำหรับกลุ่มเป้าหมายนี้"
              description={`เลือกดูกลุ่มเป้าหมายอื่น หรือกดสร้างประกาศใหม่เพื่อสื่อสารกับ${orgTerms.memberPlural}และ${orgTerms.guardian}`}
              action={filterAudience !== 'all'
                ? { label: 'แสดงประกาศทั้งหมด', onClick: () => setFilterAudience('all'), variant: 'neutral' }
                : { label: 'สร้างประกาศใหม่', onClick: () => { setAllowDuplicateConfirm(false); setShowComposeModal(true); }, icon: Plus }}
            />
          )}
          renderItem={(ann) => (
          <div
            key={ann.id}
            className={`p-5 rounded-2xl border transition-all ${
              ann.pinned
                ? 'bg-[var(--color-primary-light)] border-[var(--color-primary)] shadow-sm'
                : 'bg-[var(--color-card)] border-[var(--color-border)] hover:border-[var(--color-primary)]'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {ann.pinned && (
                    <StatusBadge
                      size="xs"
                      status="pending"
                      icon={<Pin className="w-2.5 h-2.5" />}
                      label="ปักหมุด"
                    />
                  )}
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[var(--color-card-subtle)] text-[var(--color-text-title)] border border-[var(--color-border)]">
                    {ann.category}
                  </span>
                  <span className="text-[10px] font-semibold text-[var(--color-text-muted)] flex items-center gap-1">
                    <Users className="w-3 h-3 text-[var(--color-primary-text)]" />
                    กลุ่มเป้าหมาย: <strong className="text-[var(--color-text-title)]">{audienceLabels[ann.targetAudience] || ann.targetAudience}</strong>
                  </span>
                </div>

                <h3 className="text-base font-bold text-[var(--color-text-title)] mt-1">{ann.title}</h3>
              </div>

              <span className="text-xs text-[var(--color-text-muted)] font-mono shrink-0 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {ann.publishedAt}
              </span>
            </div>

            <p className="text-xs text-[var(--color-text-body)] mt-3 leading-relaxed whitespace-pre-line">
              {ann.content}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 mt-4 border-t border-[var(--color-border)] text-xs">
              <div className="text-[var(--color-text-muted)]">
                ผู้ประกาศ: <span className="font-semibold text-[var(--color-text-title)]">{ann.author}</span> ({ann.authorRole})
              </div>

              <div className="flex items-center gap-2">
                {ann.resendEmailSent && (
                  <StatusBadge
                    size="xs"
                    status="info"
                    label="ส่งอีเมลแล้ว"
                  />
                )}
              </div>
            </div>
          </div>
        )}
        />
      </div>

      {/* Compose Announcement Modal */}
      <BaseModal
        isOpen={showComposeModal}
        onClose={() => setShowComposeModal(false)}
        title={`เผยแพร่ประกาศ${orgTerms.orgUnit}`}
        icon={<Plus className="w-4 h-4 text-[var(--color-primary-text)]" />}
        maxWidthClass="max-w-lg"
        zIndexClass="z-50"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 text-[var(--color-text-body)]"
      >
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block text-[var(--color-text-body)] font-semibold mb-1">หัวข้อประกาศ</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder={isSchoolOrg ? 'เช่น กำหนดการวันวิชาการ 2569' : 'เช่น ประกาศแจ้งกำหนดการประชุม / อบรม'}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] placeholder:text-[var(--color-text-muted)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--color-text-body)] font-semibold mb-1">กลุ่มเป้าหมาย</label>
                  <select
                    value={formData.targetAudience}
                    onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                  >
                    <option value="all">ทุกคนใน{orgTerms.orgUnit}</option>
                    <option value="parents">{orgTerms.guardian}</option>
                    <option value="students">{orgTerms.memberPlural}</option>
                    <option value="teachers">{orgTerms.leaderPlural}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[var(--color-text-body)] font-semibold mb-1">หมวดหมู่</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                  >
                    {categoryOptions.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.labelTh}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[var(--color-text-body)] font-semibold mb-1">รายละเอียดประกาศ</label>
                <textarea
                  rows={4}
                  required
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="ระบุรายละเอียดข้อความประกาศที่นี่..."
                  className="w-full px-3 py-2 rounded-lg bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] placeholder:text-[var(--color-text-muted)]"
                ></textarea>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="pinCheck"
                  checked={formData.pinned}
                  onChange={(e) => setFormData({ ...formData, pinned: e.target.checked })}
                  className="rounded accent-blue-700"
                />
                <label htmlFor="pinCheck" className="text-[var(--color-text-body)] font-semibold cursor-pointer">
                  ปักหมุดไว้บนสุดของกระดานข่าวสาร{orgTerms.orgUnit}
                </label>
              </div>

              {duplicateAnnReasons.length > 0 && (
                <div className="p-2.5 rounded-xl border border-amber-400 bg-amber-50 dark:bg-amber-950/60 text-amber-950 dark:text-amber-100 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
                    <span>{duplicateAnnReasons.join(', ')}</span>
                  </div>
                  <label className="flex items-center gap-2 text-[11px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowDuplicateConfirm}
                      onChange={(e) => setAllowDuplicateConfirm(e.target.checked)}
                      className="rounded accent-amber-600"
                    />
                    <span>ยืนยันต้องการประกาศหัวข้อเดิมซ้ำอีกครั้ง</span>
                  </label>
                </div>
              )}

              <div className="pt-3 border-t border-[var(--color-border)] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowComposeModal(false)}
                  className="px-4 py-2 rounded-lg bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-body)] hover:bg-[var(--color-primary-light)] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={duplicateAnnReasons.length > 0 && !allowDuplicateConfirm}
                  className="px-4 py-2 rounded-lg bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-50 text-white font-semibold shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  เผยแพร่ประกาศ
                </button>
              </div>
        </form>
      </BaseModal>

      {/* Consent Form Modal */}
      <BaseModal
        isOpen={showConsentModal}
        onClose={() => setShowConsentModal(false)}
        title={`สร้าง${orgTerms.consentDocTitle} (Digital Consent)`}
        icon={<CheckCircle2 className="w-4 h-4 text-emerald-600" />}
        maxWidthClass="max-w-md"
        zIndexClass="z-50"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-5"
      >
        <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!consentTitle.trim() || !consentDesc.trim()) return;
                addConsentForm(schoolId, {
                  titleTh: consentTitle.trim(),
                  descriptionTh: consentDesc.trim(),
                  eventDate: consentEventDate,
                  dueDate: consentDueDate,
                  targetRoom: 'all',
                  createdBy: systemConfig.schoolNameTh,
                });
                onConsentPublished?.(consentTitle.trim());
                setShowConsentModal(false);
                setConsentTitle('');
                setConsentDesc('');
                emitAppToast({
                  tone: 'success',
                  message: `เผยแพร่${orgTerms.consentDocTitle}ไปยัง${orgTerms.portalTitle}แล้ว`,
                });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold mb-1">หัวข้อกิจกรรม / เอกสารตอบรับ</label>
                <input
                  type="text"
                  required
                  value={consentTitle}
                  onChange={(e) => setConsentTitle(e.target.value)}
                  placeholder={isSchoolOrg ? 'เช่น ขออนุญาตฉีดวัคซีน / ทัศนศึกษา' : 'เช่น หนังสือเวียนรับทราบนโยบาย / กิจกรรมองค์กร'}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">วันจัดกิจกรรม</label>
                  <input type="date" value={consentEventDate} onChange={(e) => setConsentEventDate(e.target.value)} className="w-full px-2.5 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">กำหนดตอบกลับ</label>
                  <input type="date" value={consentDueDate} onChange={(e) => setConsentDueDate(e.target.value)} className="w-full px-2.5 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)]" />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">รายละเอียดและข้อตกลง</label>
                <textarea
                  rows={3}
                  required
                  value={consentDesc}
                  onChange={(e) => setConsentDesc(e.target.value)}
                  placeholder="ระบุสถานที่ เวลา การดูแล และหมายเหตุ..."
                  className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border)]">
                <button type="button" onClick={() => setShowConsentModal(false)} className="px-3.5 py-1.5 rounded-lg border border-[var(--color-border)] font-semibold cursor-pointer">ยกเลิก</button>
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-emerald-700 text-white font-semibold cursor-pointer">ส่งให้{orgTerms.guardian}ลงนาม</button>
              </div>
        </form>
      </BaseModal>

      {/* Custom Announcement Categories Modal */}
      <BaseModal
        isOpen={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        title={`ตั้งค่าหมวดประกาศ${orgTerms.orgUnit} (${orgTerms.adminLabel})`}
        icon={<Sliders className="w-4 h-4 text-[var(--color-primary-text)]" />}
        maxWidthClass="max-w-md"
        zIndexClass="z-50"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-5 space-y-4 text-xs"
      >

            <div className="flex gap-2">
              <input
                type="text"
                value={newCategoryLabel}
                onChange={(e) => setNewCategoryLabel(e.target.value)}
                placeholder="ชื่อหมวดประกาศใหม่..."
                className="flex-1 px-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)]"
              />
              <button
                type="button"
                onClick={() => {
                  const val = newCategoryLabel.trim();
                  if (!val) return;
                  updatePresets({
                    announcementCategories: [
                      ...categoryOptions,
                      { id: `custom-${Date.now()}`, labelTh: val, labelEn: val },
                    ],
                  });
                  setNewCategoryLabel('');
                }}
                className="px-3 py-1.5 rounded-lg bg-[var(--color-primary)] text-white font-bold cursor-pointer"
              >เพิ่ม</button>
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {categoryOptions.map((cat) => (
                <div key={cat.id} className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                  <span>{cat.labelTh}</span>
                  {categoryOptions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => updatePresets({ announcementCategories: categoryOptions.filter((c) => c.id !== cat.id) })}
                      className="text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
        </div>
      </BaseModal>
    </div>
  );
};
