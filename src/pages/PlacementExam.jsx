import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { defaultPlacementQuestionBank } from '../data/placementQuestionBank';
import { generateCertificateCode, CEFR_LEVELS, LEVEL_LABELS } from '../lib/adaptivePlacementEngine';
import StaffLogin from '../components/placement/StaffLogin';
import PlacementQuizEngine from '../components/placement/PlacementQuizEngine';
import PlacementCertificate from '../components/placement/PlacementCertificate';
import LiveSessionMonitor from '../components/placement/LiveSessionMonitor';
import StudentSessionJoin from '../components/placement/StudentSessionJoin';
import { Users, UserCheck, PlusCircle, KeyRound, Award, Shield, ArrowLeft } from 'lucide-react';
import { createClient } from '@insforge/sdk';

// Initialize InsForge client for DB persistence
const insforgeUrl = import.meta.env.VITE_INSFORGE_URL || 'https://67zrw32e.eu-central.insforge.app';
const insforgeKey = import.meta.env.VITE_INSFORGE_API_KEY || 'ik_32eb4cc6e9e9870471e8a0f655468b7f';
const insforgeClient = createClient({ baseUrl: insforgeUrl, anonKey: insforgeKey });

export default function PlacementExam({ onNavigateEnrol }) {
  const { language, isRtl, t } = useLanguage();
  
  // App View Mode: 'STUDENT_JOIN' | 'STAFF_LOGIN' | 'STAFF_DASHBOARD' | 'TESTING' | 'CERTIFICATE'
  const [viewMode, setViewMode] = useState('STUDENT_JOIN');
  
  // Staff Auth State
  const [staffUser, setStaffUser] = useState(null);

  // Active Broadcast Session (if staff created a group session)
  const [activeSession, setActiveSession] = useState(null);
  const [sessionTitleInput, setSessionTitleInput] = useState('');
  const [showCreateSessionModal, setShowCreateSessionModal] = useState(false);

  // Candidate Setup Form Data
  const [candidateForm, setCandidateForm] = useState({
    studentName: '',
    studentPhone: '',
    studentEmail: '',
    initialLevel: 'A2',
    sessionCode: null
  });

  // Database ID for active candidate record in placement_exams
  const [candidateDbId, setCandidateDbId] = useState(null);

  // Current Active Test State
  const [activeLevel, setActiveLevel] = useState('A2');
  const [attemptsHistory, setAttemptsHistory] = useState([]);

  // Final Assessment Result
  const [finalResult, setFinalResult] = useState(null);

  // Check URL parameters on mount (?code=HH-XXXX) -> switch to student join
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const codeParam = urlParams.get('code');
    if (codeParam) {
      setViewMode('STUDENT_JOIN');
    }
  }, []);

  // Staff creates a new Group Exam Session
  const handleCreateGroupSession = async (e) => {
    e.preventDefault();
    if (!staffUser) return;

    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const sessionCode = `HH-${randomNum}`;
    const title = sessionTitleInput.trim() || (isRtl ? 'جلسة امتحانات المستوى الجماعية' : 'Group Placement Exam Session');

    try {
      const { data, error } = await insforgeClient.database
        .from('exam_sessions')
        .insert([{
          session_code: sessionCode,
          title,
          invigilator_name: staffUser.invigilatorName,
          default_level: 'A2',
          status: 'ACTIVE'
        }])
        .select()
        .single();

      if (!error && data) {
        setActiveSession(data);
        setShowCreateSessionModal(false);
        setSessionTitleInput('');
      }
    } catch (err) {
      console.warn('Error creating session:', err);
    }
  };

  // Student joins a session successfully via StudentSessionJoin component
  const handleStudentJoinSuccess = async (studentData) => {
    setCandidateForm({
      studentName: studentData.studentName,
      studentPhone: studentData.studentPhone,
      studentEmail: studentData.studentEmail,
      initialLevel: studentData.initialLevel || 'A2',
      sessionCode: studentData.sessionCode
    });

    setActiveLevel(studentData.initialLevel || 'A2');
    setAttemptsHistory([]);

    // Create candidate record in DB
    try {
      const { data, error } = await insforgeClient.database
        .from('placement_exams')
        .insert([{
          student_name: studentData.studentName,
          student_phone: studentData.studentPhone,
          student_email: studentData.studentEmail,
          invigilator_name: studentData.invigilatorName || 'Staff Invigilator',
          initial_level: studentData.initialLevel || 'A2',
          session_code: studentData.sessionCode,
          current_level: studentData.initialLevel || 'A2',
          current_question_index: 0,
          is_completed: false
        }])
        .select()
        .single();

      if (!error && data) {
        setCandidateDbId(data.id);
      }
    } catch (err) {
      console.warn('Error creating candidate record:', err);
    }

    setViewMode('TESTING');
  };

  // Staff starts an individual walk-in test directly at reception desk
  const handleStartWalkInTest = async (e) => {
    e.preventDefault();
    if (!candidateForm.studentName || !candidateForm.studentPhone) return;

    setActiveLevel(candidateForm.initialLevel);
    setAttemptsHistory([]);

    try {
      const { data } = await insforgeClient.database
        .from('placement_exams')
        .insert([{
          student_name: candidateForm.studentName,
          student_phone: candidateForm.studentPhone,
          student_email: candidateForm.studentEmail,
          invigilator_name: staffUser?.invigilatorName || 'Reception Staff',
          initial_level: candidateForm.initialLevel,
          current_level: candidateForm.initialLevel,
          current_question_index: 0,
          is_completed: false
        }])
        .select()
        .single();

      if (data) setCandidateDbId(data.id);
    } catch (err) {
      console.warn('DB record notice:', err);
    }

    setViewMode('TESTING');
  };

  // Handle completed level attempt from Quiz Engine
  const handleAttemptComplete = async ({ levelTested, score, totalQuestions, evaluation }) => {
    const newAttempt = {
      level: levelTested,
      score,
      totalQuestions,
      action: evaluation.action,
      timestamp: new Date().toISOString()
    };
    const updatedHistory = [...attemptsHistory, newAttempt];
    setAttemptsHistory(updatedHistory);

    if (evaluation.action === 'DEMOTE' || evaluation.action === 'PROMOTE') {
      setActiveLevel(evaluation.nextLevel);
      if (candidateDbId) {
        try {
          await insforgeClient.database
            .from('placement_exams')
            .update({
              current_level: evaluation.nextLevel,
              current_question_index: 0,
              attempts_history: updatedHistory
            })
            .eq('id', candidateDbId);
        } catch (err) {
          console.warn('DB level shift notice:', err);
        }
      }
    } else {
      // CONFIRMED! Final Level Established
      const certCode = generateCertificateCode();
      const resultObj = {
        finalLevel: evaluation.finalLevel,
        score,
        totalQuestions,
        attemptsHistory: updatedHistory,
        certificateCode: certCode
      };

      setFinalResult(resultObj);
      setViewMode('CERTIFICATE');

      // Update record in InsForge DB
      if (candidateDbId) {
        try {
          await insforgeClient.database
            .from('placement_exams')
            .update({
              final_level: evaluation.finalLevel,
              score,
              total_questions: totalQuestions,
              attempts_history: updatedHistory,
              certificate_code: certCode,
              is_completed: true
            })
            .eq('id', candidateDbId);
        } catch (err) {
          console.warn('InsForge DB update notice:', err);
        }
      }
    }
  };

  const handleResetSession = () => {
    setCandidateForm({ studentName: '', studentPhone: '', studentEmail: '', initialLevel: 'A2', sessionCode: null });
    setAttemptsHistory([]);
    setFinalResult(null);
    setCandidateDbId(null);
    setViewMode(staffUser ? 'STAFF_DASHBOARD' : 'STUDENT_JOIN');
  };

  // Active Questions for current test level
  const currentQuestions = defaultPlacementQuestionBank[activeLevel] || defaultPlacementQuestionBank['A2'];

  return (
    <div>
      {/* Page Hero Banner */}
      <section className="hero" style={{ padding: '4rem 0 3rem' }}>
        <div className="container" style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <span className="eyebrow hero-eyebrow">
                {isRtl ? 'نظام تحديد المستوى الرسمي المزدوج' : 'DUAL PLACEMENT ASSESSMENT PORTAL'}
              </span>
              <h1 className="heading-xl">
                {isRtl ? 'اختبار تحديد مستوى اللغة الإنجليزية' : 'English Placement Test & Certification'}
              </h1>
              <p className="hero-lead" style={{ margin: 0 }}>
                {isRtl 
                  ? 'منصة الاختبارات التكيفية الفردية والجماعية المعتمدة لحساب المستوى طبقاً للإطار الأوروبي CEFR.' 
                  : 'Individual walk-in & multi-student concurrent adaptive assessment system.'}
              </p>
            </div>

            {/* Staff Authentication Switch */}
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              {staffUser ? (
                <div style={{ background: 'rgba(255,255,255,0.12)', padding: '0.5rem 1rem', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.2)', color: 'white', fontSize: '0.85rem' }}>
                  <span style={{ color: 'var(--gold)', fontWeight: 600 }}>{staffUser.invigilatorName}</span>
                  <button 
                    onClick={() => { setStaffUser(null); setActiveSession(null); setViewMode('STUDENT_JOIN'); }}
                    style={{ marginLeft: isRtl ? 0 : '0.75rem', marginRight: isRtl ? '0.75rem' : 0, background: 'none', border: 'none', color: 'rgba(255,255,255,0.7)', cursor: 'pointer', textDecoration: 'underline', fontSize: '0.75rem' }}
                  >
                    {isRtl ? 'خروج' : 'Logout'}
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setViewMode('STAFF_LOGIN')}
                  className="btn btn-gold"
                  style={{ fontSize: '0.85rem', padding: '0.5rem 1.25rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Shield size={16} /> {isRtl ? 'دخول المشرف / المعلم' : 'Staff Portal Login'}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Body */}
      <section className="section" style={{ background: 'var(--cream)', minHeight: '600px' }}>
        <div className="container">

          {/* VIEW 1: STUDENT SESSION JOIN (Default for Candidates) */}
          {viewMode === 'STUDENT_JOIN' && (
            <StudentSessionJoin
              onJoinSuccess={handleStudentJoinSuccess}
              onSwitchToStaff={() => setViewMode('STAFF_LOGIN')}
              isRtl={isRtl}
            />
          )}

          {/* VIEW 2: STAFF LOGIN SCREEN */}
          {viewMode === 'STAFF_LOGIN' && (
            <div style={{ maxWidth: '520px', margin: '0 auto' }}>
              <div style={{ marginBottom: '1rem' }}>
                <button 
                  onClick={() => setViewMode('STUDENT_JOIN')}
                  className="btn btn-outline"
                  style={{ fontSize: '0.8rem', padding: '0.35rem 0.85rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                >
                  <ArrowLeft size={14} className={isRtl ? 'rtl-flip' : ''} /> {isRtl ? 'العودة لصفحة دخول الطلاب' : 'Back to Candidate Join'}
                </button>
              </div>

              <StaffLogin
                onLoginSuccess={(user) => {
                  setStaffUser(user);
                  setViewMode('STAFF_DASHBOARD');
                }}
                isRtl={isRtl}
              />
            </div>
          )}

          {/* VIEW 3: STAFF DASHBOARD (Select Walk-in 1-on-1 or Group Session) */}
          {viewMode === 'STAFF_DASHBOARD' && staffUser && (
            <div>
              {activeSession ? (
                /* LIVE MONITOR VIEW FOR ACTIVE GROUP SESSION */
                <LiveSessionMonitor
                  session={activeSession}
                  onCloseSession={() => setActiveSession(null)}
                  onSelectCandidateCertificate={(cand) => {
                    setCandidateForm({ studentName: cand.student_name, studentPhone: cand.student_phone, studentEmail: cand.student_email || '' });
                    setFinalResult({
                      finalLevel: cand.final_level,
                      score: cand.score,
                      totalQuestions: cand.total_questions || 50,
                      certificateCode: cand.certificate_code,
                      attemptsHistory: cand.attempts_history || []
                    });
                    setViewMode('CERTIFICATE');
                  }}
                  isRtl={isRtl}
                />
              ) : (
                /* MODE SELECTION CARDS: WALK-IN VS GROUP SESSION */
                <div style={{ maxWidth: '800px', margin: '0 auto', direction: isRtl ? 'rtl' : 'ltr' }}>
                  
                  <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                    <span className="eyebrow">{isRtl ? 'لوحة تحكم المشرف' : 'INVIGILATOR COMMAND CENTER'}</span>
                    <h2 className="heading-lg" style={{ color: 'var(--navy)', margin: '0.5rem 0' }}>
                      {isRtl ? 'اختر نمط إجراء الاختبارات' : 'Select Placement Test Operation Mode'}
                    </h2>
                    <p style={{ color: 'var(--ink-muted)' }}>
                      {isRtl ? 'يمكنك إنشاء جلسة اختبارات جماعية لعدة طلاب أو تسجيل طالب فردي في الاستقبال' : 'Launch a multi-student group session with code broadcast or start a walk-in 1-on-1 test.'}
                    </p>
                  </div>

                  <div className="grid-2 gap-4">
                    
                    {/* MODE A: GROUP BROADCAST SESSION */}
                    <div className="card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderTop: '4px solid var(--gold)', boxShadow: 'var(--shadow-md)' }}>
                      <div>
                        <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--cream)', border: '1px solid var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem', color: 'var(--navy)' }}>
                          <Users size={24} style={{ color: 'var(--gold)' }} />
                        </div>
                        <h3 className="heading-md" style={{ color: 'var(--navy)', marginBottom: '0.5rem' }}>
                          {isRtl ? 'جلسة اختبارات جماعية' : 'Group Session Broadcast'}
                        </h3>
                        <p style={{ fontSize: '0.88rem', color: 'var(--ink-muted)', lineHeight: 1.5, marginBottom: '1.5rem' }}>
                          {isRtl 
                            ? 'أنشئ رمز دخول 6 أرقام (مثل HH-8921) وشاركه مع مجموعة طلاب لإجراء الاختبار في نفس الوقت مع شاشة متابعة لحظية.' 
                            : 'Generate a 6-digit session code (e.g. HH-8921) to broadcast to dozens of candidates with live progress monitoring.'}
                        </p>
                      </div>

                      <button 
                        onClick={() => setShowCreateSessionModal(true)}
                        className="btn btn-navy w-full"
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                      >
                        <PlusCircle size={18} /> {isRtl ? 'إنشاء جلسة جماعية جديدة' : 'Create Group Test Session'}
                      </button>
                    </div>

                    {/* MODE B: INDIVIDUAL WALK-IN TEST */}
                    <div className="card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderTop: '4px solid var(--navy)', boxShadow: 'var(--shadow-md)' }}>
                      <div>
                        <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--cream)', border: '1px solid var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem', color: 'var(--navy)' }}>
                          <UserCheck size={24} style={{ color: 'var(--navy)' }} />
                        </div>
                        <h3 className="heading-md" style={{ color: 'var(--navy)', marginBottom: '0.5rem' }}>
                          {isRtl ? 'اختبار فردي مباشر بالاستقبال' : 'Individual Walk-In Test'}
                        </h3>
                        <p style={{ fontSize: '0.88rem', color: 'var(--ink-muted)', lineHeight: 1.5, marginBottom: '1.5rem' }}>
                          {isRtl 
                            ? 'سجّل بيانات طالب زائر بالاستقبال مباشرة على جهاز المركز وابدأ معه اختبار الـ 50 سؤالاً فوراً.' 
                            : 'Register a single front-desk candidate directly on the center PC/tablet and launch their individual 50-Q test.'}
                        </p>
                      </div>

                      <form onSubmit={handleStartWalkInTest}>
                        <div className="form-group mb-2">
                          <input 
                            type="text"
                            className="form-input"
                            placeholder={isRtl ? 'اسم الطالب الكامل' : 'Student Full Name'}
                            value={candidateForm.studentName}
                            onChange={(e) => setCandidateForm({...candidateForm, studentName: e.target.value})}
                            required
                          />
                        </div>
                        <div className="form-group mb-2">
                          <input 
                            type="tel"
                            className="form-input"
                            placeholder={isRtl ? 'رقم الهاتف' : 'Phone Number'}
                            value={candidateForm.studentPhone}
                            onChange={(e) => setCandidateForm({...candidateForm, studentPhone: e.target.value})}
                            required
                          />
                        </div>
                        <div className="form-group mb-3">
                          <select
                            className="form-input"
                            value={candidateForm.initialLevel}
                            onChange={(e) => setCandidateForm({...candidateForm, initialLevel: e.target.value})}
                            style={{ fontWeight: 600, cursor: 'pointer' }}
                          >
                            <option value="A2">A2</option>
                            <option value="B1">B1</option>
                            <option value="B2">B2</option>
                            <option value="C1">C1</option>
                          </select>
                        </div>
                        <button type="submit" className="btn btn-gold w-full">
                          {isRtl ? `بدء اختبار مستوى ${candidateForm.initialLevel}` : `Launch Level ${candidateForm.initialLevel} Test`}
                        </button>
                      </form>
                    </div>

                  </div>

                </div>
              )}
            </div>
          )}

          {/* CREATE SESSION MODAL */}
          {showCreateSessionModal && (
            <div className="modal-overlay">
              <div className="modal-box" style={{ maxWidth: '480px', direction: isRtl ? 'rtl' : 'ltr' }}>
                <h3 style={{ fontFamily: 'var(--font-display)', color: 'var(--navy)', marginBottom: '1rem' }}>
                  {isRtl ? 'إنشاء جلسة امتحانات جماعية جديدة' : 'Create New Group Exam Session'}
                </h3>
                
                <form onSubmit={handleCreateGroupSession}>
                  <div className="form-group mb-4">
                    <label className="form-label">{isRtl ? 'عنوان الجلسة (مثال: اختبار الفوج المالي 104)' : 'Session Title (e.g. Morning Batch #104)'}</label>
                    <input 
                      type="text"
                      className="form-input"
                      placeholder={isRtl ? 'أدخل عنوان الجلسة' : 'Enter session description'}
                      value={sessionTitleInput}
                      onChange={(e) => setSessionTitleInput(e.target.value)}
                      required
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                    <button 
                      type="button" 
                      onClick={() => setShowCreateSessionModal(false)}
                      className="btn btn-outline"
                    >
                      {isRtl ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button type="submit" className="btn btn-gold">
                      {isRtl ? 'توليد الرمز وبدء الجلسة' : 'Generate Code & Launch'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* VIEW 4: ACTIVE 1-BY-1 ADAPTIVE EXAM */}
          {viewMode === 'TESTING' && (
            <div>
              <PlacementQuizEngine
                key={activeLevel}
                currentLevel={activeLevel}
                questions={currentQuestions}
                onAttemptComplete={handleAttemptComplete}
                onQuestionChange={async (newIndex) => {
                  if (candidateDbId) {
                    try {
                      await insforgeClient.database
                        .from('placement_exams')
                        .update({
                          current_question_index: newIndex,
                          current_level: activeLevel
                        })
                        .eq('id', candidateDbId);
                    } catch (err) {
                      console.warn('Live progress update notice:', err);
                    }
                  }
                }}
                isRtl={isRtl}
              />
            </div>
          )}

          {/* VIEW 5: OFFICIAL PRINTABLE CERTIFICATE */}
          {viewMode === 'CERTIFICATE' && finalResult && (
            <div>
              <PlacementCertificate
                candidateData={{
                  ...candidateForm,
                  invigilatorName: staffUser?.invigilatorName || 'Official Invigilator',
                  certificateCode: finalResult.certificateCode
                }}
                assessmentResult={finalResult}
                onReset={handleResetSession}
                onNavigateEnrol={onNavigateEnrol}
                isRtl={isRtl}
                t={t}
              />
            </div>
          )}

        </div>
      </section>
    </div>
  );
}
