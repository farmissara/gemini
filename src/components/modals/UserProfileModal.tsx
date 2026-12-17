import React, { useState, useEffect } from 'react';
import { 
  User, 
  GraduationCap, 
  Briefcase, 
  Award, 
  Sparkles, 
  Save, 
  X, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar, 
  Heart, 
  AlertCircle, 
  FileText, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  ExternalLink, 
  BookOpen, 
  Camera, 
  Printer, 
  Globe, 
  Target, 
  ShieldCheck, 
  Building2,
  Tag,
  Laptop,
  LogOut,
  RefreshCw
} from 'lucide-react';
import { AuthUser, PortfolioItem, AppLanguage } from '../../types';
import { ImageCaptureUploadModal } from './ImageCaptureUploadModal';
import { BaseModal } from '../common/BaseModal';
import { getSupabaseClient } from '../../lib/supabase';
import { clearSchoolSnapshotsForUser } from '../../lib/offlineSchoolCache';
import { clearAuditLogs } from '../../lib/auditLog';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';
import { ALL_GRADE_LEVELS } from '../../data/studentAcademicData';
import {
  canonicalSchoolRoom,
  normalizeThaiGradeLevel,
  syncRoomPrefixWithGrade,
} from '../../lib/timetableRoomMatch';

interface UserProfileModalProps {
  currentUser: AuthUser;
  portfolioItems: PortfolioItem[];
  lang: AppLanguage;
  onSaveProfile: (updatedUser: AuthUser) => void;
  onAddPortfolioItem: (item: PortfolioItem) => void;
  onDeletePortfolioItem?: (itemId: string) => void;
  onClose: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  currentUser,
  portfolioItems,
  lang,
  onSaveProfile,
  onAddPortfolioItem,
  onDeletePortfolioItem,
  onClose,
}) => {
  const { isSchool, terms, brand, getRoleLabel } = useOrgTerminology(lang);
  const [activeTab, setActiveTab] = useState<'personal' | 'academic' | 'portfolio' | 'preview_book' | 'security'>('personal');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showImageModal, setShowImageModal] = useState(false);
  const [personalStep, setPersonalStep] = useState<'identity' | 'contact'>('identity');
  const [portfolioPage, setPortfolioPage] = useState(0);
  const [previewPortfolioPage, setPreviewPortfolioPage] = useState(0);
  const [sessionDevices, setSessionDevices] = useState<Array<{ id: string; deviceLabel: string; updatedAt: string }>>([]);
  const [lastSignInAt, setLastSignInAt] = useState<string | null>(null);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [revokingAllSessions, setRevokingAllSessions] = useState(false);

  // Editable Form State - Cloned from currentUser
  const [formData, setFormData] = useState<AuthUser>({ ...currentUser });

  // Custom Skills / Tags input helpers
  const [newSkillInput, setNewSkillInput] = useState('');
  const [newSubjectInput, setNewSubjectInput] = useState('');

  // New Portfolio Item Form State (in Portfolio Tab)
  const [showAddWorkModal, setShowAddWorkModal] = useState(false);
  const [workTitle, setWorkTitle] = useState('');
  const [workCategory, setWorkCategory] = useState<PortfolioItem['category']>('competition');
  const [workYear, setWorkYear] = useState('2569 (2026)');
  const [workDescription, setWorkDescription] = useState('');
  const [workSkills, setWorkSkills] = useState('');
  const [workImageUrl, setWorkImageUrl] = useState('https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600');

  useEffect(() => {
    setFormData({ ...currentUser });
  }, [currentUser]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadActiveSessions = async () => {
    const client = getSupabaseClient();
    if (!client) {
      setSessionsError('โหมดออฟไลน์ยังไม่เชื่อมต่อระบบยืนยันตัวตนบนคลาวด์');
      return;
    }
    setSessionsLoading(true);
    setSessionsError(null);
    try {
      const { data: sessionData } = await client.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setSessionsError('กรุณาเข้าสู่ระบบผ่านบัญชีหลักเพื่อดูรายการอุปกรณ์');
        return;
      }
      const res = await fetch('/api/auth/sessions', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = (await res.json().catch(() => null)) as {
        ok?: boolean;
        lastSignInAt?: string | null;
        registeredDevices?: Array<{ id: string; deviceLabel: string; updatedAt: string }>;
        error?: string;
      } | null;
      if (!res.ok || !payload?.ok) {
        setSessionsError('ไม่สามารถดึงข้อมูลอุปกรณ์ที่ลงทะเบียนได้ในขณะนี้');
        return;
      }
      setLastSignInAt(payload.lastSignInAt || null);
      setSessionDevices(payload.registeredDevices || []);
    } catch {
      setSessionsError('การเชื่อมต่อตรวจสอบอุปกรณ์ล้มเหลว');
    } finally {
      setSessionsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'security') {
      void loadActiveSessions();
    }
  }, [activeTab]);

  const handleRevokeAllSessions = async () => {
    const client = getSupabaseClient();
    if (!client) return;
    setRevokingAllSessions(true);
    setSessionsError(null);
    try {
      const { data: sessionData } = await client.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setSessionsError('ไม่พบโทเค็นเซสชันปัจจุบัน');
        return;
      }
      const res = await fetch('/api/auth/revoke-all', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (!res.ok) {
        setSessionsError('ไม่สามารถสั่งออกจากระบบทุกอุปกรณ์ได้');
        return;
      }
      await clearSchoolSnapshotsForUser(currentUser.id).catch(() => undefined);
      clearAuditLogs();
      await client.auth.signOut({ scope: 'global' }).catch(() => undefined);
      showToast('✅ ออกจากระบบทุกอุปกรณ์และล้างแคชในเครื่องเรียบร้อยแล้ว');
      window.setTimeout(() => {
        window.location.reload();
      }, 900);
    } catch {
      setSessionsError('เกิดข้อผิดพลาดระหว่างสั่งออกจากระบบทุกอุปกรณ์');
    } finally {
      setRevokingAllSessions(false);
    }
  };

  const handleChange = (field: keyof AuthUser, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleAddSkill = () => {
    if (!newSkillInput.trim()) return;
    const currentSkills = formData.skills || [];
    if (!currentSkills.includes(newSkillInput.trim())) {
      setFormData(prev => ({
        ...prev,
        skills: [...(prev.skills || []), newSkillInput.trim()]
      }));
    }
    setNewSkillInput('');
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      skills: (prev.skills || []).filter(s => s !== skillToRemove)
    }));
  };

  const handleAddSubject = () => {
    if (!newSubjectInput.trim()) return;
    const currentSubs = formData.teachingSubjects || [];
    if (!currentSubs.includes(newSubjectInput.trim())) {
      setFormData(prev => ({
        ...prev,
        teachingSubjects: [...(prev.teachingSubjects || []), newSubjectInput.trim()]
      }));
    }
    setNewSubjectInput('');
  };

  const handleRemoveSubject = (subToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      teachingSubjects: (prev.teachingSubjects || []).filter(s => s !== subToRemove)
    }));
  };

  const handleSubmitProfile = (e: React.FormEvent) => {
    e.preventDefault();
    let nextData = formData;
    if (isSchool && formData.role === 'student') {
      const normalizedGrade = normalizeThaiGradeLevel(formData.gradeLevel) || formData.gradeLevel?.trim() || '';
      const normalizedRoom = canonicalSchoolRoom(normalizedGrade, formData.room) || formData.room?.trim() || '';
      nextData = {
        ...formData,
        gradeLevel: normalizedGrade,
        room: normalizedRoom,
      };
      setFormData(nextData);
    }
    onSaveProfile(nextData);
    showToast('✅ บันทึกข้อมูลโปรไฟล์และอัปเดตระบบเรียบร้อยแล้ว');
  };

  const handleCreatePortfolioWork = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workTitle.trim()) return;

    const newItem: PortfolioItem = {
      id: `port-${Date.now()}`,
      schoolId: currentUser.schoolId,
      ownerId: currentUser.id,
      ownerRole: currentUser.role === 'teacher' ? 'teacher' : 'student',
      ownerName: formData.fullNameTh || formData.fullNameEn,
      title: workTitle,
      category: workCategory,
      year: workYear,
      description: workDescription,
      imageUrl: workImageUrl,
      skills: workSkills.split(',').map(s => s.trim()).filter(Boolean),
      certifiedBySchool: true,
      scoreBonus: 100
    };

    onAddPortfolioItem(newItem);
    setShowAddWorkModal(false);
    setWorkTitle('');
    setWorkDescription('');
    setWorkSkills('');
    showToast('✨ เพิ่มผลงานใหม่เข้าแฟ้ม Portfolio ของคุณเรียบร้อยแล้ว');
  };

  // Filter portfolio works belonging to current user
  const myPortfolioItems = portfolioItems.filter(
    item => item.ownerId === currentUser.id || item.ownerName.includes(currentUser.fullNameTh.split(' ')[0])
  );

  useEffect(() => {
    const lastPage = Math.max(0, Math.ceil(myPortfolioItems.length / 2) - 1);
    setPortfolioPage(page => Math.min(page, lastPage));
    setPreviewPortfolioPage(page => Math.min(page, lastPage));
  }, [myPortfolioItems.length]);

  return (
    <>
      <BaseModal
        isOpen={true}
        onClose={onClose}
        hideHeader
        maxWidthClass="max-w-4xl"
        heightClass="max-h-[92dvh]"
        bodyClassName="flex-1 min-h-0 flex flex-col overflow-hidden relative"
      >
        {/* Toast Alert */}
        {toastMessage && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xl flex items-center gap-2 animate-in slide-in-from-top-3">
            <CheckCircle2 className="w-4 h-4" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3.5">
            <div 
              onClick={() => setShowImageModal(true)}
              className="relative group cursor-pointer"
              title="แตะเพื่อถ่ายรูป หรือเปลี่ยนรูปโปรไฟล์"
            >
              <img
                src={formData.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80'}
                alt={formData.fullNameTh}
                className="w-12 h-12 rounded-2xl object-cover border-2 border-white/50 shadow-md group-hover:ring-2 group-hover:ring-blue-400 transition"
              />
              <span className="absolute -bottom-1 -right-1 p-1 bg-blue-700 group-hover:bg-blue-600 rounded-full text-white shadow transition">
                <Camera className="w-3 h-3" />
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-extrabold text-base sm:text-lg tracking-tight text-white">
                  {formData.fullNameTh || formData.fullNameEn}
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-900 text-blue-100 border border-blue-600 uppercase font-bold">
                  {getRoleLabel(currentUser.role)}
                </span>
              </div>
              <p className="text-xs text-slate-200 font-mono mt-0.5">
                {[
                  formData.email,
                  currentUser.role === 'student'
                    ? formData.studentIdNumber
                    : currentUser.role === 'teacher'
                      ? formData.teacherIdNumber
                      : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-200 hover:text-white hover:bg-white/15 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 pt-2 bg-[var(--color-card-subtle)] border-b border-[var(--color-border)] flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('personal')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'personal'
                ? 'border-[var(--color-primary)] text-[var(--color-primary-text)] bg-[var(--color-card)] rounded-t-xl shadow-xs'
                : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            <User className="w-4 h-4" />
            <span>ข้อมูลส่วนตัว & การติดต่อ</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('academic')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'academic'
                ? 'border-[var(--color-primary)] text-[var(--color-primary-text)] bg-[var(--color-card)] rounded-t-xl shadow-xs'
                : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            {currentUser.role === 'student' ? <GraduationCap className="w-4 h-4" /> : currentUser.role === 'super_admin' ? <ShieldCheck className="w-4 h-4" /> : <Briefcase className="w-4 h-4" />}
            <span>
              {currentUser.role === 'student'
                ? isSchool
                  ? 'การศึกษา & เป้าหมาย TCAS'
                  : `ข้อมูล${terms.member} & เป้าหมาย`
                : currentUser.role === 'teacher'
                  ? isSchool
                    ? 'วิชาการ & วิทยฐานะ ว.PA'
                    : `ตำแหน่ง & การประเมิน${terms.leader}`
                  : currentUser.role === 'super_admin'
                    ? 'ข้อมูลผู้ดูแลระบบ'
                    : currentUser.role === 'admin'
                      ? `ข้อมูลการบริหาร${terms.orgUnit}`
                      : 'ข้อมูลการทำงาน'}
            </span>
          </button>

          {currentUser.role !== 'super_admin' && <>
          <button
            type="button"
            onClick={() => setActiveTab('portfolio')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'portfolio'
                ? 'border-[var(--color-primary)] text-[var(--color-primary-text)] bg-[var(--color-card)] rounded-t-xl shadow-xs'
                : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>คลังผลงาน Portfolio ({myPortfolioItems.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('preview_book')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'preview_book'
                ? 'border-indigo-700 dark:border-indigo-400 text-indigo-800 dark:text-indigo-200 bg-[var(--color-card)] rounded-t-xl shadow-xs'
                : 'border-transparent text-indigo-800 dark:text-indigo-300 hover:text-[var(--color-text-title)]'
            }`}
          >
            <BookOpen className="w-4 h-4 text-indigo-700 dark:text-indigo-300" />
            <span>พรีวิวเล่ม Portfolio ดิจิทัล</span>
          </button>
          </>}

          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'security'
                ? 'border-emerald-700 dark:border-emerald-400 text-emerald-800 dark:text-emerald-200 bg-[var(--color-card)] rounded-t-xl shadow-xs'
                : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{lang === 'th' ? 'ความปลอดภัย & อุปกรณ์' : 'Security & Devices'}</span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 bg-[var(--color-card)] text-[var(--color-text-body)]">
          
          {/* TAB 1: ข้อมูลส่วนตัว & การติดต่อ */}
          {activeTab === 'personal' && (
            <form onSubmit={handleSubmitProfile} className="space-y-6">
              <div className="flex gap-2 border-b border-[var(--color-border)] pb-2">
                <button type="button" onClick={() => setPersonalStep('identity')} className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${personalStep === 'identity' ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-card-subtle)] text-[var(--color-text-body)] hover:bg-[var(--color-primary-light)] border border-[var(--color-border)]'}`}>ข้อมูลประจำตัว</button>
                <button type="button" onClick={() => setPersonalStep('contact')} className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${personalStep === 'contact' ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-card-subtle)] text-[var(--color-text-body)] hover:bg-[var(--color-primary-light)] border border-[var(--color-border)]'}`}>ติดต่อและฉุกเฉิน</button>
              </div>
              {personalStep === 'identity' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Full Name Thai */}
                <div>
                  <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">ชื่อ - นามสกุล (ภาษาไทย) *</label>
                  <input
                    type="text"
                    required
                    value={formData.fullNameTh || ''}
                    onChange={e => handleChange('fullNameTh', e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-hidden"
                    placeholder="เช่น นายธนาธร สมชาย"
                  />
                </div>

                {/* Full Name English */}
                <div>
                  <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">Full Name (English) *</label>
                  <input
                    type="text"
                    required
                    value={formData.fullNameEn || ''}
                    onChange={e => handleChange('fullNameEn', e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-hidden font-sans"
                    placeholder="e.g. Thanatorn Somchai"
                  />
                </div>

                {/* Nickname & Gender */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">ชื่อเล่น (Nickname)</label>
                    <input
                      type="text"
                      value={formData.nickname || ''}
                      onChange={e => handleChange('nickname', e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-hidden"
                      placeholder="เช่น ธันวา"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">เพศ (Gender)</label>
                    <select
                      value={formData.gender || 'male'}
                      onChange={e => handleChange('gender', e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-hidden bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                    >
                      <option value="male">ชาย (Male)</option>
                      <option value="female">หญิง (Female)</option>
                      <option value="other">อื่นๆ (Other)</option>
                    </select>
                  </div>
                </div>

                {/* National ID / Citizen Card */}
                <div>
                  <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">เลขประจำตัวประชาชน (National ID)</label>
                  <input
                    type="text"
                    value={formData.nationalId || ''}
                    onChange={e => handleChange('nationalId', e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-hidden font-mono"
                    placeholder="1-1002-00345-67-1"
                  />
                </div>

                {/* Date of Birth & Blood Type */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">วัน/เดือน/ปีเกิด</label>
                    <input
                      type="date"
                      value={formData.dateOfBirth || '2008-05-14'}
                      onChange={e => handleChange('dateOfBirth', e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">กรุ๊ปเลือด (Blood Type)</label>
                    <select
                      value={formData.bloodType || 'O'}
                      onChange={e => handleChange('bloodType', e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-hidden bg-[var(--color-card-subtle)] text-[var(--color-text-title)] font-bold"
                    >
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="AB">AB</option>
                      <option value="O">O</option>
                    </select>
                  </div>
                </div>

                {/* Phone & Email */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">เบอร์โทรศัพท์มือถือ</label>
                    <input
                      type="tel"
                      value={formData.phone || ''}
                      onChange={e => handleChange('phone', e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-hidden font-mono"
                      placeholder="081-456-7890"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">อีเมลติดต่อ</label>
                    <input
                      type="email"
                      value={formData.email || ''}
                      onChange={e => handleChange('email', e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-hidden font-mono"
                      placeholder={isSchool ? 'student@eduverse.school' : 'user@orgverse.app'}
                    />
                  </div>
                </div>

                {/* Avatar URL & Camera Snap */}
                <div className="md:col-span-2">
                  <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">รูปถ่ายโปรไฟล์ (ถ่ายรูปสด / อัปโหลด / ใส่ลิงก์ URL)</label>
                  <div className="flex items-center gap-3 p-3 bg-[var(--color-card-subtle)] border border-[var(--color-border)] rounded-2xl">
                    <img
                      src={formData.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80'}
                      alt="Avatar Preview"
                      className="w-12 h-12 rounded-xl object-cover border-2 border-[var(--color-primary)] shadow-sm"
                    />
                    <div className="flex-1 space-y-1.5">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setShowImageModal(true)}
                          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-800 hover:to-indigo-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>ถ่ายรูปจากกล้อง / อัปโหลดรูปใหม่</span>
                        </button>
                      </div>
                      <input
                        type="url"
                        value={formData.avatarUrl || ''}
                        onChange={e => handleChange('avatarUrl', e.target.value)}
                        className="w-full px-2.5 py-1 text-[11px] rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-title)] focus:ring-1 focus:ring-[var(--color-primary)] font-mono"
                        placeholder="หรือระบุ URL รูปภาพโดยตรง..."
                      />
                    </div>
                  </div>
                </div>

              </div>
              )}
              {personalStep === 'contact' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Emergency Contact */}
                <div>
                  <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">ผู้ติดต่อฉุกเฉิน (ชื่อ & ความสัมพันธ์)</label>
                  <input
                    type="text"
                    value={formData.emergencyContact || ''}
                    onChange={e => handleChange('emergencyContact', e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-hidden"
                    placeholder="เช่น นายประภาส สมชาย (บิดา)"
                  />
                </div>

                {/* Emergency Phone */}
                <div>
                  <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">เบอร์โทรติดต่อฉุกเฉิน</label>
                  <input
                    type="tel"
                    value={formData.emergencyPhone || ''}
                    onChange={e => handleChange('emergencyPhone', e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-hidden font-mono"
                    placeholder="086-554-3322"
                  />
                </div>

                {/* Address */}
                <div className="md:col-span-2">
                  <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">ที่อยู่ปัจจุบันตามทะเบียนบ้าน / ติดต่อได้</label>
                  <textarea
                    rows={2}
                    value={formData.address || ''}
                    onChange={e => handleChange('address', e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-hidden resize-none"
                    placeholder="บ้านเลขที่ ซอย ถนน แขวง/ตำบล เขต/อำเภอ จังหวัด รหัสไปรษณีย์"
                  />
                </div>

                {/* Bio / About Me */}
                <div className="md:col-span-2">
                  <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">ประวัติโดยย่อ / คติพจน์ประจำใจ (Bio)</label>
                  <textarea
                    rows={3}
                    value={formData.bio || ''}
                    onChange={e => handleChange('bio', e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)] focus:outline-hidden resize-none"
                    placeholder="อธิบายตัวเอง ความมุ่งมั่น และเป้าหมายของคุณ..."
                  />
                </div>
              </div>
              )}

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--color-border)]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-[var(--color-text-body)] border border-[var(--color-border)] text-xs font-semibold cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center gap-2 shadow-lg cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>บันทึกข้อมูลส่วนตัว</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: ข้อมูลวิชาการ / ว.PA / การศึกษา */}
          {activeTab === 'academic' && (
            <form onSubmit={handleSubmitProfile} className="space-y-6">
              
              {/* STUDENT ACADEMIC PROFILE */}
              {currentUser.role === 'student' && (
                <div className="space-y-5">
                  <div className="p-4 rounded-2xl bg-indigo-100 dark:bg-indigo-950 border border-indigo-300 dark:border-indigo-700 text-indigo-950 dark:text-indigo-100 flex items-start gap-3">
                    <Sparkles className="w-5 h-5 text-indigo-700 dark:text-indigo-300 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-extrabold text-xs sm:text-sm">
                        {isSchool
                          ? 'ข้อมูลสำหรับจัดทำแฟ้มสะสมผลงาน TCAS รอบที่ 1'
                          : `ข้อมูลสำหรับ${terms.portfolioTitle}และแผนพัฒนา${terms.member}`}
                      </h4>
                      <p className="text-[11px] text-indigo-800 dark:text-indigo-200 mt-0.5">
                        {isSchool
                          ? 'ข้อมูลในส่วนนี้จะถูกนำไปจัดหน้าปกและบทนำของเล่ม Portfolio ส่งตรงถึงคณะกรรมการคัดเลือกของมหาวิทยาลัย'
                          : `ข้อมูลในส่วนนี้จะแสดงบนหน้าปก${terms.portfolioTitle}และประวัติผลงานใน${terms.orgUnit}`}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Student ID */}
                    <div>
                      <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">{terms.memberIdLabel}</label>
                      <input
                        type="text"
                        value={formData.studentIdNumber || ''}
                        onChange={e => handleChange('studentIdNumber', e.target.value)}
                        placeholder={`ระบุ${terms.memberIdLabel}`}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)] font-mono"
                      />
                    </div>

                    {/* Grade Level & Room */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">
                          {isSchool ? 'ระดับชั้น (Grade Level)' : terms.group}
                        </label>
                        <input
                          type="text"
                          list="profile-grade-levels"
                          value={formData.gradeLevel || ''}
                          onChange={(e) => {
                            const nextGrade = e.target.value;
                            setFormData((prev) => ({
                              ...prev,
                              gradeLevel: nextGrade,
                              room: isSchool ? syncRoomPrefixWithGrade(nextGrade, prev.room || '') : prev.room,
                            }));
                          }}
                          placeholder={isSchool ? 'เช่น มัธยมศึกษาปีที่ 4 (M.4) หรือ ม.4' : `ระบุ${terms.group}`}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)]"
                        />
                        {isSchool && (
                          <datalist id="profile-grade-levels">
                            {ALL_GRADE_LEVELS.map((g) => (
                              <option key={g.value} value={g.value}>
                                {g.labelTh}
                              </option>
                            ))}
                          </datalist>
                        )}
                      </div>
                      <div>
                        <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">
                          {isSchool ? 'ห้องเรียน (Room)' : terms.groupSub}
                        </label>
                        <input
                          type="text"
                          value={formData.room || ''}
                          onChange={e => handleChange('room', e.target.value)}
                          placeholder={isSchool ? 'เช่น ม.4/1 หรือ 1' : `ระบุ${terms.groupSub}`}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)]"
                        />
                      </div>
                    </div>

                    {/* Academic Track */}
                    <div>
                      <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">
                        {isSchool ? 'แผนการเรียน (Academic Track)' : `สายงาน / หลักสูตร (${terms.course})`}
                      </label>
                      <input
                        type="text"
                        value={formData.academicTrack || ''}
                        onChange={e => handleChange('academicTrack', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)]"
                        placeholder={isSchool ? 'เช่น วิทย์-คณิต, ศิลป์-คำนวณ, ศิลป์-ภาษา' : `ระบุสายงานหรือกลุ่ม${terms.course}`}
                      />
                    </div>

                    {/* Advisor Name */}
                    <div>
                      <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">
                        {isSchool ? 'ครูที่ปรึกษาประจำห้อง' : `${terms.homeroomLeader}ประจำ${terms.groupSub}`}
                      </label>
                      <input
                        type="text"
                        value={formData.advisorName || ''}
                        onChange={e => handleChange('advisorName', e.target.value)}
                        placeholder={`ระบุชื่อ${terms.homeroomLeader}`}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)]"
                      />
                    </div>

                    {/* GPAX */}
                    <div>
                      <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">
                        {isSchool ? 'เกรดเฉลี่ยสะสม (GPAX)' : `คะแนน${terms.evaluation}สะสม`}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="4.00"
                        value={formData.gpax ?? ''}
                        onChange={e => handleChange('gpax', e.target.value === '' ? undefined : parseFloat(e.target.value))}
                        placeholder="0.00"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] focus:ring-2 focus:ring-[var(--color-primary)] font-mono font-bold text-[var(--color-primary-text)]"
                      />
                    </div>

                    {/* Dream Career */}
                    <div>
                      <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">
                        {isSchool ? 'อาชีพในฝัน (Career Aspiration)' : 'เป้าหมายสายอาชีพ / บทบาทที่มุ่งหวัง'}
                      </label>
                      <input
                        type="text"
                        value={formData.dreamCareer || ''}
                        onChange={e => handleChange('dreamCareer', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)]"
                        placeholder={isSchool ? 'เช่น Lead AI Research Scientist' : 'เช่น Senior Specialist / Team Lead'}
                      />
                    </div>

                    {isSchool && (
                      <>
                        {/* Target University */}
                        <div className="md:col-span-2">
                          <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">มหาวิทยาลัยเป้าหมายในฝัน (Target University for TCAS)</label>
                          <input
                            type="text"
                            value={formData.targetUniversity || ''}
                            onChange={e => handleChange('targetUniversity', e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)]"
                            placeholder="เช่น จุฬาลงกรณ์มหาวิทยาลัย, สถาบันเทคโนโลยีพระจอมเกล้าเจ้าคุณทหารลาดกระบัง"
                          />
                        </div>

                        {/* Target Faculty */}
                        <div className="md:col-span-2">
                          <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">คณะและสาขาวิชาที่ต้องการศึกษาต่อ (Target Faculty / Major)</label>
                          <input
                            type="text"
                            value={formData.targetFaculty || ''}
                            onChange={e => handleChange('targetFaculty', e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)]"
                            placeholder="เช่น คณะวิศวกรรมศาสตร์ สาขาวิศวกรรมคอมพิวเตอร์และปัญญาประดิษฐ์"
                          />
                        </div>
                      </>
                    )}

                    {/* Special Skills / Competencies Tags */}
                    <div className="md:col-span-2">
                      <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">ทักษะและความสามารถพิเศษ (Skills & Competencies)</label>
                      <div className="flex flex-wrap gap-2 mb-2 p-2 bg-[var(--color-card-subtle)] rounded-xl border border-[var(--color-border)] min-h-12 items-center">
                        {(formData.skills || []).map((skill, idx) => (
                          <span key={idx} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-blue-200 border border-blue-300 dark:border-blue-700 text-xs font-semibold">
                            <span>{skill}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveSkill(skill)}
                              aria-label={`ลบ ${skill}`}
                              className="text-blue-800 dark:text-blue-200 hover:text-rose-600 dark:hover:text-rose-300 cursor-pointer inline-flex items-center"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                        {(formData.skills || []).length === 0 && (
                          <span className="text-xs text-[var(--color-text-muted)]">ยังไม่มีทักษะที่บันทึก พิมพ์แล้วกดเพิ่มด้านล่าง</span>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newSkillInput}
                          onChange={e => setNewSkillInput(e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddSkill(); } }}
                          placeholder="พิมพ์ทักษะ เช่น Python, Robotics, IELTS 7.5, UI/UX แล้วกดเพิ่ม"
                          className="flex-1 px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)]"
                        />
                        <button
                          type="button"
                          onClick={handleAddSkill}
                          className="px-4 py-2 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white rounded-xl text-xs font-bold cursor-pointer"
                        >
                          + เพิ่มทักษะ
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TEACHER ACADEMIC PROFILE */}
              {currentUser.role === 'teacher' && (
                <div className="space-y-5">
                  <div className="p-4 rounded-2xl bg-emerald-100 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100 flex items-start gap-3">
                    <Briefcase className="w-5 h-5 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-extrabold text-xs sm:text-sm">
                        {isSchool
                          ? 'ข้อมูลวิทยฐานะ & ผลงานทางวิชาการ (ว.PA)'
                          : `ข้อมูลตำแหน่ง & การประเมินผลงานของ${terms.leader}`}
                      </h4>
                      <p className="text-[11px] text-emerald-800 dark:text-emerald-200 mt-0.5">
                        {isSchool
                          ? 'สำหรับประเมินผลการปฏิบัติงานตามข้อตกลง ว.PA และการขอมี/เลื่อนวิทยฐานะของครูอาจารย์'
                          : `สำหรับประเมินผลการปฏิบัติงาน ความเชี่ยวชาญ และ${terms.portfolioTitle}ของ${terms.leader}`}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Teacher ID */}
                    <div>
                      <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">
                        {isSchool ? 'รหัสประจำตัวครู (Teacher ID)' : `รหัสประจำตัว${terms.leader}`}
                      </label>
                      <input
                        type="text"
                        value={formData.teacherIdNumber || 'TCH-2024-0012'}
                        onChange={e => handleChange('teacherIdNumber', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] font-mono"
                      />
                    </div>

                    {/* Academic Standing */}
                    <div>
                      <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">
                        {isSchool ? 'วิทยฐานะปัจจุบัน' : `ระดับตำแหน่ง${terms.leader}`}
                      </label>
                      {isSchool ? (
                        <select
                          value={formData.academicStanding || 'ครูชำนาญการพิเศษ (คศ.3)'}
                          onChange={e => handleChange('academicStanding', e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] font-semibold"
                        >
                          <option value="ครูผู้ช่วย">ครูผู้ช่วย</option>
                          <option value="ครู (คศ.1)">ครู (คศ.1)</option>
                          <option value="ครูชำนาญการ (คศ.2)">ครูชำนาญการ (คศ.2)</option>
                          <option value="ครูชำนาญการพิเศษ (คศ.3)">ครูชำนาญการพิเศษ (คศ.3)</option>
                          <option value="ครูเชี่ยวชาญ (คศ.4)">ครูเชี่ยวชาญ (คศ.4)</option>
                          <option value="ครูเชี่ยวชาญพิเศษ (คศ.5)">ครูเชี่ยวชาญพิเศษ (คศ.5)</option>
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={formData.academicStanding || ''}
                          onChange={e => handleChange('academicStanding', e.target.value)}
                          placeholder={`ระบุตำแหน่ง / ระดับของ${terms.leader}`}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] font-semibold"
                        />
                      )}
                    </div>

                    {/* Highest Degree */}
                    <div>
                      <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">
                        {isSchool ? 'วุฒิการศึกษาสูงสุด' : 'คุณวุฒิ / การรับรองหลัก'}
                      </label>
                      <input
                        type="text"
                        value={formData.academicDegree || ''}
                        onChange={e => handleChange('academicDegree', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                        placeholder={isSchool ? 'เช่น ปริญญาเอก ปร.ด. นวัตกรรมหลักสูตรและการสอน' : 'ระบุวุฒิการศึกษาหรือใบรับรองวิชาชีพ'}
                      />
                    </div>

                    {/* Major */}
                    <div>
                      <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">
                        {isSchool ? 'สาขาวิชาเอก / ความเชี่ยวชาญ' : 'สายงานหลัก / ความเชี่ยวชาญ'}
                      </label>
                      <input
                        type="text"
                        value={formData.major || ''}
                        onChange={e => handleChange('major', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                        placeholder={isSchool ? 'เช่น วิทยาการคำนวณและเทคโนโลยีศึกษา' : 'ระบุความเชี่ยวชาญเฉพาะด้าน'}
                      />
                    </div>

                    {/* Department */}
                    <div>
                      <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">
                        {isSchool ? 'กลุ่มสาระการเรียนรู้' : `${terms.group} / ฝ่ายที่สังกัด`}
                      </label>
                      <input
                        type="text"
                        value={formData.department || ''}
                        onChange={e => handleChange('department', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                        placeholder={isSchool ? 'เช่น กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี' : `ระบุ${terms.group}ที่สังกัด`}
                      />
                    </div>

                    {/* License No */}
                    <div>
                      <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">
                        {isSchool ? 'เลขที่ใบอนุญาตประกอบวิชาชีพครู' : 'เลขทะเบียนบุคลากร / ใบอนุญาตวิชาชีพ'}
                      </label>
                      <input
                        type="text"
                        value={formData.teacherLicenseNo || ''}
                        onChange={e => handleChange('teacherLicenseNo', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] font-mono"
                        placeholder={isSchool ? 'คส. 6110900045678' : 'ระบุเลขทะเบียน (ถ้ามี)'}
                      />
                    </div>

                    {isSchool && (
                      <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                        <div>
                          <span className="text-[11px] font-bold text-[var(--color-text-body)] block mb-1">
                            ห้องประจำชั้น / ที่ปรึกษา (Homeroom)
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {Array.from(new Set([...(formData.homeroomClasses || []), ...(formData.homeroomClass ? [formData.homeroomClass] : [])].map((r) => r.trim()).filter(Boolean))).length > 0 ? (
                              Array.from(new Set([...(formData.homeroomClasses || []), ...(formData.homeroomClass ? [formData.homeroomClass] : [])].map((r) => r.trim()).filter(Boolean))).map((room, idx) => (
                                <span key={`${room}-${idx}`} className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-bold">
                                  {room}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-[var(--color-text-muted)]">ยังไม่ได้กำหนด (ตั้งค่าที่เมนูข้อมูลครูผู้สอน)</span>
                            )}
                          </div>
                        </div>
                        <div>
                          <span className="text-[11px] font-bold text-[var(--color-text-body)] block mb-1">
                            ระดับชั้นที่สอน (Teaching Grades)
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {(formData.teachingGrades || []).filter((g) => Boolean(g?.trim())).length > 0 ? (
                              (formData.teachingGrades || []).filter((g) => Boolean(g?.trim())).map((grade, idx) => (
                                <span key={`${grade}-${idx}`} className="px-2 py-0.5 rounded-md bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-title)] text-xs font-semibold">
                                  {grade}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-[var(--color-text-muted)]">ยังไม่ได้ระบุ</span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Teaching Subjects */}
                    <div className="md:col-span-2">
                      <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">
                        {isSchool ? 'รายวิชาที่รับผิดชอบสอน' : `${terms.course} / ภารกิจที่รับผิดชอบ`}
                      </label>
                      <div className="flex flex-wrap gap-2 mb-2 p-2 bg-[var(--color-card-subtle)] rounded-xl border border-[var(--color-border)] min-h-12 items-center">
                        {(formData.teachingSubjects || []).map((sub, idx) => (
                          <span key={idx} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 text-xs font-semibold">
                            <span>{sub}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveSubject(sub)}
                              aria-label={`ลบ ${sub}`}
                              className="text-emerald-800 dark:text-emerald-200 hover:text-rose-600 dark:hover:text-rose-300 cursor-pointer inline-flex items-center"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newSubjectInput}
                          onChange={e => setNewSubjectInput(e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddSubject(); } }}
                          placeholder={isSchool ? 'พิมพ์รหัสและชื่อวิชา เช่น ว30101 วิทยาการคำนวณ แล้วกดเพิ่ม' : `พิมพ์ชื่อ${terms.course}หรือโครงการที่รับผิดชอบ แล้วกดเพิ่ม`}
                          className="flex-1 px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] focus:ring-2 focus:ring-[var(--color-primary)]"
                        />
                        <button
                          type="button"
                          onClick={handleAddSubject}
                          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold cursor-pointer"
                        >
                          {isSchool ? '+ เพิ่มวิชาที่สอน' : `+ เพิ่ม${terms.course}`}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {currentUser.role === 'super_admin' && (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-indigo-950 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-100">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-indigo-700 dark:text-indigo-300" />
                    <div>
                      <h4 className="text-sm font-extrabold">โปรไฟล์ผู้ดูแลระบบสูงสุด</h4>
                      <p className="mt-1 text-xs leading-relaxed text-indigo-800 dark:text-indigo-200">
                        {isSchool
                          ? 'บัญชีนี้ดูแลระบบส่วนกลางและสถานศึกษาทั้งหมด จึงไม่มีตำแหน่งหรือสำนักงานประจำโรงเรียน'
                          : `บัญชีนี้ดูแลระบบส่วนกลางและทุก${terms.orgUnit}ทั้งหมด จึงไม่มีตำแหน่งประจำ${terms.orgUnit}ใดเพียงแห่งเดียว`}
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-4">
                      <p className="text-[11px] font-semibold text-[var(--color-text-muted)]">ระดับสิทธิ์</p>
                      <p className="mt-1 font-bold text-[var(--color-text-title)]">ผู้ดูแลระบบสูงสุด</p>
                    </div>
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-4">
                      <p className="text-[11px] font-semibold text-[var(--color-text-muted)]">ขอบเขตการดูแล</p>
                      <p className="mt-1 font-bold text-[var(--color-text-title)]">ระบบส่วนกลางและทุก{terms.orgUnit}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* SCHOOL ADMIN PROFILE */}
              {currentUser.role === 'admin' && (
                <div className="space-y-5">
                  <div className="p-4 rounded-2xl bg-amber-100 dark:bg-amber-950 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 flex items-start gap-3">
                    <Building2 className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-extrabold text-xs sm:text-sm">ข้อมูลฝ่ายบริหารและอำนวยการ{terms.orgUnit}</h4>
                      <p className="text-[11px] text-amber-800 dark:text-amber-200 mt-0.5">
                        ข้อมูลการบริหารงาน{terms.orgUnit}และช่องทางการติดต่อภายใน
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">ตำแหน่งการบริหาร{terms.orgUnit}</label>
                      <input
                        type="text"
                        value={formData.adminPositionTitle || (isSchool ? 'ผู้อำนวยการสถานศึกษา (Director & Principal)' : `ผู้บริหารและ${terms.adminLabel}`)}
                        onChange={e => handleChange('adminPositionTitle', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] font-semibold"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">ฝ่าย / สำนักที่สังกัด</label>
                      <input
                        type="text"
                        value={formData.adminDepartment || `สำนักงานบริหารและอำนวยการ${terms.orgUnit}`}
                        onChange={e => handleChange('adminDepartment', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">เบอร์โทรศัพท์สายตรงสำนักงาน</label>
                      <input
                        type="text"
                        value={formData.directOfficePhone || '02-555-1234 ต่อ 101'}
                        onChange={e => handleChange('directOfficePhone', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-[var(--color-text-body)] block mb-1">ห้องทำงาน / อาคาร</label>
                      <input
                        type="text"
                        value={formData.officeRoom || (isSchool ? 'ห้องบริหาร 101 อาคารเฉลิมพระเกียรติ' : `สำนักงานอำนวยการ${terms.orgUnit}`)}
                        onChange={e => handleChange('officeRoom', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Submit Buttons */}
              {currentUser.role !== 'super_admin' && <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--color-border)]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-[var(--color-text-body)] border border-[var(--color-border)] text-xs font-semibold cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center gap-2 shadow-lg cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{currentUser.role === 'admin' ? `บันทึกข้อมูลการบริหาร${terms.orgUnit}` : isSchool ? 'บันทึกข้อมูลวิชาการ' : 'บันทึกข้อมูลการทำงาน'}</span>
                </button>
              </div>}
            </form>
          )}

          {/* TAB 3: คลังผลงาน PORTFOLIO ของฉัน */}
          {activeTab === 'portfolio' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--color-border)]">
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-[var(--color-text-title)]">
                    ผลงาน โครงงาน และเกียรติบัตรที่บันทึกไว้ ({myPortfolioItems.length} รายการ)
                  </h3>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {isSchool
                      ? 'รวบรวมเพื่อจัดทำแฟ้มสะสมผลงานดิจิทัล ยื่นเข้าศึกษาต่อ TCAS รอบ 1 หรือประเมิน ว.PA'
                      : `รวบรวมเพื่อจัดทำ${terms.portfolioTitle}และหลักฐานผลการปฏิบัติงาน`}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('preview_book')}
                    className="px-3.5 py-2 rounded-xl bg-indigo-100 dark:bg-indigo-950 hover:bg-indigo-200 dark:hover:bg-indigo-900 text-indigo-900 dark:text-indigo-200 border border-indigo-300 dark:border-indigo-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>ดูรูปเล่ม Portfolio</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowAddWorkModal(true)}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-800 hover:to-indigo-800 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>เพิ่มผลงานใหม่</span>
                  </button>
                </div>
              </div>

              {/* Add New Work Form Modal */}
              {showAddWorkModal && (
                <div className="p-5 rounded-2xl bg-blue-100 dark:bg-slate-800 border border-blue-300 dark:border-slate-700 space-y-4 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-xs sm:text-sm text-blue-950 dark:text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-300" />
                      <span>กรอกรายละเอียดผลงานใหม่เพื่อบรรจุลง Portfolio</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => setShowAddWorkModal(false)}
                      className="text-[var(--color-text-body)] hover:text-[var(--color-text-title)] text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>ปิด</span>
                    </button>
                  </div>

                  <form onSubmit={handleCreatePortfolioWork} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-[var(--color-text-body)] block mb-1">ชื่อผลงาน / รางวัลที่ได้รับ *</label>
                        <input
                          type="text"
                          required
                          value={workTitle}
                          onChange={e => setWorkTitle(e.target.value)}
                          placeholder="เช่น รางวัลเหรียญทอง โอลิมปิกหุ่นยนต์ระดับชาติ"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-title)]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] font-bold text-[var(--color-text-body)] block mb-1">หมวดหมู่</label>
                          <select
                            value={workCategory}
                            onChange={e => setWorkCategory(e.target.value as any)}
                            className="w-full px-2 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-title)] font-semibold"
                          >
                            <option value="competition">การแข่งขัน / รางวัล</option>
                            <option value="academic">ผลงานทางวิชาการ</option>
                            <option value="activity">กิจกรรมบำเพ็ญประโยชน์</option>
                            <option value="certificate">เกียรติบัตร / สัมมนา</option>
                            <option value="pa_research">{isSchool ? 'งานวิจัย ว.PA (ครู)' : `โครงการพัฒนาผลงาน (${terms.leader})`}</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-[var(--color-text-body)] block mb-1">{isSchool ? 'ปีการศึกษา / ปีที่ได้' : `${terms.termYearLabel} / ปีที่ได้`}</label>
                          <input
                            type="text"
                            value={workYear}
                            onChange={e => setWorkYear(e.target.value)}
                            placeholder="เช่น 2569"
                            className="w-full px-2 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-title)]"
                          />
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="text-[11px] font-bold text-[var(--color-text-body)] block mb-1">รายละเอียดชิ้นงาน และบทสะท้อนการเรียนรู้ (Reflection)</label>
                        <textarea
                          rows={2}
                          value={workDescription}
                          onChange={e => setWorkDescription(e.target.value)}
                          placeholder="อธิบายว่าผลงานนี้คืออะไร มีบทบาทอย่างไร ได้เรียนรู้อะไร และเชื่อมโยงกับสาขาที่อยากเข้าอย่างไร..."
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-title)]"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-[var(--color-text-body)] block mb-1">ทักษะที่ใช้ (คั่นด้วยจุลภาค ,)</label>
                        <input
                          type="text"
                          value={workSkills}
                          onChange={e => setWorkSkills(e.target.value)}
                          placeholder="เช่น Python, Computer Vision, Leadership"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-title)]"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-[var(--color-text-body)] block mb-1">ลิงก์รูปภาพผลงาน / รูปเกียรติบัตร</label>
                        <input
                          type="url"
                          value={workImageUrl}
                          onChange={e => setWorkImageUrl(e.target.value)}
                          placeholder="https://images.unsplash.com/..."
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-title)] font-mono"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowAddWorkModal(false)}
                        className="px-3 py-1.5 rounded-lg bg-[var(--color-card)] hover:bg-[var(--color-primary-light)] text-[var(--color-text-body)] border border-[var(--color-border)] text-xs font-semibold cursor-pointer"
                      >
                        ยกเลิก
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-lg bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold shadow-sm cursor-pointer"
                      >
                        บันทึกผลงานลงแฟ้ม
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Works Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myPortfolioItems.slice(portfolioPage * 2, (portfolioPage + 1) * 2).map((item) => (
                  <div
                    key={item.id}
                    className="group rounded-2xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:border-[var(--color-primary)] transition-all shadow-xs hover:shadow-md overflow-hidden flex flex-col"
                  >
                    <div className="relative h-40 w-full overflow-hidden bg-slate-900">
                      <img
                        src={item.imageUrl || 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600'}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-slate-950/90 text-[10px] text-amber-300 font-bold border border-white/30">
                        {item.category === 'competition' ? '🏆 การแข่งขัน' : item.category === 'academic' ? '📚 วิชาการ' : '📜 เกียรติบัตร'}
                      </span>
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-blue-700 text-white text-[10px] font-mono font-bold">
                        ปี {item.year}
                      </span>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <h4 className="font-bold text-xs sm:text-sm text-[var(--color-text-title)] line-clamp-1">{item.title}</h4>
                        <p className="text-[11px] text-[var(--color-text-muted)] line-clamp-2 mt-1">{item.description}</p>
                      </div>

                      <div>
                        <div className="flex flex-wrap gap-1 mb-2">
                          {item.skills.map((skill, sIdx) => (
                            <span key={sIdx} className="text-[10px] px-2 py-0.5 rounded-md bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-body)] font-medium">
                              #{skill}
                            </span>
                          ))}
                        </div>

                        <div className="pt-2 border-t border-[var(--color-border)] flex items-center justify-between text-[11px] text-[var(--color-text-muted)]">
                          <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{isSchool ? 'รับรองโดยโรงเรียน' : `รับรองโดย${terms.orgUnit}`}</span>
                          </span>

                          {onDeletePortfolioItem && (
                            <button
                              type="button"
                              onClick={() => {
                                onDeletePortfolioItem(item.id);
                                showToast('ลบผลงานออกจากแฟ้มแล้ว');
                              }}
                              className="text-[var(--color-text-muted)] hover:text-rose-600 dark:hover:text-rose-400 p-1 rounded-md cursor-pointer"
                              title="ลบผลงาน"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {myPortfolioItems.length === 0 && (
                  <div className="md:col-span-2 p-8 text-center rounded-2xl border-2 border-dashed border-[var(--color-border)] text-[var(--color-text-muted)] space-y-2">
                    <Award className="w-10 h-10 mx-auto text-[var(--color-text-muted)]" />
                    <p className="text-xs font-semibold text-[var(--color-text-title)]">ยังไม่มีผลงานในแฟ้มสะสมของคุณ</p>
                    <p className="text-[11px]">กดปุ่ม "เพิ่มผลงานใหม่" ด้านบนเพื่อรวบรวมเกียรติบัตรและชิ้นงานของคุณได้ทันที</p>
                  </div>
                )}
              </div>
              {myPortfolioItems.length > 2 && (
                <div className="flex items-center justify-between text-xs text-[var(--color-text-body)]">
                  <button type="button" onClick={() => setPortfolioPage(page => Math.max(0, page - 1))} disabled={portfolioPage === 0} className="px-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-body)] hover:bg-[var(--color-primary-light)] font-semibold disabled:opacity-40 cursor-pointer">ก่อนหน้า</button>
                  <span className="font-medium">หน้า {portfolioPage + 1} / {Math.ceil(myPortfolioItems.length / 2)} · {myPortfolioItems.length} ผลงาน</span>
                  <button type="button" onClick={() => setPortfolioPage(page => Math.min(Math.ceil(myPortfolioItems.length / 2) - 1, page + 1))} disabled={portfolioPage >= Math.ceil(myPortfolioItems.length / 2) - 1} className="px-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-body)] hover:bg-[var(--color-primary-light)] font-semibold disabled:opacity-40 cursor-pointer">ถัดไป</button>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: พรีวิวเล่ม PORTFOLIO ดิจิทัล (DIGITAL PORTFOLIO BOOK PREVIEW) */}
          {activeTab === 'preview_book' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--color-border)]">
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-[var(--color-text-title)] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-300" />
                    <span>{isSchool ? 'พรีวิวรูปเล่มแฟ้มสะสมผลงานดิจิทัล (Digital TCAS & Professional Book)' : `พรีวิวรูปเล่ม${terms.portfolioTitle}ดิจิทัล`}</span>
                  </h3>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {isSchool
                      ? 'จัดหน้าตามเกณฑ์การคัดเลือก TCAS รอบ 1 แฟ้มสะสมผลงาน และมาตรฐาน ก.ค.ศ. ว.PA'
                      : `จัดหน้าสรุปผลงานและทักษะสำคัญสำหรับ${terms.orgUnit}`}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold flex items-center gap-2 shadow-md cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>พิมพ์ / บันทึก PDF (Export)</span>
                </button>
              </div>

              {/* Printable Portfolio Cover & Layout */}
              <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white rounded-3xl p-6 sm:p-10 shadow-xl border border-slate-700 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

                {/* Cover Header */}
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 border-b border-white/20 pb-8">
                  <img
                    src={formData.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300'}
                    alt={formData.fullNameTh}
                    className="w-32 h-32 rounded-3xl object-cover border-4 border-amber-400 shadow-2xl shrink-0"
                  />

                  <div className="text-center sm:text-left space-y-2 flex-1">
                    <span className="inline-block px-3 py-1 rounded-full bg-amber-950/80 text-amber-200 border border-amber-400/60 text-xs font-black uppercase tracking-wider">
                      {isSchool
                        ? currentUser.role === 'student'
                          ? 'OFFICIAL TCAS 1 PORTFOLIO'
                          : 'OFFICIAL TEACHER PA PORTFOLIO'
                        : `OFFICIAL ${brand.brandName.toUpperCase()} PORTFOLIO`}
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                      {formData.fullNameTh}
                    </h1>
                    <p className="text-sm text-slate-200 font-serif italic">
                      {formData.fullNameEn} {formData.nickname && `(${formData.nickname})`}
                    </p>
                    <p className="text-xs text-cyan-200 font-mono">
                      {currentUser.role === 'student'
                        ? [formData.gradeLevel, formData.room, formData.academicTrack].filter(Boolean).join(' · ')
                        : [formData.academicStanding, formData.department].filter(Boolean).join(' · ')}
                    </p>
                  </div>

                  {currentUser.role === 'student' && typeof formData.gpax === 'number' && formData.gpax > 0 && (
                    <div className="p-4 rounded-2xl bg-slate-900/80 border border-white/25 text-center shrink-0">
                      <div className="text-[10px] uppercase font-bold text-slate-200">{isSchool ? 'GPAX รวม' : terms.evaluation}</div>
                      <div className="text-2xl font-black text-amber-300 font-mono">{formData.gpax.toFixed(2)}</div>
                      <div className="text-[9px] text-slate-200 mt-0.5">รับรองความถูกต้อง</div>
                    </div>
                  )}
                </div>

                {/* Goals & Aspirations Banner */}
                {isSchool && currentUser.role === 'student' && (formData.targetUniversity || formData.targetFaculty) && (
                  <div className="mt-6 p-4 rounded-2xl bg-slate-900/60 border border-white/15 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    {formData.targetUniversity && (
                      <div>
                        <span className="text-[10px] uppercase font-bold text-amber-300 block mb-0.5">มหาวิทยาลัยเป้าหมาย</span>
                        <p className="font-bold text-white text-sm">{formData.targetUniversity}</p>
                      </div>
                    )}
                    {formData.targetFaculty && (
                      <div>
                        <span className="text-[10px] uppercase font-bold text-cyan-300 block mb-0.5">คณะ / สาขาวิชา</span>
                        <p className="font-bold text-white text-sm">{formData.targetFaculty}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Bio & Personal Statement */}
                {formData.bio && (
                  <div className="mt-6 space-y-1.5">
                    <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wide">บทนำและแรงบันดาลใจ (Statement of Purpose)</h4>
                    <p className="text-xs text-slate-100 leading-relaxed bg-slate-900/60 p-4 rounded-2xl border border-white/15">
                      "{formData.bio}"
                    </p>
                  </div>
                )}

                {/* Skills Showcase in Book */}
                {(formData.skills || []).length > 0 && (
                  <div className="mt-6 space-y-2">
                    <h4 className="text-xs font-bold text-cyan-300 uppercase tracking-wide">ทักษะและความสามารถเฉพาะทาง (Competencies)</h4>
                    <div className="flex flex-wrap gap-2">
                      {(formData.skills || []).map((skill, idx) => (
                        <span key={idx} className="px-3 py-1 rounded-xl bg-slate-900/80 text-white text-xs font-semibold border border-white/25">
                          ✓ {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Showcase Works in Book */}
                <div className="mt-8 pt-6 border-t border-white/20 space-y-4">
                  <h4 className="text-sm font-black text-amber-300 uppercase tracking-wider flex items-center gap-2">
                    <Award className="w-4 h-4 text-amber-300" />
                    <span>แกลเลอรีผลงานและเกียรติบัตรดีเด่น ({myPortfolioItems.length} รายการ)</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {myPortfolioItems.slice(previewPortfolioPage * 2, (previewPortfolioPage + 1) * 2).map((item, idx) => (
                      <div key={idx} className="p-3.5 rounded-2xl bg-slate-900/70 border border-white/20 flex gap-3">
                        <img
                          src={item.imageUrl || 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=300'}
                          alt={item.title}
                          className="w-20 h-20 rounded-xl object-cover border border-white/25 shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1 text-xs">
                          <span className="text-[10px] font-bold text-cyan-200 font-mono">[{item.year}] {item.category}</span>
                          <h5 className="font-bold text-white line-clamp-1">{item.title}</h5>
                          <p className="text-[11px] text-slate-200 line-clamp-2">{item.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  {myPortfolioItems.length > 2 && (
                    <div className="flex items-center justify-between text-xs text-slate-100">
                      <button type="button" onClick={() => setPreviewPortfolioPage(page => Math.max(0, page - 1))} disabled={previewPortfolioPage === 0} className="px-3 py-1.5 rounded-lg border border-slate-500 bg-slate-800 hover:bg-slate-700 text-white font-semibold disabled:opacity-40 cursor-pointer">ก่อนหน้า</button>
                      <span className="font-medium">หน้า {previewPortfolioPage + 1} / {Math.ceil(myPortfolioItems.length / 2)} · {myPortfolioItems.length} ผลงาน</span>
                      <button type="button" onClick={() => setPreviewPortfolioPage(page => Math.min(Math.ceil(myPortfolioItems.length / 2) - 1, page + 1))} disabled={previewPortfolioPage >= Math.ceil(myPortfolioItems.length / 2) - 1} className="px-3 py-1.5 rounded-lg border border-slate-500 bg-slate-800 hover:bg-slate-700 text-white font-semibold disabled:opacity-40 cursor-pointer">ถัดไป</button>
                    </div>
                  )}
                </div>

                {/* Official Certification Seal */}
                <div className="mt-10 pt-6 border-t border-white/20 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-200">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-300" />
                    <span>
                      {isSchool
                        ? 'เอกสารแฟ้มสะสมผลงานดิจิทัลรับรองโดยสถานศึกษา EduVerse SIS'
                        : `เอกสาร${terms.portfolioTitle}ดิจิทัลรับรองโดย${terms.orgUnit} ${brand.brandName}`}
                    </span>
                  </div>
                  <div className="font-mono text-[10px]">
                    ออกเอกสารวันที่: {new Date().toLocaleDateString('th-TH')}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ความปลอดภัยและอุปกรณ์ที่ใช้งาน */}
          {activeTab === 'security' && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-emerald-950 dark:text-emerald-100 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{lang === 'th' ? 'จัดการอุปกรณ์และเซสชันการเข้าสู่ระบบ' : 'Device Sessions & Security'}</span>
                  </h3>
                  <p className="text-xs text-emerald-800 dark:text-emerald-200">
                    {lastSignInAt
                      ? `เข้าสู่ระบบล่าสุด: ${new Date(lastSignInAt).toLocaleString('th-TH')}`
                      : 'ข้อมูลสำเนาออฟไลน์บนเครื่องนี้ถูกเข้ารหัสด้วย AES-GCM และจะถูกลบอัตโนมัติเมื่อออกจากระบบ'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void loadActiveSessions()}
                  disabled={sessionsLoading}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${sessionsLoading ? 'animate-spin' : ''}`} />
                  <span>รีเฟรชรายการ</span>
                </button>
              </div>

              {sessionsError && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{sessionsError}</span>
                </div>
              )}

              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-4 space-y-3">
                <h4 className="text-xs font-bold text-[var(--color-text-title)] flex items-center gap-2">
                  <Laptop className="w-4 h-4 text-[var(--color-primary)]" />
                  <span>อุปกรณ์ที่เปิดรับแจ้งเตือนและเชื่อมต่อ ({sessionDevices.length})</span>
                </h4>
                {sessionDevices.length === 0 ? (
                  <p className="text-xs text-[var(--color-text-muted)]">
                    ยังไม่มีอุปกรณ์ที่ลงทะเบียนรับการแจ้งเตือนพื้นหลังสำหรับบัญชีนี้
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--color-border)]">
                    {sessionDevices.map((dev) => (
                      <div key={dev.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div className="font-semibold text-[var(--color-text-title)]">{dev.deviceLabel}</div>
                        <div className="text-[11px] text-[var(--color-text-muted)] font-mono">
                          อัปเดต {new Date(dev.updatedAt).toLocaleString('th-TH')}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h4 className="text-xs font-extrabold text-rose-900 dark:text-rose-200">
                    ออกจากระบบจากทุกอุปกรณ์ (Global Sign-out)
                  </h4>
                  <p className="text-[11px] text-rose-800 dark:text-rose-300">
                    เพิกถอนโทเค็นเข้าสู่ระบบทั้งหมด ปิดแจ้งเตือนทุกเครื่อง และล้างแคชข้อมูลที่เข้ารหัสในเครื่องนี้ทันที
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRevokeAllSessions()}
                  disabled={revokingAllSessions}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{revokingAllSessions ? 'กำลังเพิกถอน...' : 'ออกจากระบบทุกอุปกรณ์'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </BaseModal>

      {/* Profile Image Capture & Upload Modal */}
      <ImageCaptureUploadModal
        isOpen={showImageModal}
        currentImageUrl={formData.avatarUrl}
        title="อัปเดตรูปถ่ายโปรไฟล์และบัตรประจำตัว"
        onSelectImage={(newUrl) => {
          const updatedProfile = { ...formData, avatarUrl: newUrl };
          setFormData(updatedProfile);
          onSaveProfile(updatedProfile);
          showToast('✅ บันทึกรูปโปรไฟล์และอัปเดตรูปบัตรประจำตัวแล้ว');
        }}
        onClose={() => setShowImageModal(false)}
      />
    </>
  );
};
