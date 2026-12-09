import React, { useState, useEffect } from 'react';
import { Users, Copy, Check, RefreshCw, Printer, Shield, ArrowRight, Power, Clock } from 'lucide-react';
import { createClient } from '../../lib/supabaseClient.js';
import { getPlacementExamStatus, getPlacementProgressText } from '../../utils/placementStatus.js';

const insforgeClient = createClient();

export default function LiveSessionMonitor({ 
  session, 
  onCloseSession, 
  onSelectCandidateCertificate, 
  isRtl 
}) {
  const [candidates, setCandidates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Fetch candidates associated with this session code
  const fetchSessionCandidates = async () => {
    try {
      const { data, error } = await insforgeClient.database
        .from('placement_exams')
        .select('*')
        .eq('session_code', session.session_code)
        .order('created_at', { ascending: false });

      if (!error && data) {
        setCandidates(data);
      }
    } catch (err) {
      console.warn('Error fetching candidates:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSessionCandidates();
    let interval;
    if (autoRefresh) {
      interval = setInterval(fetchSessionCandidates, 4000); // Live poll every 4 seconds
    }
    return () => clearInterval(interval);
  }, [session.session_code, autoRefresh]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(session.session_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyLink = () => {
    const fullUrl = `${window.location.origin}/placement?code=${session.session_code}`;
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCloseSession = async () => {
    const confirmClose = window.confirm(
      isRtl 
        ? 'هل أنت تأكد من إنهاء هذه الجلسة وإغلاق كود الدخول أمام جميع الطلاب؟' 
        : 'Are you sure you want to close this session and deactivate candidate access code?'
    );
    if (!confirmClose) return;

    try {
      await insforgeClient.database
        .from('exam_sessions')
        .update({ status: 'CLOSED' })
        .eq('session_code', session.session_code);

      await insforgeClient.database
        .from('placement_exams')
        .update({ status: 'abandoned', last_activity_at: new Date().toISOString() })
        .eq('session_code', session.session_code)
        .eq('is_completed', false);
    } catch (err) {
      console.warn('DB session close notice:', err);
    } finally {
      onCloseSession();
    }
  };

  const closedCodes = session?.status === 'CLOSED' ? new Set([session.session_code]) : null;
  const activeCount = candidates.filter(c => getPlacementExamStatus(c, { closedSessionCodes: closedCodes }) === 'in_progress').length;
  const completedCount = candidates.filter(c => getPlacementExamStatus(c, { closedSessionCodes: closedCodes }) === 'completed').length;

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', direction: isRtl ? 'rtl' : 'ltr' }}>
      
      {/* Top Banner: Active Session Info & Access Code */}
      <div style={{
        background: 'var(--navy)',
        color: 'white',
        borderRadius: '8px',
        padding: '2rem',
        marginBottom: '2rem',
        boxShadow: 'var(--shadow-md)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1.5rem'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <span style={{ 
              background: 'rgba(34, 197, 94, 0.2)', 
              color: '#4ADE80', 
              padding: '0.2rem 0.6rem', 
              borderRadius: '12px', 
              fontSize: '0.75rem', 
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px'
            }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#4ADE80' }} />
              {isRtl ? 'جلسة امتحانات نشطة' : 'SESSION ACTIVE'}
            </span>
            <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.8rem' }}>
              • {session.title}
            </span>
          </div>

          <h2 style={{ color: 'white', margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.5rem' }}>
            {isRtl ? `المشرف: ${session.invigilator_name}` : `Invigilator: ${session.invigilator_name}`}
          </h2>
        </div>

        {/* Large Session Code Box */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.08)',
          border: '1.5px dashed var(--gold)',
          padding: '1rem 1.5rem',
          borderRadius: '8px',
          textAlign: 'center'
        }}>
          <span style={{ fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.15em', textTransform: 'uppercase', display: 'block' }}>
            {isRtl ? 'رمز دخول الطلاب للجلسة' : 'CANDIDATE ACCESS CODE'}
          </span>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'white', letterSpacing: '0.1em', fontFamily: 'monospace' }}>
            {session.session_code}
          </div>
          
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', justifyContent: 'center' }}>
            <button 
              onClick={handleCopyCode} 
              className="btn"
              style={{ background: 'var(--gold)', color: 'var(--navy)', fontSize: '0.75rem', padding: '0.25rem 0.75rem', border: 'none', cursor: 'pointer', fontWeight: 600 }}
            >
              {copied ? (isRtl ? 'تم النسخ!' : 'Copied!') : (isRtl ? 'نسخ الرمز' : 'Copy Code')}
            </button>

            <button 
              onClick={handleCopyLink} 
              className="btn"
              style={{ background: 'rgba(255,255,255,0.2)', color: 'white', fontSize: '0.75rem', padding: '0.25rem 0.75rem', border: 'none', cursor: 'pointer' }}
            >
              {isRtl ? 'نسخ رابط الدخول' : 'Copy Link'}
            </button>
          </div>
        </div>
      </div>

      {/* Control Bar & Stats */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1.5rem',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div style={{ display: 'flex', gap: '1.5rem' }}>
          <div style={{ background: 'white', padding: '0.75rem 1.25rem', borderRadius: '6px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{isRtl ? 'إجمالي الطلاب الانضمام' : 'Total Joined'}</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--navy)' }}>{candidates.length}</div>
          </div>

          <div style={{ background: 'white', padding: '0.75rem 1.25rem', borderRadius: '6px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{isRtl ? 'قيد الاختبار الآن' : 'In Progress'}</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#D97706' }}>{activeCount}</div>
          </div>

          <div style={{ background: 'white', padding: '0.75rem 1.25rem', borderRadius: '6px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{isRtl ? 'أنهوا الاختبار' : 'Completed'}</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#059669' }}>{completedCount}</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button 
            onClick={fetchSessionCandidates}
            className="btn btn-outline"
            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={14} className={isLoading ? 'spin' : ''} /> {isRtl ? 'تحديث الآن' : 'Refresh'}
          </button>

          <button 
            onClick={handleCloseSession}
            className="btn"
            style={{ background: '#EF4444', color: 'white', padding: '0.5rem 1rem', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px', border: 'none' }}
          >
            <Power size={14} /> {isRtl ? 'إنهاء الجلسة الجماعية' : 'Close Session'}
          </button>
        </div>
      </div>

      {/* Live Candidates Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden', boxShadow: 'var(--shadow-md)' }}>
        
        <div style={{ padding: '1.25rem 1.5rem', background: 'var(--cream)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--navy)', fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={18} style={{ color: 'var(--gold)' }} />
            {isRtl ? 'قائمة الطلاب المنضمين للجلسة لحظياً' : 'Live Candidate Activity Table'}
          </h3>
          <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
            {isRtl ? 'يتم التحديث تلقائياً كل 4 ثوانٍ' : 'Auto-updates every 4 seconds'}
          </span>
        </div>

        {candidates.length === 0 ? (
          <div style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--ink-muted)' }}>
            <Clock size={48} style={{ color: 'var(--gold)', margin: '0 auto 1rem', opacity: 0.6 }} />
            <h4 style={{ color: 'var(--navy)', marginBottom: '0.5rem' }}>
              {isRtl ? 'في انتظار انضمام الطلاب...' : 'Waiting for candidates to join...'}
            </h4>
            <p style={{ fontSize: '0.9rem', maxWidth: '460px', margin: '0 auto' }}>
              {isRtl 
                ? `اطلب من الطلاب فتح الموقع وإدخال الرمز ${session.session_code} للبدء في الاختبار مباشرة.`
                : `Instruct candidates to open the placement portal and enter code ${session.session_code} to launch their exam.`}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ background: 'var(--cream-dark)', textAlign: isRtl ? 'right' : 'left', color: 'var(--navy)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <th style={{ padding: '1rem 1.5rem' }}>{isRtl ? 'اسم الطالب' : 'Student Name'}</th>
                  <th style={{ padding: '1rem' }}>{isRtl ? 'رقم الهاتف' : 'Phone'}</th>
                  <th style={{ padding: '1rem' }}>{isRtl ? 'المستوى الحالي' : 'Active Level'}</th>
                  <th style={{ padding: '1rem' }}>{isRtl ? 'التقدم' : 'Progress'}</th>
                  <th style={{ padding: '1rem' }}>{isRtl ? 'النتيجة / النسبة' : 'Score'}</th>
                  <th style={{ padding: '1rem' }}>{isRtl ? 'الحالة' : 'Status'}</th>
                  <th style={{ padding: '1rem 1.5rem', textAlign: 'center' }}>{isRtl ? 'الشهادة' : 'Certificate'}</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((cand) => {
                  const examStatus = getPlacementExamStatus(cand, { closedSessionCodes: closedCodes });
                  const isFinished = examStatus === 'completed';
                  const isAbandoned = examStatus === 'abandoned';
                  const progressText = getPlacementProgressText(cand);
                  return (
                    <tr key={cand.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.2s ease' }}>
                      <td style={{ padding: '1rem 1.5rem', fontWeight: 600, color: 'var(--navy)' }}>
                        {cand.student_name}
                      </td>
                      <td style={{ padding: '1rem', color: 'var(--ink-muted)' }}>
                        <span dir="ltr" style={{ unicodeBidi: 'embed', display: 'inline-block' }}>
                          {cand.student_phone}
                        </span>
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <span className="badge badge-navy" style={{ fontSize: '0.75rem' }}>
                          {cand.current_level || cand.final_level || cand.initial_level || 'A2'}
                        </span>
                      </td>
                      <td style={{ padding: '1rem', color: 'var(--ink-muted)' }}>
                        {isFinished 
                          ? (isRtl ? 'مكتمل (50/50)' : 'Done (50/50)') 
                          : `Q${(cand.current_question_index || 0) + 1} / 50`}
                      </td>
                      <td style={{ padding: '1rem', fontWeight: 700, color: isFinished ? 'var(--gold)' : 'var(--ink-muted)' }}>
                        {isFinished ? `${cand.score} / 50` : '—'}
                      </td>
                      <td style={{ padding: '1rem' }}>
                        {isFinished ? (
                          <span style={{ color: '#059669', background: '#D1FAE5', padding: '0.25rem 0.65rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600 }}>
                            {isRtl ? 'مكتمل ✅' : 'Completed ✅'}
                          </span>
                        ) : isAbandoned ? (
                          <span style={{ color: '#475569', background: '#F1F5F9', border: '1px solid #CBD5E1', padding: '0.25rem 0.65rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600 }}>
                            {isRtl ? `لم يكمل (${progressText}) ⏸️` : `Incomplete (${progressText}) ⏸️`}
                          </span>
                        ) : (
                          <span style={{ color: '#D97706', background: '#FEF3C7', padding: '0.25rem 0.65rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600 }}>
                            {isRtl ? 'قيد الإجابة 🟢' : 'In Progress 🟢'}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '1rem 1.5rem', textAlign: 'center' }}>
                        {isFinished ? (
                          <button
                            onClick={() => onSelectCandidateCertificate(cand)}
                            className="btn btn-gold"
                            style={{ padding: '0.35rem 0.85rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Printer size={13} /> {isRtl ? 'طباعة الشهادة' : 'Print Cert'}
                          </button>
                        ) : isAbandoned ? (
                          <span style={{ fontSize: '0.75rem', color: '#64748B', fontStyle: 'italic' }}>
                            {isRtl ? 'غير مكتمل' : 'Not Finished'}
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: 'var(--ink-light)', fontStyle: 'italic' }}>
                            {isRtl ? 'في الانتظار' : 'Pending'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      </div>

    </div>
  );
}
