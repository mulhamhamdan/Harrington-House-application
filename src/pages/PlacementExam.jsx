import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { defaultPlacementQuestionBank } from '../data/placementQuestionBank';
import { generateCertificateCode, CEFR_LEVELS, LEVEL_LABELS } from '../lib/adaptivePlacementEngine';
import StaffLogin from '../components/placement/StaffLogin';
import PlacementQuizEngine from '../components/placement/PlacementQuizEngine';
import PlacementCertificate from '../components/placement/PlacementCertificate';
import { User, Phone, Mail, Award, CheckCircle2, RefreshCw } from 'lucide-react';
import { createClient } from '@insforge/sdk';

// Initialize InsForge client for DB persistence
const insforgeUrl = import.meta.env.VITE_INSFORGE_URL || 'https://67zrw32e.eu-central.insforge.app';
const insforgeKey = import.meta.env.VITE_INSFORGE_API_KEY || 'ik_32eb4cc6e9e9870471e8a0f655468b7f';
const insforgeClient = createClient({ baseUrl: insforgeUrl, anonKey: insforgeKey });

export default function PlacementExam({ onNavigateEnrol }) {
  const { language, isRtl, t } = useLanguage();
  
  // Staff Auth State
  const [staffUser, setStaffUser] = useState(null);

  // Flow Step: 'SETUP' | 'TESTING' | 'CERTIFICATE'
  const [flowStep, setFlowStep] = useState('SETUP');

  // Candidate Setup Form Data
  const [candidateForm, setCandidateForm] = useState({
    studentName: '',
    studentPhone: '',
    studentEmail: '',
    initialLevel: 'A2'
  });

  // Current Active Test State
  const [activeLevel, setActiveLevel] = useState('A2');
  const [attemptsHistory, setAttemptsHistory] = useState([]);

  // Final Assessment Result
  const [finalResult, setFinalResult] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Handle Candidate Form Submit -> Start Test Session
  const handleStartCandidateTest = (e) => {
    e.preventDefault();
    if (!candidateForm.studentName || !candidateForm.studentPhone) return;

    setActiveLevel(candidateForm.initialLevel);
    setAttemptsHistory([]);
    setFlowStep('TESTING');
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

    if (evaluation.action === 'DEMOTE') {
      setActiveLevel(evaluation.nextLevel);
    } else if (evaluation.action === 'PROMOTE') {
      setActiveLevel(evaluation.nextLevel);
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
      setFlowStep('CERTIFICATE');

      // Persist to InsForge DB
      try {
        setIsSaving(true);
        await insforgeClient.database.from('placement_exams').insert([{
          student_name: candidateForm.studentName,
          student_phone: candidateForm.studentPhone,
          student_email: candidateForm.studentEmail,
          invigilator_name: staffUser?.invigilatorName || 'Staff Invigilator',
          initial_level: candidateForm.initialLevel,
          final_level: evaluation.finalLevel,
          score,
          total_questions: totalQuestions,
          attempts_history: updatedHistory,
          certificate_code: certCode
        }]);
      } catch (err) {
        console.warn('InsForge DB save notice:', err);
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleResetSession = () => {
    setCandidateForm({ studentName: '', studentPhone: '', studentEmail: '', initialLevel: 'A2' });
    setAttemptsHistory([]);
    setFinalResult(null);
    setFlowStep('SETUP');
  };

  // 1. Staff Login Screen
  if (!staffUser) {
    return (
      <div className="section" style={{ background: 'var(--cream)', minHeight: '80vh' }}>
        <div className="container">
          <StaffLogin 
            onLoginSuccess={(user) => setStaffUser(user)} 
            isRtl={isRtl} 
          />
        </div>
      </div>
    );
  }

  // Active Questions for current test level
  const currentQuestions = defaultPlacementQuestionBank[activeLevel] || defaultPlacementQuestionBank['A2'];

  return (
    <div>
      {/* Page Hero Banner */}
      <section className="hero" style={{ padding: '4.5rem 0 3.5rem' }}>
        <div className="container" style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
          <span className="eyebrow hero-eyebrow">
            {isRtl ? 'نظام تحديد المستوى الرسمي' : 'OFFICIAL ASSESSMENT PORTAL'}
          </span>
          <h1 className="heading-xl">
            {isRtl ? 'امتحان تحديد مستوى اللغة الإنجليزية' : 'English Placement Exam & CEFR Certification'}
          </h1>
          <p className="hero-lead">
            {isRtl 
              ? 'بوابة الاختبارات التكيفية المعتمدة لمعايرة مستويات الطلاب حسب الإطار الأوروبي المشترك CEFR واستخراج الشهادات الرسمية.' 
              : 'Invigilated adaptive testing platform for candidate proficiency evaluation and official placement certification.'}
          </p>

          {/* Invigilator Status Bar */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '1rem', background: 'rgba(255,255,255,0.1)', padding: '0.5rem 1.25rem', border: '1px solid rgba(255,255,255,0.2)' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--gold)' }}>
              {isRtl ? `المشرف الحالي: ${staffUser.invigilatorName}` : `Active Invigilator: ${staffUser.invigilatorName}`}
            </span>
            <button 
              onClick={() => setStaffUser(null)}
              style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.7)', cursor: 'pointer', fontSize: '0.75rem', textDecoration: 'underline' }}
            >
              {isRtl ? 'خروج' : 'Logout'}
            </button>
          </div>
        </div>
      </section>

      {/* Main Content Body */}
      <section className="section" style={{ background: 'var(--cream)', minHeight: '600px' }}>
        <div className="container">

          {/* STEP 1: CANDIDATE REGISTRATION & LEVEL SELECTION */}
          {flowStep === 'SETUP' && (
            <div style={{ maxWidth: '640px', margin: '0 auto', direction: isRtl ? 'rtl' : 'ltr' }}>
              <div className="card" style={{ padding: '2.5rem', boxShadow: 'var(--shadow-md)' }}>
                
                <span className="eyebrow">{isRtl ? 'خطوة 1 من 2' : 'STEP 1 OF 2'}</span>
                <h2 className="heading-lg" style={{ marginBottom: '1.5rem' }}>
                  {isRtl ? 'بيانات الطالب واختيار المستوى الأولي' : 'Candidate Registration & Level Selection'}
                </h2>

                <form onSubmit={handleStartCandidateTest}>
                  
                  <div className="form-group">
                    <label className="form-label">{isRtl ? 'اسم الطالب الكامل' : 'Student Full Name *'}</label>
                    <div style={{ position: 'relative' }}>
                      <input 
                        type="text"
                        className="form-input"
                        placeholder={isRtl ? 'مثال: محمد الأمين كاتب' : 'e.g. Sarah Jenkins'}
                        value={candidateForm.studentName}
                        onChange={(e) => setCandidateForm({...candidateForm, studentName: e.target.value})}
                        required
                      />
                    </div>
                  </div>

                  <div className="grid-2 mb-3">
                    <div className="form-group">
                      <label className="form-label">{isRtl ? 'رقم الهاتف' : 'Phone Number *'}</label>
                      <input 
                        type="tel"
                        className="form-input"
                        placeholder="05 / 06 / 07..."
                        value={candidateForm.studentPhone}
                        onChange={(e) => setCandidateForm({...candidateForm, studentPhone: e.target.value})}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">{isRtl ? 'البريد الإلكتروني (اختياري)' : 'Email Address (Optional)'}</label>
                      <input 
                        type="email"
                        className="form-input"
                        placeholder="student@gmail.com"
                        value={candidateForm.studentEmail}
                        onChange={(e) => setCandidateForm({...candidateForm, studentEmail: e.target.value})}
                      />
                    </div>
                  </div>

                  <div className="form-group mb-4">
                    <label className="form-label">{isRtl ? 'مستوى البدء المقترح للاختبار' : 'Initial Placement Level to Start Assessment'}</label>
                    <select 
                      className="form-select"
                      value={candidateForm.initialLevel}
                      onChange={(e) => setCandidateForm({...candidateForm, initialLevel: e.target.value})}
                    >
                      {CEFR_LEVELS.map(lvl => (
                        <option key={lvl} value={lvl}>
                          {LEVEL_LABELS[lvl]?.title || lvl} - {LEVEL_LABELS[lvl]?.desc}
                        </option>
                      ))}
                    </select>
                    <span style={{ fontSize: '0.75rem', color: 'var(--ink-light)', marginTop: '4px', display: 'block' }}>
                      {isRtl 
                        ? 'ملاحظة: سيقوم النظام الذكي آلياً بترقية المستوى (إذا كانت الدرجة ≥ 45) أو خفضه (إذا كانت الدرجة < 25).'
                        : 'Note: The adaptive engine will automatically promote (score ≥ 45) or demote (score < 25) assessment levels.'}
                    </span>
                  </div>

                  <button type="submit" className="btn btn-navy w-full">
                    {isRtl ? 'بدء جلسة الامتحان الآن (50 سؤالاً)' : 'Launch 50-Question Candidate Session'}
                  </button>

                </form>

              </div>
            </div>
          )}

          {/* STEP 2: ACTIVE 1-BY-1 ADAPTIVE EXAM */}
          {flowStep === 'TESTING' && (
            <div>
              <PlacementQuizEngine
                key={activeLevel}
                currentLevel={activeLevel}
                questions={currentQuestions}
                onAttemptComplete={handleAttemptComplete}
                isRtl={isRtl}
              />
            </div>
          )}

          {/* STEP 3: OFFICIAL PRINTABLE CERTIFICATE */}
          {flowStep === 'CERTIFICATE' && finalResult && (
            <div>
              <PlacementCertificate
                candidateData={{
                  ...candidateForm,
                  invigilatorName: staffUser?.invigilatorName,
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
