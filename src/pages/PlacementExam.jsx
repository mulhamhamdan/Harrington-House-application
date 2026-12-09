import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { defaultPlacementQuestionBank, getQuestionsForSubject } from '../data/placementQuestionBank';
import { generateCertificateCode, CEFR_LEVELS, LEVEL_LABELS } from '../lib/adaptivePlacementEngine';
import StaffLogin from '../components/placement/StaffLogin';
import PlacementQuizEngine from '../components/placement/PlacementQuizEngine';
import PlacementCertificate from '../components/placement/PlacementCertificate';
import LiveSessionMonitor from '../components/placement/LiveSessionMonitor';
import StudentSessionJoin from '../components/placement/StudentSessionJoin';
import AdminDashboard from '../components/placement/AdminDashboard';
import { Users, UserCheck, PlusCircle, KeyRound, Award, Shield, ArrowLeft, Globe } from 'lucide-react';
import { createClient, SUPABASE_URL, SUPABASE_ANON_KEY } from '../lib/supabaseClient.js';
import { sanitizePhoneInput } from '../utils/phoneInput.js';

const insforgeClient = createClient();

export default function PlacementExam({ onNavigateEnrol }) {
  const { language, isRtl, t } = useLanguage();
  
  // App View Mode: 'STUDENT_JOIN' | 'STAFF_LOGIN' | 'STAFF_DASHBOARD' | 'TESTING' | 'CERTIFICATE'
  const [viewMode, setViewMode] = useState('STUDENT_JOIN');
  
  // Active Subject Language ('english' | 'spanish')
  const [subjectLanguage, setSubjectLanguage] = useState('english');

  // Staff Auth State
  const [staffUser, setStaffUser] = useState(null);

  // Active Broadcast Session (if staff created a group session)
  const [activeSession, setActiveSession] = useState(null);
  const [sessionTitleInput, setSessionTitleInput] = useState('');
  const [showCreateSessionModal, setShowCreateSessionModal] = useState(false);
  const [showWalkInModal, setShowWalkInModal] = useState(false);

  // Candidate Setup Form Data
  const [candidateForm, setCandidateForm] = useState({
    studentName: '',
    studentPhone: '',
    studentEmail: '',
    initialLevel: 'A2',
    subjectLanguage: 'english',
    sessionCode: null
  });

  // Database ID for active candidate record in placement_exams
  // useRef ensures async callbacks always read the LATEST value (avoids stale closure bug)
  const [candidateDbId, setCandidateDbId] = useState(null);
  const candidateDbIdRef = useRef(null);
  const setDbId = (id) => {
    candidateDbIdRef.current = id;
    setCandidateDbId(id);
  };

  // Current Active Test State
  const [activeLevel, setActiveLevel] = useState('A2');
  const [attemptsHistory, setAttemptsHistory] = useState([]);

  // Final Assessment Result
  const [finalResult, setFinalResult] = useState(null);
  const [isSavingResult, setIsSavingResult] = useState(false);

  // Check URL parameters on mount (?code=HH-XXXX) -> switch to student join
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const codeParam = urlParams.get('code');
    if (codeParam) {
      setViewMode('STUDENT_JOIN');
    }
  }, []);

  // Keep last_activity_at fresh (heartbeat every 60s) and mark abandoned if user leaves mid-test
  useEffect(() => {
    if (viewMode !== 'TESTING' || !candidateDbId) return;

    const heartbeatId = setInterval(() => {
      if (!candidateDbIdRef.current) return;
      insforgeClient.database
        .from('placement_exams')
        .update({ last_activity_at: new Date().toISOString() })
        .eq('id', candidateDbIdRef.current)
        .eq('is_completed', false)
        .then(() => {})
        .catch(() => {});
    }, 60000);

    const handlePageHide = () => {
      const id = candidateDbIdRef.current;
      if (!id) return;
      try {
        fetch(`${SUPABASE_URL}/rest/v1/placement_exams?id=eq.${encodeURIComponent(id)}&is_completed=eq.false`, {
          method: 'PATCH',
          keepalive: true,
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({
            status: 'abandoned',
            last_activity_at: new Date().toISOString(),
          }),
        }).catch(() => {});
      } catch (_) {}
    };

    window.addEventListener('pagehide', handlePageHide);
    return () => {
      clearInterval(heartbeatId);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [viewMode, candidateDbId]);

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
      subjectLanguage: studentData.subjectLanguage || 'english',
      sessionCode: studentData.sessionCode
    });

    // Set subject language from student's choice
    setSubjectLanguage(studentData.subjectLanguage || 'english');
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
          subject_language: studentData.subjectLanguage || 'english',
          current_level: studentData.initialLevel || 'A2',
          current_question_index: 0,
          is_completed: false,
          status: 'in_progress',
          last_activity_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) {
        console.error('Error creating candidate record:', error);
      } else if (data) {
        setDbId(data.id);
      }
    } catch (err) {
      console.error('Error creating candidate record (exception):', err);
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
      const { data, error } = await insforgeClient.database
        .from('placement_exams')
        .insert([{
          student_name: candidateForm.studentName,
          student_phone: candidateForm.studentPhone,
          student_email: candidateForm.studentEmail,
          invigilator_name: staffUser?.invigilatorName || 'Reception Staff',
          initial_level: candidateForm.initialLevel,
          subject_language: subjectLanguage || candidateForm.subjectLanguage || 'english',
          current_level: candidateForm.initialLevel,
          current_question_index: 0,
          is_completed: false,
          status: 'in_progress',
          last_activity_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) {
        console.error('Error creating walk-in candidate record:', error);
      } else if (data) {
        setDbId(data.id);
      }
    } catch (err) {
      console.error('Error creating walk-in candidate record (exception):', err);
    }

    setShowWalkInModal(false);
    setViewMode('TESTING');
  };

  // Handle completed level attempt from Quiz Engine
  const handleAttemptComplete = async ({ levelTested, score, totalQuestions, evaluation, questions: attemptQuestions, userAnswers: attemptAnswers }) => {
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
      if (candidateDbIdRef.current) {
        try {
          await insforgeClient.database
            .from('placement_exams')
            .update({
              current_level: evaluation.nextLevel,
              current_question_index: 0,
              attempts_history: updatedHistory,
              last_activity_at: new Date().toISOString()
            })
            .eq('id', candidateDbIdRef.current);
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
        certificateCode: certCode,
        examDate: new Date().toISOString(),
        // Store questions + answers for error review page
        reviewQuestions: attemptQuestions || [],
        reviewAnswers: attemptAnswers || {}
      };

      setIsSavingResult(true);
      let saveSuccess = false;
      let retryCount = 0;

      while (!saveSuccess && retryCount < 3) {
        try {
          if (candidateDbIdRef.current) {
            // Normal path: update the existing in-progress record
            const { error: updateError } = await insforgeClient.database
              .from('placement_exams')
              .update({
                final_level: evaluation.finalLevel,
                score,
                total_questions: totalQuestions,
                attempts_history: updatedHistory,
                certificate_code: certCode,
                is_completed: true,
                status: 'completed',
                last_activity_at: new Date().toISOString()
              })
              .eq('id', candidateDbIdRef.current);
            
            if (updateError) throw updateError;
            saveSuccess = true;
          } else {
            // Fallback path: initial insert failed, so insert a complete record directly on finish
            const { data, error: insertError } = await insforgeClient.database
              .from('placement_exams')
              .insert([{
                student_name: candidateForm.studentName,
                student_phone: candidateForm.studentPhone,
                student_email: candidateForm.studentEmail,
                invigilator_name: staffUser?.invigilatorName || 'Staff Invigilator',
                initial_level: candidateForm.initialLevel || activeLevel,
                session_code: candidateForm.sessionCode || null,
                subject_language: subjectLanguage || 'english',
                current_level: evaluation.finalLevel,
                final_level: evaluation.finalLevel,
                score,
                total_questions: totalQuestions,
                attempts_history: updatedHistory,
                certificate_code: certCode,
                is_completed: true,
                status: 'completed',
                last_activity_at: new Date().toISOString()
              }])
              .select()
              .single();
              
            if (insertError) throw insertError;
            if (data) setDbId(data.id);
            saveSuccess = true;
          }
        } catch (err) {
          console.error(`DB Save Attempt ${retryCount + 1} failed:`, err);
          retryCount++;
          if (retryCount >= 3) {
            alert(isRtl 
              ? 'تنبيه: يوجد ضعف مفاجئ في الاتصال بالشبكة حال دون رفع النتيجة. يرجى إبلاغ مسؤول الاستقبال بتوثيق الشهادة فوراً في الدفتر.'
              : 'Warning: Network connection dropped preventing save. Please inform reception immediately to document your result.'
            );
          } else {
            // Wait 1.5s then retry
            await new Promise(r => setTimeout(r, 1500));
          }
        }
      }

      setIsSavingResult(false);
      setFinalResult(resultObj);
      setViewMode('CERTIFICATE');
    }
  };

  const handleResetSession = () => {
    setCandidateForm({ studentName: '', studentPhone: '', studentEmail: '', initialLevel: 'A2', sessionCode: null });
    setAttemptsHistory([]);
    setFinalResult(null);
    setDbId(null);
    setShowWalkInModal(false);
    setShowCreateSessionModal(false);
    setViewMode(staffUser ? 'STAFF_DASHBOARD' : 'STUDENT_JOIN');
  };

  // Active Questions for current test level and subject
  const currentQuestions = getQuestionsForSubject(subjectLanguage, activeLevel);

  return (
    <div>
      {/* Page Hero Banner */}
      <section className="hero" style={{ padding: '4rem 0 3rem' }}>
        <div className="container" style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <div style={{ marginBottom: '0.5rem' }}>
                <span className="eyebrow hero-eyebrow">
                  {isRtl ? 'نظام تحديد المستوى الرسمي المعتمد' : 'OFFICIAL PLACEMENT ASSESSMENT PORTAL'}
                </span>
              </div>

              <h1 className="heading-xl">
                {isRtl ? 'اختبار تحديد المستوى اللغوي' : 'Language Placement Test & Certification'}
              </h1>
              <p className="hero-lead" style={{ margin: 0 }}>
                {isRtl ? 'منصة الاختبارات الفردية والجماعية المعتمدة لحساب المستوى طبقاً للإطار الأوروبي CEFR.' : 'Official individual & group language placement assessment platform accredited per CEFR standards.'}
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

          {/* VIEW 3: ENTERPRISE ADMIN & STAFF DASHBOARD */}
          {viewMode === 'STAFF_DASHBOARD' && staffUser && (
            <AdminDashboard
              staffUser={staffUser}
              onLogout={() => {
                setStaffUser(null);
                setViewMode('STUDENT_JOIN');
              }}
              onSelectCandidateCertificate={(cand) => {
                setCandidateForm({ studentName: cand.student_name, studentPhone: cand.student_phone, studentEmail: cand.student_email || '' });
                setFinalResult({
                  finalLevel: cand.final_level || cand.current_level,
                  score: cand.score,
                  totalQuestions: cand.total_questions || 50,
                  certificateCode: cand.certificate_code,
                  attemptsHistory: cand.attempts_history || [],
                  examDate: cand.created_at || null
                });
                const candLanguage = cand.subject_language ? cand.subject_language.toLowerCase() : (cand.total_questions === 35 ? 'spanish' : 'english');
                setSubjectLanguage(candLanguage);
                setViewMode('CERTIFICATE');
              }}
              onCreateWalkInTest={() => setShowWalkInModal(true)}
              isRtl={isRtl}
            />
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

          {/* WALK-IN CANDIDATE REGISTRATION MODAL */}
          {showWalkInModal && (
            <div className="modal-overlay">
              <div className="modal-box" style={{ maxWidth: '440px', direction: isRtl ? 'rtl' : 'ltr' }}>
                <h3 style={{ fontFamily: 'var(--font-display)', color: 'var(--navy)', marginBottom: '1rem' }}>
                  {isRtl ? 'تسجيل طالب زائر للاختبار الفردي بالاستقبال' : 'Register Walk-In Candidate'}
                </h3>

                <form onSubmit={handleStartWalkInTest}>
                  <div className="form-group mb-2">
                    <label className="form-label">{isRtl ? 'اسم الطالب الكامل' : 'Student Full Name'}</label>
                    <input 
                      type="text"
                      className="form-input"
                      placeholder={isRtl ? 'اسم الطالب' : 'Student Name'}
                      value={candidateForm.studentName}
                      onChange={(e) => setCandidateForm({...candidateForm, studentName: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group mb-2">
                    <label className="form-label">{isRtl ? 'رقم الهاتف' : 'Phone Number'}</label>
                    <input 
                      type="tel"
                      inputMode="tel"
                      className="form-input"
                      placeholder={isRtl ? 'الهاتف' : 'Phone'}
                      value={candidateForm.studentPhone}
                      onChange={(e) => setCandidateForm({...candidateForm, studentPhone: sanitizePhoneInput(e.target.value)})}
                      required
                    />
                  </div>

                  <div className="form-group mb-3">
                    <label className="form-label">{isRtl ? 'لغة الاختبار المستهدفة' : 'Exam Target Language'}</label>
                    <select
                      className="form-input"
                      value={subjectLanguage}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSubjectLanguage(val);
                        setCandidateForm({...candidateForm, subjectLanguage: val});
                      }}
                      style={{ fontWeight: 600, cursor: 'pointer' }}
                    >
                      <option value="english">English (الإنجليزية)</option>
                      <option value="spanish">Español (الإسبانية)</option>
                      <option value="german">Deutsch (الألمانية)</option>
                      <option value="french">Français (الفرنسية)</option>
                    </select>
                  </div>

                  {/* Initial Level: only relevant for English adaptive test */}
                  {subjectLanguage === 'english' && (
                    <div className="form-group mb-4">
                      <label className="form-label">{isRtl ? 'المستوى الافتراضي الأولي' : 'Initial Starting Level'}</label>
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
                  )}

                  <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                    <button 
                      type="button" 
                      onClick={() => setShowWalkInModal(false)}
                      className="btn btn-outline"
                    >
                      {isRtl ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button type="submit" className="btn btn-gold">
                      {isRtl
                        ? `بدء اختبار ${
                            subjectLanguage === 'german' ? 'الألمانية' :
                            subjectLanguage === 'spanish' ? 'الإسبانية' :
                            subjectLanguage === 'french' ? 'الفرنسية' : 'الإنجليزية'}`
                        : `Launch ${
                            subjectLanguage === 'german' ? 'German' :
                            subjectLanguage === 'spanish' ? 'Spanish' :
                            subjectLanguage === 'french' ? 'French' : 'English'
                          } Test`}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* VIEW 4: ACTIVE 1-BY-1 ADAPTIVE EXAM */}
          {viewMode === 'TESTING' && (
            <div>
              {isSavingResult ? (
                <div style={{ textAlign: 'center', padding: '5rem 2rem', background: '#fff', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.05)', maxWidth: '600px', margin: '2rem auto' }}>
                  <div className="spinner" style={{ borderColor: 'var(--gold) transparent var(--gold) transparent', width: '48px', height: '48px', borderRightColor: 'transparent', borderRadius: '50%', borderStyle: 'solid', borderWidth: '4px', animation: 'spin 1s linear infinite', margin: '0 auto 1.5rem' }}></div>
                  <h3 style={{ color: 'var(--navy)', fontFamily: 'var(--font-display)', marginBottom: '0.5rem' }}>
                    {isRtl ? 'جاري توثيق واعتماد النتيجة النهائية...' : 'Recording Your Official Results...'}
                  </h3>
                  <p style={{ color: 'var(--ink-muted)', fontSize: '0.95rem' }}>
                    {isRtl ? 'الرجاء عدم إغلاق هذه الصفحة لتجنب ضياع بيانات الاختبار.' : 'Please do not close or refresh this page to avoid losing your test data.'}
                  </p>
                </div>
              ) : (
                <PlacementQuizEngine
                  key={`${subjectLanguage}_${activeLevel}`}
                  currentLevel={activeLevel}
                  subjectLanguage={subjectLanguage}
                  questions={currentQuestions}
                  onAttemptComplete={handleAttemptComplete}
                  onQuestionChange={async (newIndex) => {
                    const activeId = candidateDbIdRef.current;
                    if (activeId) {
                      try {
                        await insforgeClient.database
                          .from('placement_exams')
                          .update({
                            current_question_index: newIndex,
                            current_level: activeLevel,
                            last_activity_at: new Date().toISOString()
                          })
                          .eq('id', activeId);
                      } catch (err) {
                        console.warn('Live progress update notice:', err);
                      }
                    }
                  }}
                  isRtl={isRtl}
                />
              )}
            </div>
          )}

          {/* VIEW 5: OFFICIAL PRINTABLE CERTIFICATE */}
          {viewMode === 'CERTIFICATE' && finalResult && (
            <div>
              <PlacementCertificate
                candidateData={{
                  ...candidateForm,
                  invigilatorName: staffUser?.invigilatorName || 'Official Invigilator',
                  certificateCode: finalResult.certificateCode,
                  examDate: finalResult.examDate || null
                }}
                assessmentResult={finalResult}
                reviewQuestions={finalResult.reviewQuestions || []}
                reviewAnswers={finalResult.reviewAnswers || {}}
                subjectLanguage={subjectLanguage}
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
