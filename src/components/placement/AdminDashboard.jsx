import React, { useState, useEffect } from 'react';
import { 
  Users, UserPlus, Shield, Key, Award, BarChart3, Search, Filter, 
  Printer, CheckCircle, Clock, Power, RefreshCw, Layers, FileText, 
  Plus, Edit3, Trash2, X, AlertCircle, Sparkles, BookOpen, Check, Lock
} from 'lucide-react';
import { createClient } from '../../lib/supabaseClient.js';
import LiveSessionMonitor from './LiveSessionMonitor';
import { getPlacementExamStatus, getPlacementProgressText } from '../../utils/placementStatus.js';

const insforgeClient = createClient();

export default function AdminDashboard({ 
  staffUser, 
  onLogout, 
  onSelectCandidateCertificate, 
  onCreateWalkInTest,
  isRtl 
}) {
  const userRole = (staffUser?.role || 'teacher').toLowerCase();
  const isAdmin = userRole === 'admin';
  const isReceptionist = userRole === 'receptionist';

  // Active Navigation Tab
  // 'analytics' | 'gradebook' | 'staff' | 'test_papers' | 'sessions'
  const [activeTab, setActiveTab] = useState(isReceptionist ? 'gradebook' : 'analytics');

  // --- 1. STUDENT GRADEBOOK STATE ---
  const [candidates, setCandidates] = useState([]);
  const [isLoadingCandidates, setIsLoadingCandidates] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterLevel, setFilterLevel] = useState('ALL');
  const [filterMode, setFilterMode] = useState('ALL');
  const [filterLanguage, setFilterLanguage] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [closedSessionCodes, setClosedSessionCodes] = useState(() => new Set());
  const [selectedCandidateDetail, setSelectedCandidateDetail] = useState(null);

  // --- 2. STAFF MANAGEMENT STATE (Admin Only) ---
  const [staffList, setStaffList] = useState([]);
  const [isLoadingStaff, setIsLoadingStaff] = useState(false);
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [staffForm, setStaffForm] = useState({
    fullName: '',
    email: '',
    pinCode: '2026',
    role: 'teacher'
  });
  const [staffFormError, setStaffFormError] = useState('');

  // --- 3. STANDARDIZED TEST PAPERS STATE ---
  const [testPapers, setTestPapers] = useState([
    {
      id: 'harrington_adaptive_50',
      title: 'Harrington House Adaptive English Placement Engine',
      publisher: 'Harrington House Academic Testing',
      levels: ['A2', 'B1', 'B2', 'C1'],
      totalQuestions: 50,
      type: 'Adaptive Multi-Stage',
      status: 'ACTIVE_DEFAULT',
      description: 'Single-stage 50-question dynamic placement test (Grammar & Vocabulary)'
    },
    {
      id: 'nef_beg_end_of_course',
      title: 'New English File - Beginner End-of-Course Test',
      publisher: 'Oxford University Press',
      levels: ['Beginner (A1/A2 Baseline)'],
      totalQuestions: 115,
      type: 'Standardized Oxford Exam Paper',
      status: 'AVAILABLE',
      description: 'Auto-gradable Grammar (30), Vocabulary (40), Pronunciation (20), Practical English (10), Reading (15)'
    },
    {
      id: 'elementary_entry_test',
      title: 'New English File - Elementary Entry Test',
      publisher: 'Oxford University Press',
      levels: ['Elementary (A2 Baseline)'],
      totalQuestions: 50,
      type: 'Standardized Oxford Exam Paper',
      status: 'AVAILABLE',
      description: 'Elementary entry placement test paper'
    },
    {
      id: 'intermediate_entry_test',
      title: 'New English File - Intermediate Entry Test',
      publisher: 'Oxford University Press',
      levels: ['Intermediate (B1/B2 Baseline)'],
      totalQuestions: 50,
      type: 'Standardized Oxford Exam Paper',
      status: 'AVAILABLE',
      description: 'Intermediate entry placement test paper'
    },
    {
      id: 'upper_intermediate_entry_test',
      title: 'New English File - Upper-Intermediate Entry Test',
      publisher: 'Oxford University Press',
      levels: ['Upper-Intermediate / Advanced (C1 Baseline)'],
      totalQuestions: 50,
      type: 'Standardized Oxford Exam Paper',
      status: 'AVAILABLE',
      description: 'Upper-Intermediate / C1 placement test paper (Grammar 25, Vocabulary 25)'
    }
  ]);
  const [showAddPaperModal, setShowAddPaperModal] = useState(false);

  // --- 4. GROUP SESSION STATE ---
  const [activeBroadcastSession, setActiveBroadcastSession] = useState(null);
  const [sessionTitleInput, setSessionTitleInput] = useState('');
  const [showCreateSessionModal, setShowCreateSessionModal] = useState(false);

  // Fetch Candidates Data
  const fetchCandidatesData = async () => {
    setIsLoadingCandidates(true);
    try {
      const [examsRes, closedRes] = await Promise.all([
        insforgeClient.database
          .from('placement_exams')
          .select('*')
          .order('created_at', { ascending: false }),
        insforgeClient.database
          .from('exam_sessions')
          .select('session_code')
          .eq('status', 'CLOSED'),
      ]);

      if (!examsRes.error && examsRes.data) {
        setCandidates(examsRes.data);
      }
      if (!closedRes.error && closedRes.data) {
        setClosedSessionCodes(new Set(closedRes.data.map(s => s.session_code).filter(Boolean)));
      }
    } catch (err) {
      console.warn('Error fetching candidates:', err);
    } finally {
      setIsLoadingCandidates(false);
    }
  };

  // Fetch Staff List Data (Admin Only)
  const fetchStaffData = async () => {
    if (!isAdmin) return;
    setIsLoadingStaff(true);
    try {
      const { data, error } = await insforgeClient.database
        .from('staff_users')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data) {
        setStaffList(data);
      }
    } catch (err) {
      console.warn('Error fetching staff list:', err);
    } finally {
      setIsLoadingStaff(false);
    }
  };

  useEffect(() => {
    fetchCandidatesData();
    fetchStaffData();
  }, []);

  // Handle Adding New Staff Account (Admin Only)
  const handleAddStaffSubmit = async (e) => {
    e.preventDefault();
    setStaffFormError('');
    if (!staffForm.fullName || !staffForm.email || !staffForm.pinCode) {
      setStaffFormError(isRtl ? 'يرجى ملء جميع الحقول المطلوب.' : 'Please fill all required fields.');
      return;
    }

    try {
      const { data, error } = await insforgeClient.database
        .from('staff_users')
        .insert([{
          full_name: staffForm.fullName,
          email: staffForm.email.trim().toLowerCase(),
          pin_code: staffForm.pinCode.trim(),
          role: staffForm.role,
          status: 'active'
        }])
        .select()
        .single();

      if (error) {
        setStaffFormError(isRtl ? 'البريد الإلكتروني مستخدم بالفعل أو حدث خطأ.' : 'Email already exists or database error.');
      } else {
        setShowAddStaffModal(false);
        setStaffForm({ fullName: '', email: '', pinCode: '2026', role: 'teacher' });
        fetchStaffData();
      }
    } catch (err) {
      setStaffFormError(err.message || 'Error saving staff member.');
    }
  };

  // Handle Toggle Staff Account Status
  const handleToggleStaffStatus = async (staffId, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      await insforgeClient.database
        .from('staff_users')
        .update({ status: newStatus })
        .eq('id', staffId);

      fetchStaffData();
    } catch (err) {
      console.warn('Error updating staff status:', err);
    }
  };

  // Handle Create Group Exam Broadcast Session
  const handleCreateGroupSession = async (e) => {
    e.preventDefault();
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const sessionCode = `HH-${randomNum}`;
    const title = sessionTitleInput.trim() || (isRtl ? 'جلسة امتحانات المستوى الجماعية' : 'Group Placement Exam Session');

    try {
      const { data, error } = await insforgeClient.database
        .from('exam_sessions')
        .insert([{
          session_code: sessionCode,
          title: title,
          invigilator_name: staffUser?.invigilatorName || 'Academic Invigilator',
          status: 'ACTIVE'
        }])
        .select()
        .single();

      if (!error && data) {
        setActiveBroadcastSession(data);
        setShowCreateSessionModal(false);
        setSessionTitleInput('');
        setActiveTab('sessions');
      }
    } catch (err) {
      console.warn('Error creating broadcast session:', err);
    }
  };

  // Helper to resolve candidate exam language
  const getCandidateLanguage = (cand) => {
    // subject_language is now stored in DB — use it directly
    if (cand.subject_language) return cand.subject_language.toLowerCase();
    // Legacy fallback for older records without subject_language
    if (cand.total_questions === 35) return 'spanish';
    return 'english';
  };

  // --- STATS CALCULATIONS ---
  const totalStudents = candidates.length;
  const completedStudents = candidates.filter(c => getPlacementExamStatus(c, { closedSessionCodes }) === 'completed').length;
  const inProgressStudents = candidates.filter(c => getPlacementExamStatus(c, { closedSessionCodes }) === 'in_progress').length;
  const abandonedStudents = candidates.filter(c => getPlacementExamStatus(c, { closedSessionCodes }) === 'abandoned').length;

  // Language Breakdown
  const langCounts = { english: 0, spanish: 0, german: 0 };
  candidates.forEach(c => {
    const lang = getCandidateLanguage(c);
    if (langCounts[lang] !== undefined) langCounts[lang]++;
  });

  // Level Distribution Breakdown
  const levelCounts = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0, C2: 0 };
  candidates.forEach(c => {
    const lvl = c.final_level || c.current_level;
    if (lvl && levelCounts[lvl] !== undefined) {
      levelCounts[lvl]++;
    }
  });

  // Filtered Candidates List
  const filteredCandidates = candidates.filter(c => {
    const matchesSearch = 
      (c.student_name && c.student_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (c.student_phone && c.student_phone.includes(searchQuery)) ||
      (c.certificate_code && c.certificate_code.toLowerCase().includes(searchQuery.toLowerCase()));

    const placedLvl = c.final_level || c.current_level || 'A2';
    const matchesLevel = filterLevel === 'ALL' || placedLvl === filterLevel;
    const isGroup = !!c.session_code;
    const matchesMode = filterMode === 'ALL' || (filterMode === 'GROUP' && isGroup) || (filterMode === 'WALKIN' && !isGroup);
    const candLang = getCandidateLanguage(c);
    const matchesLanguage = filterLanguage === 'ALL' || candLang === filterLanguage;
    const examStatus = getPlacementExamStatus(c, { closedSessionCodes });
    const matchesStatus = filterStatus === 'ALL' || examStatus === filterStatus;

    return matchesSearch && matchesLevel && matchesMode && matchesLanguage && matchesStatus;
  });

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '1rem', direction: isRtl ? 'rtl' : 'ltr' }}>
      
      {/* Top Header Bar */}
      <div style={{
        background: 'var(--navy)',
        color: 'white',
        borderRadius: '10px',
        padding: '1.5rem 2rem',
        marginBottom: '2rem',
        boxShadow: 'var(--shadow-lg)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.25rem' }}>
            <span style={{
              background: isAdmin ? 'rgba(212, 175, 55, 0.2)' : isReceptionist ? 'rgba(59, 130, 246, 0.2)' : 'rgba(34, 197, 94, 0.2)',
              color: isAdmin ? 'var(--gold)' : isReceptionist ? '#60A5FA' : '#4ADE80',
              padding: '0.2rem 0.65rem',
              borderRadius: '12px',
              fontSize: '0.75rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px'
            }}>
              <Shield size={13} />
              {isAdmin 
                ? (isRtl ? 'مدير النظام (ADMIN)' : 'SYSTEM DIRECTOR')
                : isReceptionist 
                  ? (isRtl ? 'موظف استقبال (RECEPTION)' : 'RECEPTION STAFF')
                  : (isRtl ? 'معلم / مشرف (TEACHER)' : 'ACADEMIC INSTRUCTOR')}
            </span>
            <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.8rem' }}>
              • Harrington House System
            </span>
          </div>

          <h1 style={{ color: 'white', margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.6rem' }}>
            {staffUser?.invigilatorName || 'Academic Staff Member'}
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Reception Walk-In Registration Action */}
          <button
            onClick={onCreateWalkInTest}
            className="btn btn-gold"
            style={{ padding: '0.6rem 1.1rem', fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <UserPlus size={16} /> {isRtl ? 'تسجيل طالب استقبال جديد' : 'New Walk-in Candidate'}
          </button>

          {/* Create Group Session Action */}
          <button
            onClick={() => setShowCreateSessionModal(true)}
            className="btn"
            style={{ background: 'rgba(255,255,255,0.15)', color: 'white', padding: '0.6rem 1.1rem', fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: '6px', border: '1px solid rgba(255,255,255,0.2)' }}
          >
            <Plus size={16} /> {isRtl ? 'فتح جلسة امتحانات جماعية' : 'Create Group Broadcast'}
          </button>

          {/* Logout Action */}
          <button
            onClick={onLogout}
            className="btn"
            style={{ background: '#EF4444', color: 'white', padding: '0.6rem 1rem', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '4px', border: 'none' }}
          >
            <Power size={15} /> {isRtl ? 'خروج' : 'Logout'}
          </button>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div style={{
        display: 'flex',
        borderBottom: '2px solid var(--border)',
        marginBottom: '2rem',
        overflowX: 'auto',
        gap: '0.5rem'
      }}>
        {!isReceptionist && (
          <button
            onClick={() => setActiveTab('analytics')}
            style={{
              padding: '0.85rem 1.3rem',
              border: 'none',
              background: 'none',
              fontSize: '0.95rem',
              fontWeight: 600,
              color: activeTab === 'analytics' ? 'var(--navy)' : 'var(--ink-muted)',
              borderBottom: activeTab === 'analytics' ? '3px solid var(--gold)' : '3px solid transparent',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <BarChart3 size={18} /> {isRtl ? 'الإحصائيات ونظرة عامة' : 'Overview & Analytics'}
          </button>
        )}

        <button
          onClick={() => setActiveTab('gradebook')}
          style={{
            padding: '0.85rem 1.3rem',
            border: 'none',
            background: 'none',
            fontSize: '0.95rem',
            fontWeight: 600,
            color: activeTab === 'gradebook' ? 'var(--navy)' : 'var(--ink-muted)',
            borderBottom: activeTab === 'gradebook' ? '3px solid var(--gold)' : '3px solid transparent',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <Award size={18} /> {isRtl ? 'سجل الطلاب والدرجات' : 'Student Gradebook & Marks'}
          <span style={{ background: 'var(--cream-dark)', color: 'var(--navy)', padding: '0.1rem 0.5rem', borderRadius: '10px', fontSize: '0.75rem' }}>
            {candidates.length}
          </span>
        </button>

        {isAdmin && (
          <button
            onClick={() => setActiveTab('staff')}
            style={{
              padding: '0.85rem 1.3rem',
              border: 'none',
              background: 'none',
              fontSize: '0.95rem',
              fontWeight: 600,
              color: activeTab === 'staff' ? 'var(--navy)' : 'var(--ink-muted)',
              borderBottom: activeTab === 'staff' ? '3px solid var(--gold)' : '3px solid transparent',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Users size={18} /> {isRtl ? 'إدارة حسابات الموظفين (ADMIN)' : 'Staff Management'}
          </button>
        )}

        {isAdmin && (
          <button
            onClick={() => setActiveTab('test_papers')}
            style={{
              padding: '0.85rem 1.3rem',
              border: 'none',
              background: 'none',
              fontSize: '0.95rem',
              fontWeight: 600,
              color: activeTab === 'test_papers' ? 'var(--navy)' : 'var(--ink-muted)',
              borderBottom: activeTab === 'test_papers' ? '3px solid var(--gold)' : '3px solid transparent',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <BookOpen size={18} /> {isRtl ? 'نماذج الاختبارات المعيارية' : 'Standardized Exam Papers'}
          </button>
        )}

        {activeBroadcastSession && (
          <button
            onClick={() => setActiveTab('sessions')}
            style={{
              padding: '0.85rem 1.3rem',
              border: 'none',
              background: 'none',
              fontSize: '0.95rem',
              fontWeight: 600,
              color: activeTab === 'sessions' ? 'var(--navy)' : 'var(--ink-muted)',
              borderBottom: activeTab === 'sessions' ? '3px solid var(--gold)' : '3px solid transparent',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Layers size={18} style={{ color: '#059669' }} /> {isRtl ? 'مراقبة الجلسة النشطة' : 'Live Group Monitor'}
          </button>
        )}
      </div>

      {/* --- TAB 1: OVERVIEW & ANALYTICS --- */}
      {activeTab === 'analytics' && (
        <div>
          {/* Stat KPI Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
            <div className="card" style={{ padding: '1.25rem', borderLeft: '4px solid #059669' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>{isRtl ? 'الامتحانات المكتملة' : 'Completed Exams'}</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#059669', margin: '0.25rem 0' }}>{completedStudents}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-light)' }}>{isRtl ? 'تم إصدار شهادة لهم' : 'Certificates Issued'}</div>
            </div>

            <div className="card" style={{ padding: '1.25rem', borderLeft: '4px solid #D97706' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>{isRtl ? 'قيد الإجابة الآن' : 'In Progress'}</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#D97706', margin: '0.25rem 0' }}>{inProgressStudents}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-light)' }}>{isRtl ? 'نشط خلال آخر 45 دقيقة' : 'Active within last 45m'}</div>
            </div>

            <div className="card" style={{ padding: '1.25rem', borderLeft: '4px solid #64748B' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>{isRtl ? 'لم يكمل الاختبار' : 'Incomplete / Stopped'}</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#475569', margin: '0.25rem 0' }}>{abandonedStudents}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-light)' }}>{isRtl ? 'توقف أو غادر قبل الإنهاء' : 'Left before finishing'}</div>
            </div>

            <div className="card" style={{ padding: '1.25rem', borderLeft: '4px solid var(--gold)' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', textTransform: 'uppercase' }}>{isRtl ? 'نماذج الاختبارات المعيارية' : 'Standard Exam Papers'}</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--gold)', margin: '0.25rem 0' }}>{testPapers.length}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-light)' }}>{isRtl ? 'Harrington + Oxford Packages' : 'Includes Oxford Packages'}</div>
            </div>

          </div>

          {/* CEFR Level Distribution Bar Chart */}
          <div className="card" style={{ padding: '1.75rem', marginBottom: '2rem' }}>
            <h3 style={{ margin: '0 0 1.25rem', fontFamily: 'var(--font-display)', color: 'var(--navy)', fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BarChart3 size={20} style={{ color: 'var(--gold)' }} />
              {isRtl ? 'توزيع مستويات الطلاب الرسمية (CEFR Level Distribution)' : 'Placed Candidates CEFR Level Distribution'}
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '1rem', textAlign: 'center' }}>
              {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map(lvl => {
                const count = levelCounts[lvl] || 0;
                const percentage = totalStudents > 0 ? Math.round((count / totalStudents) * 100) : 0;
                return (
                  <div key={lvl} style={{ background: 'var(--cream)', borderRadius: '8px', padding: '1rem 0.5rem', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--navy)' }}>{lvl}</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--gold)', margin: '0.3rem 0' }}>{count}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{percentage}% {isRtl ? 'من الطلاب' : 'of total'}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* --- TAB 2: STUDENT GRADEBOOK & MARKS DIRECTORY --- */}
      {activeTab === 'gradebook' && (
        <div>
          {/* Controls Bar: Search & Level Filters */}
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap', background: 'white', padding: '1rem 1.25rem', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
            
            {/* Search Field */}
            <div style={{ flex: 1, minWidth: '260px', position: 'relative' }}>
              <input 
                type="text"
                className="form-input"
                placeholder={isRtl ? 'ابحث باسم الطالب، الهاتـف، أو كود الشهادة...' : 'Search candidate name, phone, or cert code...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingRight: isRtl ? '2.5rem' : '1rem', paddingLeft: isRtl ? '1rem' : '2.5rem' }}
              />
              <Search size={18} style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', [isRtl ? 'right' : 'left']: '0.75rem', color: 'var(--ink-light)' }} />
            </div>

            {/* Level Filter */}
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <Filter size={16} style={{ color: 'var(--ink-muted)' }} />
              <select 
                className="form-input"
                value={filterLanguage}
                onChange={(e) => setFilterLanguage(e.target.value)}
                style={{ width: 'auto', fontWeight: 600 }}
              >
                <option value="ALL">{isRtl ? 'جميع اللغات' : 'All Languages'}</option>
                <option value="english">{isRtl ? 'الإنجليزية' : 'English'}</option>
                <option value="spanish">{isRtl ? 'الإسبانية' : 'Spanish'}</option>
                <option value="german">{isRtl ? 'الألمانية' : 'German'}</option>
                <option value="french">{isRtl ? 'الفرنسية' : 'French'}</option>
              </select>

              <select 
                className="form-input"
                value={filterLevel}
                onChange={(e) => setFilterLevel(e.target.value)}
                style={{ width: 'auto', fontWeight: 600 }}
              >
                <option value="ALL">{isRtl ? 'جميع المستويات (ALL)' : 'All Levels'}</option>
                <option value="A1">A1</option>
                <option value="A2">A2</option>
                <option value="B1">B1</option>
                <option value="B2">B2</option>
                <option value="C1">C1</option>
                <option value="C2">C2</option>
              </select>

              <select 
                className="form-input"
                value={filterMode}
                onChange={(e) => setFilterMode(e.target.value)}
                style={{ width: 'auto', fontWeight: 600 }}
              >
                <option value="ALL">{isRtl ? 'جميع أنماط التقديم' : 'All Test Modes'}</option>
                <option value="WALKIN">{isRtl ? 'استقبال (Walk-in)' : 'Reception Walk-in'}</option>
                <option value="GROUP">{isRtl ? 'جلسة جماعية (Group Broadcast)' : 'Group Broadcast'}</option>
              </select>

              <select 
                className="form-input"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                style={{ width: 'auto', fontWeight: 600 }}
              >
                <option value="ALL">{isRtl ? 'جميع الحالات' : 'All Statuses'}</option>
                <option value="completed">{isRtl ? 'مكتمل' : 'Completed'}</option>
                <option value="in_progress">{isRtl ? 'قيد الإجابة' : 'In Progress'}</option>
                <option value="abandoned">{isRtl ? 'لم يكمل الاختبار' : 'Incomplete'}</option>
              </select>

              <button onClick={fetchCandidatesData} className="btn btn-outline" style={{ padding: '0.6rem 0.85rem' }}>
                <RefreshCw size={15} className={isLoadingCandidates ? 'spin' : ''} />
              </button>
            </div>

          </div>

          {/* Gradebook Table */}
          <div className="card" style={{ padding: 0, overflow: 'hidden', boxShadow: 'var(--shadow-md)' }}>
            {isLoadingCandidates ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--ink-muted)' }}>
                <RefreshCw size={32} className="spin" style={{ color: 'var(--gold)', margin: '0 auto 1rem' }} />
                <div>{isRtl ? 'جاري تحميل سجل درجات الطلاب...' : 'Loading student marks directory...'}</div>
              </div>
            ) : filteredCandidates.length === 0 ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--ink-muted)' }}>
                <Clock size={40} style={{ color: 'var(--gold)', margin: '0 auto 1rem', opacity: 0.5 }} />
                <h4>{isRtl ? 'لم يتم العثور على سجلات مطابقة' : 'No matching candidate records found'}</h4>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--cream)', textAlign: isRtl ? 'right' : 'left', color: 'var(--navy)', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '2px solid var(--border)' }}>
                      <th style={{ padding: '1rem 1.25rem' }}>{isRtl ? 'اسم الطالب' : 'Candidate Name'}</th>
                      <th style={{ padding: '1rem' }}>{isRtl ? 'الهاتف' : 'Phone'}</th>
                      <th style={{ padding: '1rem' }}>{isRtl ? 'لغة الاختبار' : 'Exam Language'}</th>
                      <th style={{ padding: '1rem' }}>{isRtl ? 'نمط الاختبار' : 'Mode / Session'}</th>
                      <th style={{ padding: '1rem' }}>{isRtl ? 'المستوى المستحق' : 'Placed Level'}</th>
                      <th style={{ padding: '1rem' }}>{isRtl ? 'الدرجة' : 'Score'}</th>
                      <th style={{ padding: '1rem' }}>{isRtl ? 'الحالة' : 'Status'}</th>
                      <th style={{ padding: '1rem 1.25rem', textAlign: 'center' }}>{isRtl ? 'الإجراءات' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCandidates.map(cand => {
                      const examStatus = getPlacementExamStatus(cand, { closedSessionCodes });
                      const isDone = examStatus === 'completed';
                      const isAbandoned = examStatus === 'abandoned';
                      const progressText = getPlacementProgressText(cand);
                      const placedLvl = cand.final_level || cand.current_level || cand.initial_level || 'A2';
                      const candLang = getCandidateLanguage(cand);
                      return (
                        <tr key={cand.id} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: 'var(--navy)' }}>
                            {cand.student_name}
                            {cand.student_email && <div style={{ fontSize: '0.75rem', color: 'var(--ink-light)', fontWeight: 400 }}>{cand.student_email}</div>}
                          </td>
                          <td style={{ padding: '1rem', color: 'var(--ink-muted)' }}>
                            <span dir="ltr" style={{ unicodeBidi: 'embed', display: 'inline-block' }}>
                              {cand.student_phone}
                            </span>
                          </td>
                          <td style={{ padding: '1rem' }}>
                            {candLang === 'spanish' ? (
                              <span style={{ background: '#FEF3C7', color: '#B45309', padding: '0.25rem 0.65rem', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700, border: '1px solid #FCD34D' }}>
                                {isRtl ? 'الإسبانية' : 'Spanish'}
                              </span>
                            ) : candLang === 'german' ? (
                              <span style={{ background: '#FEE2E2', color: '#B91C1C', padding: '0.25rem 0.65rem', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700, border: '1px solid #FCA5A5' }}>
                                {isRtl ? 'الألمانية' : 'German'}
                              </span>
                            ) : candLang === 'french' ? (
                              <span style={{ background: '#E0E7FF', color: '#3730A3', padding: '0.25rem 0.65rem', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700, border: '1px solid #A5B4FC' }}>
                                {isRtl ? 'الفرنسية' : 'French'}
                              </span>
                            ) : (
                              <span style={{ background: '#EFF6FF', color: '#1D4ED8', padding: '0.25rem 0.65rem', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700, border: '1px solid #93C5FD' }}>
                                {isRtl ? 'الإنجليزية' : 'English'}
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '1rem' }}>
                            {cand.session_code ? (
                              <span style={{ background: '#EFF6FF', color: '#1D4ED8', padding: '0.2rem 0.6rem', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 600 }}>
                                {cand.session_code}
                              </span>
                            ) : (
                              <span style={{ background: '#F3F4F6', color: '#4B5563', padding: '0.2rem 0.6rem', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 600 }}>
                                {isRtl ? 'استقبال (Walk-in)' : 'Walk-in'}
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '1rem' }}>
                            <span className="badge badge-navy" style={{ fontSize: '0.8rem', padding: '0.25rem 0.65rem' }}>
                              {placedLvl}
                            </span>
                          </td>
                          <td style={{ padding: '1rem', fontWeight: 700, color: isDone ? 'var(--gold)' : 'var(--ink-muted)' }}>
                            {isDone ? `${cand.score} / ${cand.total_questions || 50}` : '—'}
                          </td>
                          <td style={{ padding: '1rem' }}>
                            {isDone ? (
                              <span style={{ color: '#059669', background: '#D1FAE5', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600 }}>
                                {isRtl ? 'مكتمل ✅' : 'Completed ✅'}
                              </span>
                            ) : isAbandoned ? (
                              <span style={{ color: '#475569', background: '#F1F5F9', border: '1px solid #CBD5E1', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap' }}>
                                {isRtl ? `لم يكمل (${progressText}) ⏸️` : `Incomplete (${progressText}) ⏸️`}
                              </span>
                            ) : (
                              <span style={{ color: '#D97706', background: '#FEF3C7', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap' }}>
                                {isRtl ? `قيد الإجابة (${progressText}) 🟢` : `In Progress (${progressText}) 🟢`}
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '1rem 1.25rem', textAlign: 'center' }}>
                            {isDone ? (
                              <button
                                onClick={() => onSelectCandidateCertificate(cand)}
                                className="btn btn-gold"
                                style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              >
                                <Printer size={13} /> {isRtl ? 'الشهادة' : 'Certificate'}
                              </button>
                            ) : isAbandoned ? (
                              <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>
                                {isRtl ? 'غير مكتمل' : 'Not Finished'}
                              </span>
                            ) : (
                              <span style={{ fontSize: '0.75rem', color: 'var(--ink-light)' }}>{isRtl ? 'في الانتظار' : 'Pending'}</span>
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
      )}

      {/* --- TAB 3: STAFF USER MANAGEMENT (Admin Only) --- */}
      {activeTab === 'staff' && isAdmin && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ margin: 0, color: 'var(--navy)', fontFamily: 'var(--font-display)', fontSize: '1.4rem' }}>
                {isRtl ? 'إدارة حسابات الموظفين والمعلمين' : 'Staff Accounts & Access Management'}
              </h2>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
                {isRtl ? 'إضافة وتعديل وإيقاف حسابات المعلمين وموظفي الاستقبال والمدراء' : 'Add, edit, suspend or manage teacher and receptionist access credentials'}
              </p>
            </div>

            <button
              onClick={() => setShowAddStaffModal(true)}
              className="btn btn-navy"
              style={{ padding: '0.6rem 1.2rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <UserPlus size={16} /> {isRtl ? 'إضافة موظف جديد' : 'Add New Staff Member'}
            </button>
          </div>

          <div className="card" style={{ padding: 0, overflow: 'hidden', boxShadow: 'var(--shadow-md)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ background: 'var(--cream)', textAlign: isRtl ? 'right' : 'left', color: 'var(--navy)', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '2px solid var(--border)' }}>
                  <th style={{ padding: '1rem 1.25rem' }}>{isRtl ? 'الاسم الكامل' : 'Full Name'}</th>
                  <th style={{ padding: '1rem' }}>{isRtl ? 'البريد الإلكتروني' : 'Email Address'}</th>
                  <th style={{ padding: '1rem' }}>{isRtl ? 'الدور والصلادية' : 'System Role'}</th>
                  <th style={{ padding: '1rem' }}>{isRtl ? 'رمز الدخول (PIN)' : 'PIN Code'}</th>
                  <th style={{ padding: '1rem' }}>{isRtl ? 'الحالة' : 'Status'}</th>
                  <th style={{ padding: '1rem 1.25rem', textAlign: 'center' }}>{isRtl ? 'الإجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {staffList.map(stf => (
                  <tr key={stf.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '1rem 1.25rem', fontWeight: 600, color: 'var(--navy)' }}>
                      {stf.full_name}
                    </td>
                    <td style={{ padding: '1rem', color: 'var(--ink-muted)' }}>
                      {stf.email}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{
                        background: stf.role === 'admin' ? 'rgba(212,175,55,0.15)' : stf.role === 'receptionist' ? '#EFF6FF' : '#F3F4F6',
                        color: stf.role === 'admin' ? 'var(--navy)' : stf.role === 'receptionist' ? '#1D4ED8' : '#374151',
                        padding: '0.2rem 0.6rem',
                        borderRadius: '10px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        border: stf.role === 'admin' ? '1px solid var(--gold)' : 'none'
                      }}>
                        {stf.role === 'admin' ? '👑 ADMIN' : stf.role === 'receptionist' ? '📋 RECEPTION' : '👨‍🏫 TEACHER'}
                      </span>
                    </td>
                    <td style={{ padding: '1rem', fontFamily: 'monospace', fontWeight: 700, color: 'var(--gold)' }}>
                      {stf.pin_code}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {stf.status === 'active' ? (
                        <span style={{ color: '#059669', background: '#D1FAE5', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600 }}>
                          {isRtl ? 'نشط 🟢' : 'Active 🟢'}
                        </span>
                      ) : (
                        <span style={{ color: '#DC2626', background: '#FEE2E2', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600 }}>
                          {isRtl ? 'موقوف 🔴' : 'Suspended 🔴'}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '1rem 1.25rem', textAlign: 'center' }}>
                      <button
                        onClick={() => handleToggleStaffStatus(stf.id, stf.status)}
                        className="btn"
                        style={{
                          background: stf.status === 'active' ? '#FEE2E2' : '#D1FAE5',
                          color: stf.status === 'active' ? '#DC2626' : '#059669',
                          padding: '0.3rem 0.75rem',
                          fontSize: '0.75rem',
                          border: 'none',
                          fontWeight: 600
                        }}
                      >
                        {stf.status === 'active' 
                          ? (isRtl ? 'تجميد الحساب' : 'Suspend Account')
                          : (isRtl ? 'تفعيل الحساب' : 'Activate Account')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- TAB 4: STANDARDIZED TEST PAPERS & QUESTION MANAGER --- */}
      {activeTab === 'test_papers' && isAdmin && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ margin: 0, color: 'var(--navy)', fontFamily: 'var(--font-display)', fontSize: '1.4rem' }}>
                {isRtl ? 'المكتبة المركزية لنماذج الاختبارات المعيارية' : 'Standardized Exam Papers Catalog'}
              </h2>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
                {isRtl ? 'إدارة واعتماد نماذج امتحانات تحديد المستوى المعتمدة من Harrington House و Oxford' : 'Manage and publish active standardized placement exam papers (Harrington & Oxford Press)'}
              </p>
            </div>
          </div>

          {/* Test Papers Cards List */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
            {testPapers.map(paper => (
              <div key={paper.id} className="card" style={{ padding: '1.5rem', borderTop: paper.status === 'ACTIVE_DEFAULT' ? '4px solid var(--gold)' : '4px solid var(--navy)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--gold)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {paper.publisher}
                  </span>
                  {paper.status === 'ACTIVE_DEFAULT' ? (
                    <span style={{ background: 'var(--gold)', color: 'var(--navy)', padding: '0.15rem 0.5rem', borderRadius: '10px', fontSize: '0.7rem', fontWeight: 700 }}>
                      {isRtl ? 'النموذج الافتراضي الرئيسي' : 'ACTIVE DEFAULT'}
                    </span>
                  ) : (
                    <span style={{ background: '#EFF6FF', color: '#1D4ED8', padding: '0.15rem 0.5rem', borderRadius: '10px', fontSize: '0.7rem', fontWeight: 600 }}>
                      {isRtl ? 'جاهز للاستخدام' : 'AVAILABLE'}
                    </span>
                  )}
                </div>

                <h3 style={{ margin: '0 0 0.5rem', fontFamily: 'var(--font-display)', color: 'var(--navy)', fontSize: '1.15rem' }}>
                  {paper.title}
                </h3>

                <p style={{ fontSize: '0.85rem', color: 'var(--ink-muted)', marginBottom: '1rem', lineHeight: 1.5 }}>
                  {paper.description}
                </p>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                  {paper.levels.map(lvl => (
                    <span key={lvl} className="badge badge-navy" style={{ fontSize: '0.72rem' }}>
                      {lvl}
                    </span>
                  ))}
                  <span style={{ background: 'var(--cream)', border: '1px solid var(--border)', padding: '0.15rem 0.5rem', borderRadius: '4px', fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                    {paper.totalQuestions} {isRtl ? 'سؤالاً' : 'Questions'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- TAB 5: LIVE GROUP MONITOR --- */}
      {activeTab === 'sessions' && activeBroadcastSession && (
        <LiveSessionMonitor
          session={activeBroadcastSession}
          onCloseSession={() => {
            setActiveBroadcastSession(null);
            setActiveTab('analytics');
          }}
          onSelectCandidateCertificate={onSelectCandidateCertificate}
          isRtl={isRtl}
        />
      )}

      {/* MODAL: ADD STAFF MEMBER (Admin Only) */}
      {showAddStaffModal && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: '480px', direction: isRtl ? 'rtl' : 'ltr' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--navy)' }}>
                {isRtl ? 'إضافة موظف / معلم جديد' : 'Add New Staff Credentials'}
              </h3>
              <button onClick={() => setShowAddStaffModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-light)' }}>
                <X size={20} />
              </button>
            </div>

            {staffFormError && (
              <div style={{ background: '#FEE2E2', color: '#B91C1C', padding: '0.65rem 0.85rem', borderRadius: '4px', fontSize: '0.85rem', marginBottom: '1rem' }}>
                {staffFormError}
              </div>
            )}

            <form onSubmit={handleAddStaffSubmit}>
              <div className="form-group">
                <label className="form-label">{isRtl ? 'الاسم الكامل للموظف' : 'Full Name'}</label>
                <input 
                  type="text" 
                  className="form-input"
                  value={staffForm.fullName}
                  onChange={(e) => setStaffForm({...staffForm, fullName: e.target.value})}
                  placeholder="e.g. Prof. Ahmed Benali"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isRtl ? 'البريد الإلكتروني' : 'Email Address'}</label>
                <input 
                  type="email" 
                  className="form-input"
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({...staffForm, email: e.target.value})}
                  placeholder="ahmed@harrington.edu.dz"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isRtl ? 'رمز الدخول (PIN Code)' : 'Invigilator PIN Code'}</label>
                <input 
                  type="text" 
                  className="form-input"
                  value={staffForm.pinCode}
                  onChange={(e) => setStaffForm({...staffForm, pinCode: e.target.value})}
                  placeholder="2026"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isRtl ? 'الدور في النظام (Role)' : 'System Role'}</label>
                <select
                  className="form-input"
                  value={staffForm.role}
                  onChange={(e) => setStaffForm({...staffForm, role: e.target.value})}
                >
                  <option value="teacher">{isRtl ? 'معلم / مشرف امتحانات (TEACHER)' : 'Teacher / Invigilator'}</option>
                  <option value="receptionist">{isRtl ? 'موظف استقبال (RECEPTIONIST)' : 'Receptionist'}</option>
                  <option value="admin">{isRtl ? 'مدير نظام (ADMIN)' : 'System Director (Admin)'}</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="submit" className="btn btn-navy flex-1">
                  {isRtl ? 'حفظ الحساب وحفظ الصلاحية' : 'Create Staff Account'}
                </button>
                <button type="button" onClick={() => setShowAddStaffModal(false)} className="btn btn-outline">
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE GROUP SESSION */}
      {showCreateSessionModal && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: '440px', direction: isRtl ? 'rtl' : 'ltr' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--navy)' }}>
                {isRtl ? 'فتح جلسة امتحانات جماعية جديدة' : 'Create Group Broadcast Session'}
              </h3>
              <button onClick={() => setShowCreateSessionModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-light)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateGroupSession}>
              <div className="form-group">
                <label className="form-label">{isRtl ? 'عنوان الجلسة' : 'Session Title'}</label>
                <input 
                  type="text" 
                  className="form-input"
                  value={sessionTitleInput}
                  onChange={(e) => setSessionTitleInput(e.target.value)}
                  placeholder={isRtl ? 'مثال: جلسة طلاب المستوى الأول - سبتمبر 2026' : 'e.g. Group Placement Session Q4'}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="submit" className="btn btn-gold flex-1">
                  {isRtl ? 'توليد الرمز وبدء المراقبة' : 'Generate Code & Launch'}
                </button>
                <button type="button" onClick={() => setShowCreateSessionModal(false)} className="btn btn-outline">
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
