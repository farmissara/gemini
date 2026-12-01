import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, BookOpen, CheckCircle2, GraduationCap, RotateCcw, Sparkles, X } from 'lucide-react';
import type { LearningStrandId, QuizQuestion, Student, TimetableSlot } from '../../../types';
import { COMPREHENSIVE_QUESTION_BANK, LEARNING_STRANDS } from '../../../data/examQuestionBanks';
import {
  LIFETOWN_ONET_ORIGINAL_QUESTIONS,
  ONET_2568_PAPER_SPECS,
  type OnetGradeKey,
  type OnetSubjectStrand,
} from '../../../data/lifeTownOnetOriginalQuestions';
import {
  getLifeTownOnetPaperQuestions,
  LIFETOWN_ONET_COMPLETION_QUESTIONS,
} from '../../../data/lifeTownOnetQuestionCompletion';
import { LIFETOWN_SCHOOL_SUPPLEMENTAL_QUESTIONS } from '../../../data/lifeTownSchoolSupplementalQuestions';
import { getTodayBangkokDate } from '../../../lib/schoolFarmEngine';
import {
  getTodayCourseContext,
  isQuestionSuitableForGrade,
  markLearningRewarded,
  selectLearningPassportQuestions,
  updateLearningReviewProgress,
  type LearningAnswerRecord,
  type LifeTownLearningProgress,
} from '../../../lib/lifeTownLearningEngine';
import { evaluateQuizAnswer, type QuizAnswerValue } from '../../../lib/lifeTownQuizAnswer';
import { inferStrandFromSubject } from '../../../lib/centralExamBank';
import {
  listLifeTownLearningEventsForSchool,
  loadLifeTownLearningProgress,
  recordLifeTownLearningSession,
  saveLifeTownLearningProgress,
  summarizeLifeTownLearningEvents,
  type LifeTownLearningEventRow,
} from '../../../lib/lifeTownLearningStore';

interface LearningPassportModalProps {
  open: boolean;
  onClose: () => void;
  schoolId: string;
  userId: string;
  studentId?: string;
  studentName: string;
  studentGradeLevel: string;
  questions: QuizQuestion[];
  timetableSlots: TimetableSlot[];
  students: Student[];
  isStaff: boolean;
  initialTab?: PassportTab;
  onEarnRewards: (userId: string, exp: number, gems: number, isWin: boolean) => void;
}

type PassportTab = 'daily' | 'onet' | 'supplemental' | 'report';
type PassportSession = {
  mode: 'daily' | 'onet' | 'supplemental';
  questions: QuizQuestion[];
  reviewQuestionIds: Set<string>;
  courseTitleTh?: string;
};

const STRAND_NAMES = new Map(LEARNING_STRANDS.map((strand) => [strand.id, strand.nameTh]));
const ONET_STRANDS: OnetSubjectStrand[] = ['thai', 'foreign_lang', 'math', 'science_tech'];
const SUPPLEMENTAL_STRANDS: LearningStrandId[] = ['social', 'health_pe', 'arts', 'career_tech'];
const isOnetSubjectStrand = (strand: LearningStrandId): strand is OnetSubjectStrand =>
  ONET_STRANDS.some((onetStrand) => onetStrand === strand);

export const LearningPassportModal: React.FC<LearningPassportModalProps> = ({
  open,
  onClose,
  schoolId,
  userId,
  studentId,
  studentName,
  studentGradeLevel,
  questions,
  timetableSlots,
  students,
  isStaff,
  initialTab,
  onEarnRewards,
}) => {
  const [tab, setTab] = useState<PassportTab>('daily');
  const [selectedPracticeStrand, setSelectedPracticeStrand] = useState<LearningStrandId>('thai');
  const [progress, setProgress] = useState<LifeTownLearningProgress>(() =>
    loadLifeTownLearningProgress(schoolId, userId)
  );
  const [passportSession, setPassportSession] = useState<PassportSession | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [submittedAnswer, setSubmittedAnswer] = useState<QuizAnswerValue | null>(null);
  const [answerCorrect, setAnswerCorrect] = useState<boolean | null>(null);
  const [numberInput, setNumberInput] = useState('');
  const [orderInput, setOrderInput] = useState<number[]>([]);
  const [statementInput, setStatementInput] = useState<(boolean | null)[]>([]);
  const [answers, setAnswers] = useState<LearningAnswerRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [completionNotice, setCompletionNotice] = useState('');
  const [eventRows, setEventRows] = useState<LifeTownLearningEventRow[]>([]);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState('');
  const sessionStartedAtRef = useRef(0);

  const todayKey = getTodayBangkokDate();
  const courseContext = useMemo(
    () => getTodayCourseContext(timetableSlots),
    [timetableSlots, todayKey]
  );
  const questionBank = useMemo(
    () => [
      ...COMPREHENSIVE_QUESTION_BANK,
      ...LIFETOWN_ONET_ORIGINAL_QUESTIONS,
      ...LIFETOWN_ONET_COMPLETION_QUESTIONS,
      ...LIFETOWN_SCHOOL_SUPPLEMENTAL_QUESTIONS,
      ...questions,
    ],
    [questions]
  );
  const practiceStrands = tab === 'supplemental' ? SUPPLEMENTAL_STRANDS : ONET_STRANDS;
  const activePracticeStrand = practiceStrands.includes(selectedPracticeStrand)
    ? selectedPracticeStrand
    : practiceStrands[0];
  const onetGradeKey: OnetGradeKey | null =
    /(?:ป\.?\s*6|ประถม.*6)/.test(studentGradeLevel)
      ? 'ป.6'
      : /(?:ม\.?\s*3|มัธยม.*3)/.test(studentGradeLevel)
        ? 'ม.3'
        : null;
  const activePracticeQuestions = questionBank.filter(
    (question) =>
      question.category === (tab === 'supplemental' ? 'standard_exam' : 'onet') &&
      isQuestionSuitableForGrade(question, studentGradeLevel) &&
      (question.strand || inferStrandFromSubject(question.subject)) === activePracticeStrand
  );
  const availablePracticeCount = new Set(activePracticeQuestions.map((question) => question.id)).size;
  const currentOnetSpec =
    tab === 'onet' && onetGradeKey && isOnetSubjectStrand(activePracticeStrand)
      ? ONET_2568_PAPER_SPECS[onetGradeKey][activePracticeStrand]
      : null;
  const fullOnetPaper =
    onetGradeKey && isOnetSubjectStrand(activePracticeStrand)
      ? getLifeTownOnetPaperQuestions(onetGradeKey, activePracticeStrand)
      : [];
  const hasCompleteOnetPaper = Boolean(
    currentOnetSpec && fullOnetPaper.length === currentOnetSpec.total
  );
  const practiceLimit =
    hasCompleteOnetPaper && currentOnetSpec
      ? currentOnetSpec.total
      : Math.min(10, availablePracticeCount);
  const currentQuestion = passportSession?.questions[questionIndex];
  const responseType = currentQuestion?.response?.type || 'choice';
  const hasAnswered = submittedAnswer !== null;
  const answeredToday = progress.rewardedDates.includes(todayKey);
  const score = answers.length
    ? Math.round((answers.filter((answer) => answer.correct).length / answers.length) * 100)
    : 0;
  const reportSummaries = useMemo(() => summarizeLifeTownLearningEvents(eventRows), [eventRows]);

  useEffect(() => {
    if (!open) return;
    setProgress(loadLifeTownLearningProgress(schoolId, userId));
    setPassportSession(null);
    setAnswers([]);
    setSubmittedAnswer(null);
    setAnswerCorrect(null);
    setNumberInput('');
    setOrderInput([]);
    setStatementInput([]);
    setCompletionNotice('');
    setTab(initialTab || (isStaff ? 'report' : 'daily'));
  }, [open, schoolId, userId, isStaff, initialTab]);

  useEffect(() => {
    if (!open || tab !== 'report' || !isStaff) return;
    let active = true;
    setReportLoading(true);
    setReportError('');
    listLifeTownLearningEventsForSchool(schoolId)
      .then((rows) => {
        if (active) setEventRows(rows);
      })
      .catch((error: unknown) => {
        if (active) setReportError(error instanceof Error ? error.message : 'โหลดรายงานไม่สำเร็จ');
      })
      .finally(() => {
        if (active) setReportLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, tab, isStaff, schoolId]);

  if (!open) return null;

  const startSession = (mode: 'daily' | 'onet' | 'supplemental') => {
    const selectedQuestions = selectLearningPassportQuestions({
      questions: mode === 'onet' && hasCompleteOnetPaper ? fullOnetPaper : questionBank,
      studentGradeLevel,
      dateKey: todayKey,
      userId,
      progress,
      mode,
      preferredStrand: mode === 'daily' ? courseContext?.strand : undefined,
      requiredStrand: mode === 'daily' ? undefined : activePracticeStrand,
      limit: mode === 'daily' ? 5 : practiceLimit,
    });
    if (selectedQuestions.length === 0) {
      setCompletionNotice(
        mode === 'onet'
          ? `ยังไม่มีแนวฝึก O-NET วิชา ${STRAND_NAMES.get(activePracticeStrand)} ที่ตรงกับระดับ ${studentGradeLevel || 'ของผู้เรียน'}`
          : mode === 'supplemental'
            ? `ยังไม่มีข้อสอบเสริมวิชา ${STRAND_NAMES.get(activePracticeStrand)} สำหรับระดับชั้นนี้`
            : 'ยังไม่มีคำถามที่เหมาะกับระดับชั้นนี้ในคลังข้อสอบ'
      );
      return;
    }
    const dueIds = new Set(
      Object.values(progress.reviewCards)
        .filter((card) => card.dueDate <= todayKey)
        .map((card) => card.questionId)
    );
    setPassportSession({
      mode,
      questions: selectedQuestions,
      reviewQuestionIds: dueIds,
      courseTitleTh: mode === 'daily' ? courseContext?.courseTitleTh : undefined,
    });
    setQuestionIndex(0);
    setSubmittedAnswer(null);
    setAnswerCorrect(null);
    setNumberInput('');
    setOrderInput(
      selectedQuestions[0].response?.type === 'ordering'
        ? Array(selectedQuestions[0].response.items.length).fill(-1)
        : []
    );
    setStatementInput(
      selectedQuestions[0].response?.type === 'true_false_group'
        ? Array(selectedQuestions[0].response.statements.length).fill(null)
        : []
    );
    setAnswers([]);
    setCompletionNotice('');
    sessionStartedAtRef.current = Date.now();
  };

  const submitAnswer = (answer: QuizAnswerValue) => {
    if (!currentQuestion || submittedAnswer !== null) return;
    const correct = evaluateQuizAnswer(currentQuestion, answer);
    if (correct === null) return;
    const strand = currentQuestion.strand || inferStrandFromSubject(currentQuestion.subject);
    setSubmittedAnswer(answer);
    setAnswerCorrect(correct);
    setAnswers((previous) => [
      ...previous,
      {
        questionId: currentQuestion.id,
        subject: currentQuestion.subject,
        strand,
        correct,
        wasReview: Boolean(passportSession?.reviewQuestionIds.has(currentQuestion.id)),
      },
    ]);
  };

  const submitDraftAnswer = () => {
    if (!currentQuestion || hasAnswered) return;
    switch (currentQuestion.response?.type) {
      case 'number': {
        const value = Number(numberInput);
        if (numberInput.trim() && Number.isFinite(value)) submitAnswer({ type: 'number', value });
        break;
      }
      case 'ordering':
        if (orderInput.every((index) => index >= 0) && new Set(orderInput).size === orderInput.length) {
          submitAnswer({ type: 'ordering', value: orderInput });
        }
        break;
      case 'true_false_group':
        if (statementInput.every((value) => value !== null)) {
          submitAnswer({
            type: 'true_false_group',
            value: statementInput.map((value) => value === true),
          });
        }
        break;
      default:
        break;
    }
  };

  const canSubmitDraft = currentQuestion
    ? currentQuestion.response?.type === 'number'
      ? Boolean(numberInput.trim()) && Number.isFinite(Number(numberInput))
      : currentQuestion.response?.type === 'ordering'
        ? orderInput.length === currentQuestion.response.items.length &&
          orderInput.every((index) => index >= 0) &&
          new Set(orderInput).size === orderInput.length
        : currentQuestion.response?.type === 'true_false_group'
          ? statementInput.length === currentQuestion.response.statements.length &&
            statementInput.every((value) => value !== null)
          : false
    : false;

  const moveToNextQuestion = () => {
    if (!passportSession || !hasAnswered) return;
    if (questionIndex + 1 < passportSession.questions.length) {
      const nextQuestion = passportSession.questions[questionIndex + 1];
      setQuestionIndex((current) => current + 1);
      setSubmittedAnswer(null);
      setAnswerCorrect(null);
      setNumberInput('');
      setOrderInput(
        nextQuestion.response?.type === 'ordering'
          ? Array(nextQuestion.response.items.length).fill(-1)
          : []
      );
      setStatementInput(
        nextQuestion.response?.type === 'true_false_group'
          ? Array(nextQuestion.response.statements.length).fill(null)
          : []
      );
      return;
    }
    setPassportSession(null);
  };

  const finishSession = async () => {
    if (!passportSession || answers.length !== passportSession.questions.length || saving) return;
    setSaving(true);
    setCompletionNotice('');
    const dateKey = getTodayBangkokDate();
    const alreadyRewarded = progress.rewardedDates.includes(dateKey);
    let localProgressSaved = false;
    let rewardGranted = false;
    try {
      let nextProgress = updateLearningReviewProgress(progress, answers, dateKey);
      if (!alreadyRewarded) nextProgress = markLearningRewarded(nextProgress, dateKey);
      saveLifeTownLearningProgress(schoolId, userId, nextProgress);
      localProgressSaved = true;
      setProgress(nextProgress);
      setPassportSession(null);
      setCompletionNotice(
        alreadyRewarded
          ? `ทำครบแล้ว ${score}% · บันทึกสิ่งที่ควรทบทวนครั้งถัดไป`
          : `ทำครบแล้ว ${score}% · ได้รับ 30 XP และ 5 Gems`
      );
      if (!alreadyRewarded) {
        onEarnRewards(userId, 30, 5, true);
        rewardGranted = true;
      }
      const synced = await recordLifeTownLearningSession({
        schoolId,
        studentId,
        score,
        session: {
          sessionMode: passportSession.mode,
          dateKey,
          gradeLevel: studentGradeLevel || 'ไม่ระบุ',
          courseTitleTh: passportSession.courseTitleTh,
          answers,
          durationSeconds: Math.max(0, Math.round((Date.now() - sessionStartedAtRef.current) / 1000)),
        },
      });
      if (!synced) {
        setCompletionNotice((message) => `${message} · บันทึกในอุปกรณ์นี้แล้ว แต่ยังไม่ซิงก์รายงานครู`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'กรุณาลองอีกครั้ง';
      setCompletionNotice(localProgressSaved
        ? `บันทึกในอุปกรณ์แล้ว${rewardGranted ? ' และรับรางวัลแล้ว' : ''} แต่ซิงก์รายงานครูไม่สำเร็จ: ${message}`
        : `บันทึกผลไม่สำเร็จ: ${message}`);
    } finally {
      setSaving(false);
    }
  };

  const studentById = new Map(students.map((student) => [student.id, student]));

  return (
    <div className="fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="lifetown-learning-title"
        className="w-full max-w-3xl max-h-[94dvh] overflow-hidden rounded-3xl border border-white/20 bg-[#fffdf7] shadow-2xl flex flex-col"
      >
        <header className="shrink-0 p-4 sm:p-5 bg-gradient-to-r from-sky-800 to-indigo-800 text-white flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 id="lifetown-learning-title" className="text-base sm:text-lg font-black">
                สมุดภารกิจการเรียนวันนี้
              </h2>
              <p className="text-xs text-white/80 mt-0.5 truncate">
                {studentName} · {studentGradeLevel || 'ไม่พบระดับชั้น'}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="ปิด" className="p-2 rounded-xl bg-white/10 hover:bg-white/20">
            <X className="w-4 h-4" />
          </button>
        </header>

        <nav className="shrink-0 flex gap-2 p-3 border-b border-amber-100 overflow-x-auto">
          {!isStaff && (
            <>
              <button type="button" onClick={() => setTab('daily')} className={`px-3 py-2 rounded-xl text-xs font-black whitespace-nowrap ${tab === 'daily' ? 'bg-sky-700 text-white' : 'bg-white text-slate-700 border border-slate-200'}`}>
                ภารกิจวันนี้
              </button>
              <button type="button" onClick={() => setTab('onet')} className={`px-3 py-2 rounded-xl text-xs font-black whitespace-nowrap ${tab === 'onet' ? 'bg-indigo-700 text-white' : 'bg-white text-slate-700 border border-slate-200'}`}>
                ฝึกแนว O-NET
              </button>
              <button type="button" onClick={() => setTab('supplemental')} className={`px-3 py-2 rounded-xl text-xs font-black whitespace-nowrap ${tab === 'supplemental' ? 'bg-amber-700 text-white' : 'bg-white text-slate-700 border border-slate-200'}`}>
                ข้อสอบเสริมโรงเรียน
              </button>
            </>
          )}
          {isStaff && (
            <button type="button" onClick={() => setTab('report')} className={`px-3 py-2 rounded-xl text-xs font-black whitespace-nowrap ${tab === 'report' ? 'bg-emerald-700 text-white' : 'bg-white text-slate-700 border border-slate-200'}`}>
              รายงานครู · 30 วัน
            </button>
          )}
        </nav>

        <div className="min-h-0 overflow-y-auto p-4 sm:p-5">
          {tab === 'report' && isStaff ? (
            <div className="space-y-3">
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900">
                รายงานนี้สรุปเฉพาะคำตอบจากสมุดภารกิจ LifeTown ที่ซิงก์เข้าระบบโรงเรียน ไม่รวมการเข้าเรียนหรือคะแนนสอบทางการ
              </div>
              {reportLoading ? (
                <p className="text-sm text-slate-600 py-6 text-center">กำลังโหลดผลการเรียน...</p>
              ) : reportError ? (
                <p role="alert" className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">{reportError}</p>
              ) : reportSummaries.size === 0 ? (
                <p className="text-sm text-slate-600 py-6 text-center">ยังไม่มีผลการเรียนที่ซิงก์ในช่วง 30 วันนี้</p>
              ) : (
                <div className="space-y-2">
                  {[...reportSummaries.entries()]
                    .sort(([, a], [, b]) => {
                      const rateA = a.answered ? a.correct / a.answered : 0;
                      const rateB = b.answered ? b.correct / b.answered : 0;
                      return rateA - rateB;
                    })
                    .map(([recordStudentId, summary]) => {
                      const student = studentById.get(recordStudentId);
                      const weakStrands = [...summary.subjects.entries()]
                        .sort(([, a], [, b]) => a.correct / Math.max(1, a.answered) - b.correct / Math.max(1, b.answered))
                        .slice(0, 3);
                      return (
                        <article key={recordStudentId} className="rounded-2xl border border-slate-200 bg-white p-3">
                          <div className="flex flex-wrap justify-between gap-2">
                            <strong className="text-sm text-slate-900">
                              {student ? `${student.firstNameTh} ${student.lastNameTh}` : 'นักเรียนในระบบ'}
                            </strong>
                            <span className="text-xs text-slate-600">
                              {student ? `${student.gradeLevel} ${student.room}` : recordStudentId} · {summary.sessions} ครั้ง · {summary.answered ? Math.round((summary.correct / summary.answered) * 100) : 0}%
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {weakStrands.map(([strand, strandSummary]) => (
                              <span key={strand} className="rounded-lg bg-amber-50 border border-amber-200 px-2 py-1 text-[10px] font-bold text-amber-900">
                                {STRAND_NAMES.get(strand as LearningStrandId) || strand}: {Math.round((strandSummary.correct / strandSummary.answered) * 100)}%
                              </span>
                            ))}
                          </div>
                        </article>
                      );
                    })}
                </div>
              )}
            </div>
          ) : passportSession && currentQuestion ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-sky-800">
                  {passportSession.mode === 'onet'
                    ? 'แนวฝึก O-NET'
                    : passportSession.mode === 'supplemental'
                      ? 'ข้อสอบเสริมของโรงเรียน'
                      : passportSession.courseTitleTh || 'ภารกิจบูรณาการ'}
                </span>
                <span className="text-xs font-mono font-black text-slate-500">
                  {questionIndex + 1}/{passportSession.questions.length}
                </span>
              </div>
              <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                <p className="text-[11px] text-slate-500">{currentQuestion.gradeLevel} · {currentQuestion.subject}</p>
                {currentQuestion.imageUrl && (
                  <img
                    src={currentQuestion.imageUrl}
                    alt={currentQuestion.imageAltTh || 'ภาพประกอบข้อสอบ'}
                    className="mx-auto max-h-56 max-w-full rounded-xl border border-slate-200 object-contain"
                  />
                )}
                <h3 className="text-sm sm:text-base font-black leading-relaxed text-slate-900">{currentQuestion.questionTh}</h3>
                {responseType === 'choice' && (
                  <div className="space-y-2">
                    {currentQuestion.options.map((option, index) => {
                      const selected = submittedAnswer?.type === 'choice' && submittedAnswer.value === index;
                      const correct = index === currentQuestion.correctIndex;
                      const color = hasAnswered && correct
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                        : hasAnswered && selected
                          ? 'border-rose-300 bg-rose-50 text-rose-950'
                          : 'border-slate-200 bg-white hover:bg-sky-50 text-slate-800';
                      return (
                        <button key={`${currentQuestion.id}-${index}`} type="button" disabled={hasAnswered} onClick={() => submitAnswer({ type: 'choice', value: index })} className={`w-full rounded-xl border p-3 text-left text-xs sm:text-sm font-semibold transition ${color}`}>
                          <span className="mr-2 font-black">{String.fromCharCode(65 + index)}.</span>{option}
                        </button>
                      );
                    })}
                  </div>
                )}
                {currentQuestion.response?.type === 'number' && (
                  <label className="block space-y-1 text-xs font-bold text-slate-700">
                    คำตอบ{currentQuestion.response.unit ? ` (${currentQuestion.response.unit})` : ''}
                    <input
                      type="number"
                      inputMode="decimal"
                      value={numberInput}
                      disabled={hasAnswered}
                      onChange={(event) => setNumberInput(event.target.value)}
                      className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900"
                    />
                  </label>
                )}
                {currentQuestion.response?.type === 'ordering' && (
                  <div className="space-y-2">
                    {currentQuestion.response.items.map((item, position) => (
                      <label key={`${currentQuestion.id}-order-${position}`} className="flex items-center gap-2 text-xs font-bold text-slate-700">
                        <span className="w-16 shrink-0">ลำดับ {position + 1}</span>
                        <select
                          value={orderInput[position] ?? -1}
                          disabled={hasAnswered}
                          onChange={(event) => {
                            const nextValue = Number(event.target.value);
                            setOrderInput((current) => current.map((value, index) => index === position ? nextValue : value));
                          }}
                          className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-slate-800"
                        >
                          <option value={-1}>เลือกขั้นตอน</option>
                          {currentQuestion.response?.type === 'ordering' &&
                            currentQuestion.response.items.map((itemText, itemIndex) => (
                              <option
                                key={`${currentQuestion.id}-item-${itemIndex}`}
                                value={itemIndex}
                                disabled={orderInput.some((value, index) => value === itemIndex && index !== position)}
                              >
                                {itemText}
                              </option>
                            ))}
                        </select>
                      </label>
                    ))}
                  </div>
                )}
                {currentQuestion.response?.type === 'true_false_group' && (
                  <div className="space-y-3">
                    {currentQuestion.response.statements.map((statement, index) => (
                      <fieldset key={`${currentQuestion.id}-statement-${index}`} className="rounded-xl border border-slate-200 p-3">
                        <legend className="px-1 text-xs font-semibold text-slate-800">{statement.text}</legend>
                        <div className="mt-2 flex gap-2">
                          {[true, false].map((value) => (
                            <button
                              key={String(value)}
                              type="button"
                              disabled={hasAnswered}
                              onClick={() => setStatementInput((current) => current.map((answer, answerIndex) => answerIndex === index ? value : answer))}
                              className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                                statementInput[index] === value
                                  ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                                  : 'border-slate-200 text-slate-700'
                              }`}
                            >
                              {value ? 'ใช่' : 'ไม่ใช่'}
                            </button>
                          ))}
                        </div>
                      </fieldset>
                    ))}
                  </div>
                )}
                {responseType !== 'choice' && (
                  <button
                    type="button"
                    disabled={hasAnswered || !canSubmitDraft}
                    onClick={submitDraftAnswer}
                    className="w-full rounded-xl bg-indigo-700 py-2.5 text-sm font-black text-white disabled:opacity-50"
                  >
                    ตรวจคำตอบ
                  </button>
                )}
                {hasAnswered && answerCorrect !== null && (
                  <div className={`rounded-xl p-3 text-xs leading-relaxed ${answerCorrect ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-950'}`}>
                    <strong>{answerCorrect ? 'ถูกต้อง ดีมาก!' : 'ยังไม่เป็นไร ลองทบทวนเหตุผลนี้'}</strong>
                    {currentQuestion.response?.type === 'number' && (
                      <p className="mt-1">คำตอบ: {currentQuestion.response.answer}{currentQuestion.response.unit ? ` ${currentQuestion.response.unit}` : ''}</p>
                    )}
                    {currentQuestion.response?.type === 'ordering' && (
                      <p className="mt-1">ลำดับที่ถูกต้อง: {currentQuestion.response.correctOrder.map((index) => currentQuestion.response?.type === 'ordering' ? currentQuestion.response.items[index] : '').join(' → ')}</p>
                    )}
                    {currentQuestion.response?.type === 'true_false_group' && (
                      <ul className="mt-1 list-disc pl-4">
                        {currentQuestion.response.statements.map((statement, index) => (
                          <li key={`${currentQuestion.id}-answer-${index}`}>{statement.isTrue ? 'ใช่' : 'ไม่ใช่'} — {statement.text}</li>
                        ))}
                      </ul>
                    )}
                    <p className="mt-1">{currentQuestion.explanationTh || 'ลองอธิบายเหตุผลของคำตอบด้วยคำพูดของตัวเอง'}</p>
                  </div>
                )}
              </div>
              {hasAnswered && (
                questionIndex + 1 < passportSession.questions.length ? (
                  <button type="button" onClick={moveToNextQuestion} className="w-full rounded-xl bg-sky-700 py-3 text-sm font-black text-white">
                    ข้อต่อไป
                  </button>
                ) : (
                  <button type="button" disabled={saving} onClick={() => void finishSession()} className="w-full rounded-xl bg-emerald-700 py-3 text-sm font-black text-white disabled:opacity-60">
                    {saving ? 'กำลังบันทึกผล...' : 'จบภารกิจและดูผล'}
                  </button>
                )
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {completionNotice && (
                <p role="status" className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs font-semibold text-sky-900">{completionNotice}</p>
              )}
              {tab === 'daily' ? (
                <article className="rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50 to-white p-4 sm:p-5 space-y-3">
                  <div className="flex items-start gap-3">
                    <span className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0"><BookOpen className="w-5 h-5" /></span>
                    <div>
                      <h3 className="text-sm font-black text-slate-900">ภารกิจสั้น 5 ข้อ · ใช้เวลาประมาณ 5 นาที</h3>
                      <p className="text-xs text-slate-600 mt-1">
                        {courseContext
                          ? `เชื่อมกับวิชา ${courseContext.courseTitleTh} จากตารางเรียนวันนี้`
                          : 'เลือกโจทย์ให้เหมาะกับระดับชั้น และนำข้อที่ต้องทบทวนกลับมาให้ทำซ้ำ'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[10px] font-bold text-slate-600">
                    <span className="rounded-lg bg-white border border-slate-200 px-2 py-1">ตอบผิดมีเฉลยอธิบาย</span>
                    <span className="rounded-lg bg-white border border-slate-200 px-2 py-1">กลับมาทบทวนตามกำหนด</span>
                    <span className="rounded-lg bg-white border border-slate-200 px-2 py-1">รางวัลจำกัดวันละครั้ง</span>
                  </div>
                  <button type="button" onClick={() => startSession('daily')} className="w-full rounded-xl bg-sky-700 py-3 text-sm font-black text-white flex items-center justify-center gap-2">
                    <Sparkles className="w-4 h-4" /> เริ่มภารกิจวันนี้
                  </button>
                </article>
              ) : tab === 'onet' ? (
                <article className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-4 sm:p-5 space-y-3">
                  <div className="flex items-start gap-3">
                    <span className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0"><GraduationCap className="w-5 h-5" /></span>
                    <div>
                      <h3 className="text-sm font-black text-slate-900">ฝึกแนว O-NET · {STRAND_NAMES.get(activePracticeStrand)}</h3>
                      <p className="text-xs text-slate-600 mt-1">สร้างโจทย์และภาพใหม่ อ้างอิงโครงสร้างข้อสอบปี 2568 ไม่ใช่ข้อสอบจริงและไม่ส่งคะแนนเข้าผลการเรียน</p>
                    </div>
                  </div>
                  <label className="block space-y-1 text-xs font-bold text-slate-700">
                    วิชา O-NET
                    <select
                      value={activePracticeStrand}
                      onChange={(event) => {
                        const strand = practiceStrands.find((item) => item === event.target.value);
                        if (strand) setSelectedPracticeStrand(strand);
                      }}
                      className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
                    >
                      {practiceStrands.map((strand) => <option key={strand} value={strand}>{STRAND_NAMES.get(strand) || strand}</option>)}
                    </select>
                  </label>
                  <p className="rounded-xl border border-indigo-200 bg-white/80 p-3 text-xs text-indigo-950">
                    มีในคลัง {availablePracticeCount} ข้อ
                    {currentOnetSpec ? ` · รูปแบบอ้างอิง ${onetGradeKey} ปี 2568 มี ${currentOnetSpec.total} ข้อ` : ''}
                    {currentOnetSpec && availablePracticeCount < currentOnetSpec.total
                      ? ' · ยังไม่ครบชุดเต็ม จะเริ่มเป็นแบบฝึกสั้นจากข้อที่มี'
                      : ''}
                  </p>
                  <button
                    type="button"
                    disabled={availablePracticeCount === 0}
                    onClick={() => startSession('onet')}
                    className="w-full rounded-xl bg-indigo-700 py-3 text-sm font-black text-white flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <GraduationCap className="w-4 h-4" />
                    {hasCompleteOnetPaper && currentOnetSpec
                      ? `เริ่มชุดเต็ม ${currentOnetSpec.total} ข้อ`
                      : `เริ่มฝึก ${practiceLimit} ข้อ`}
                  </button>
                </article>
              ) : (
                <article className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-4 sm:p-5 space-y-3">
                  <div className="flex items-start gap-3">
                    <span className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0"><BookOpen className="w-5 h-5" /></span>
                    <div>
                      <h3 className="text-sm font-black text-slate-900">ข้อสอบเสริมของโรงเรียน · {STRAND_NAMES.get(activePracticeStrand)}</h3>
                      <p className="text-xs text-slate-600 mt-1">ชุดเสริมสำหรับสังคม สุขศึกษา ศิลปะ และการงานอาชีพ แยกจากข้อสอบ O-NET</p>
                    </div>
                  </div>
                  <label className="block space-y-1 text-xs font-bold text-slate-700">
                    วิชาเสริม
                    <select
                      value={activePracticeStrand}
                      onChange={(event) => {
                        const strand = practiceStrands.find((item) => item === event.target.value);
                        if (strand) setSelectedPracticeStrand(strand);
                      }}
                      className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
                    >
                      {practiceStrands.map((strand) => <option key={strand} value={strand}>{STRAND_NAMES.get(strand) || strand}</option>)}
                    </select>
                  </label>
                  <p className="rounded-xl border border-amber-200 bg-white/80 p-3 text-xs text-amber-950">
                    มีในคลัง {availablePracticeCount} ข้อ · จำนวนนี้เป็นแบบฝึกเสริม ไม่ใช่จำนวนข้อสอบ O-NET
                  </p>
                  <button
                    type="button"
                    disabled={availablePracticeCount === 0}
                    onClick={() => startSession('supplemental')}
                    className="w-full rounded-xl bg-amber-700 py-3 text-sm font-black text-white flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <BookOpen className="w-4 h-4" /> เริ่มข้อสอบเสริม {practiceLimit} ข้อ
                  </button>
                </article>
              )}
              {answeredToday && (
                <p className="text-center text-[11px] text-emerald-700 font-bold flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> รับรางวัลการเรียนวันนี้แล้ว · ยังฝึกเพิ่มได้โดยไม่รับรางวัลซ้ำ
                </p>
              )}
              <p className="text-center text-[10px] text-slate-500 flex items-center justify-center gap-1">
                <AlertCircle className="w-3 h-3" /> การเล่นเกมไม่แทนการเข้าเรียนจริงหรือการสอบทางการ
              </p>
            </div>
          )}
        </div>
        <footer className="shrink-0 border-t border-amber-100 p-3 flex justify-between items-center gap-3">
          <span className="text-[10px] text-slate-500 flex items-center gap-1"><RotateCcw className="w-3 h-3" /> ทบทวนแบบเว้นระยะ</span>
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700">ปิด</button>
        </footer>
      </section>
    </div>
  );
};
