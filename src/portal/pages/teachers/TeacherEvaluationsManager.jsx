/**
 * TeacherEvaluationsManager.jsx — UI Layer
 * Consolidated screen for teachers to view, filter, and evaluate ALL their students across all assigned groups.
 */
import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useStudentEvaluations } from '../../hooks/useStudentEvaluations';
import {
  Users, Award, Star, Search, Filter, CheckCircle2, Clock,
  Calendar, BookOpen, AlertCircle, Sparkles, RefreshCw, ChevronLeft, ChevronRight, GraduationCap
} from 'lucide-react';
import StudentEvaluationModal from '../../components/evaluations/StudentEvaluationModal';

export default function TeacherEvaluationsManager() {
  const { profile, role, isTeacher, isAdmin, isAcademicDirector } = useAuth();
  const { language, isRtl } = useLanguage();

  // If admin or academic director, allow institute-wide supervision (effectiveTeacherId = null loads all groups)
  const userIsAdmin = isAdmin || isAcademicDirector || role === 'admin' || profile?.role === 'admin';
  const effectiveTeacherId = userIsAdmin ? null : (profile?.linked_teacher_id || (role === 'teacher' ? profile?.id : null));

  const {
    groups,
    filteredStudents,
    stats,
    loading,
    error,
    selectedTeacherId,
    setSelectedTeacherId,
    selectedGroupId,
    setSelectedGroupId,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    reloadWorkspace,
    saveEvaluation
  } = useStudentEvaluations({ teacherId: effectiveTeacherId });

  // Unique list of teachers from groups for admin filter
  const teacherOptions = useMemo(() => {
    const map = new Map();
    groups.forEach(g => {
      if (g.teacher_id && g.academy_teachers?.full_name) {
        map.set(g.teacher_id, g.academy_teachers.full_name);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [groups]);

  // Filter groups according to selected teacher (for admin)
  const availableGroups = useMemo(() => {
    if (!userIsAdmin || selectedTeacherId === 'all') return groups;
    return groups.filter(g => g.teacher_id === selectedTeacherId);
  }, [groups, userIsAdmin, selectedTeacherId]);

  // Selected student for evaluation modal
  const [activeStudent, setActiveStudent] = useState(null);
  const [evalModalOpen, setEvalModalOpen] = useState(false);

  function handleOpenEvalModal(student) {
    setActiveStudent(student);
    setEvalModalOpen(true);
  }

  function handleCloseEvalModal() {
    setActiveStudent(null);
    setEvalModalOpen(false);
  }

  return (
    <div style={{
      padding: '1.5rem',
      maxWidth: 1300,
      margin: '0 auto',
      direction: isRtl ? 'rtl' : 'ltr',
      fontFamily: isRtl ? "'Cairo', 'Segoe UI', sans-serif" : "'Inter', -apple-system, sans-serif"
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: 12, marginBottom: '1.5rem'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 42, height: 42, borderRadius: 12,
              background: 'linear-gradient(135deg, var(--navy), #0b2545)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(0,33,71,0.15)'
            }}>
              <Award size={22} color="var(--gold)" />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)' }}>
                {isRtl ? 'متابعة وتقييمات الطلاب الأكاديمية' : 'Student Academic Evaluations'}
              </h1>
              <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                {userIsAdmin
                  ? (isRtl ? 'منصة الإشراف والمتابعة الأكاديمية لتقييمات وأداء الطلاب عبر جميع الأفواج الدراسية بالمعهد' : 'Academic supervision platform for student evaluations across all institute course groups')
                  : (isRtl ? 'منصة مراجعة وتقييم أداء جميع طلابك عبر كل الأفواج الدراسية المسندة إليك' : 'Review and evaluate the performance of all students across your teaching groups')}
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={reloadWorkspace}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '0.5rem 1rem', borderRadius: 8,
            background: 'var(--white)', border: '1px solid var(--border)',
            color: 'var(--navy)', fontSize: '0.82rem', fontWeight: 700,
            cursor: 'pointer', fontFamily: 'inherit'
          }}
        >
          <RefreshCw size={14} className={loading ? 'spin' : ''} />
          <span>{isRtl ? 'تحديث البيانات' : 'Refresh'}</span>
        </button>
      </div>

      {/* KPI Stats Banner */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem', marginBottom: '1.5rem'
      }}>
        {/* Total Students */}
        <div style={{
          background: 'var(--white)', border: '1px solid var(--border)',
          borderRadius: 14, padding: '1.1rem 1.25rem', boxShadow: 'var(--shadow-sm)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-muted)' }}>
              {isRtl ? 'إجمالي الطلاب المسجلين' : 'Total Students'}
            </span>
            <Users size={18} color="var(--navy)" />
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--navy)' }}>
            {stats.total}
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--ink-light)' }}>
            {isRtl ? `في ${availableGroups.length} أفواج دراسية` : `across ${availableGroups.length} groups`}
          </span>
        </div>

        {/* Evaluated */}
        <div style={{
          background: 'var(--white)', border: '1px solid rgba(34,197,94,0.3)',
          borderRadius: 14, padding: '1.1rem 1.25rem', boxShadow: 'var(--shadow-sm)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#15803d' }}>
              {isRtl ? 'تم تقييمهم' : 'Evaluated'}
            </span>
            <CheckCircle2 size={18} color="#22c55e" />
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#15803d' }}>
            {stats.evaluated}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: 700 }}>
            {stats.percentage}% {isRtl ? 'نسبة الإنجاز' : 'Completion Rate'}
          </div>
        </div>

        {/* Pending */}
        <div style={{
          background: 'var(--white)', border: '1px solid rgba(245,158,11,0.3)',
          borderRadius: 14, padding: '1.1rem 1.25rem', boxShadow: 'var(--shadow-sm)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#b45309' }}>
              {isRtl ? 'بانتظار التقييم' : 'Pending Evaluation'}
            </span>
            <Clock size={18} color="#f59e0b" />
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#b45309' }}>
            {stats.pending}
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--ink-light)' }}>
            {isRtl ? 'بحاجة لتسجيل التقييم' : 'Awaiting evaluation'}
          </span>
        </div>

        {/* Average Rating */}
        <div style={{
          background: 'var(--white)', border: '1px solid rgba(196,149,42,0.3)',
          borderRadius: 14, padding: '1.1rem 1.25rem', boxShadow: 'var(--shadow-sm)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--gold)' }}>
              {isRtl ? 'متوسط أداء الطلاب' : 'Average Performance'}
            </span>
            <Star size={18} color="var(--gold)" fill="var(--gold)" />
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--navy)' }}>
            {stats.averageRating > 0 ? `${stats.averageRating} ★` : '—'}
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--ink-light)' }}>
            {isRtl ? 'من أصل 5 نجوم' : 'out of 5 stars'}
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div style={{
        background: 'var(--white)', border: '1px solid var(--border)',
        borderRadius: 14, padding: '1rem 1.25rem', marginBottom: '1.5rem',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: 12
      }}>
        {/* Left side: Teacher & Group selector + Search */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', flex: 1, minWidth: 280 }}>
          {/* Teacher Dropdown (Admin / Academic Director Only) */}
          {userIsAdmin && teacherOptions.length > 0 && (
            <select
              value={selectedTeacherId}
              onChange={e => {
                setSelectedTeacherId(e.target.value);
                setSelectedGroupId('all');
              }}
              style={{
                padding: '0.55rem 0.85rem', borderRadius: 8,
                border: '1.5px solid var(--border)', background: 'var(--cream)',
                color: 'var(--navy)', fontWeight: 700, fontSize: '0.85rem',
                fontFamily: 'inherit', outline: 'none', cursor: 'pointer'
              }}
            >
              <option value="all">{isRtl ? 'جميع الأساتذة المعلمين' : 'All Faculty Teachers'}</option>
              {teacherOptions.map(t => (
                <option key={t.id} value={t.id}>
                  {isRtl ? `أ. ${t.name}` : `Prof. ${t.name}`}
                </option>
              ))}
            </select>
          )}

          {/* Group Dropdown */}
          <select
            value={selectedGroupId}
            onChange={e => setSelectedGroupId(e.target.value)}
            style={{
              padding: '0.55rem 0.85rem', borderRadius: 8,
              border: '1.5px solid var(--border)', background: 'var(--cream)',
              color: 'var(--navy)', fontWeight: 700, fontSize: '0.85rem',
              fontFamily: 'inherit', outline: 'none', cursor: 'pointer'
            }}
          >
            <option value="all">{isRtl ? 'جميع الأفواج الدراسية' : 'All Teaching Groups'}</option>
            {availableGroups.map(g => (
              <option key={g.id} value={g.id}>
                {g.group_name} {g.courses?.title_ar ? `(${g.courses.title_ar})` : ''} {userIsAdmin && g.academy_teachers?.full_name ? `— أ. ${g.academy_teachers.full_name}` : ''}
              </option>
            ))}
          </select>

          {/* Search Input */}
          <div style={{ position: 'relative', flex: 1, minWidth: 200, maxWidth: 360 }}>
            <Search size={15} color="var(--ink-light)" style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', [isRtl ? 'right' : 'left']: 10 }} />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={isRtl ? 'بحث باسم الطالب أو رمزه أو الفوج...' : 'Search student by name, code or group...'}
              style={{
                width: '100%', boxSizing: 'border-box',
                padding: '0.55rem 0.85rem',
                [isRtl ? 'paddingRight' : 'paddingLeft']: 32,
                borderRadius: 8, border: '1.5px solid var(--border)',
                fontSize: '0.84rem', fontFamily: 'inherit', outline: 'none'
              }}
            />
          </div>
        </div>

        {/* Right side: Status Filter Pills */}
        <div style={{ display: 'flex', gap: 6 }}>
          {[
            { id: 'all', label: isRtl ? 'الكل' : 'All', count: stats.total },
            { id: 'evaluated', label: isRtl ? 'تم تقييمهم' : 'Evaluated', count: stats.evaluated },
            { id: 'pending', label: isRtl ? 'بانتظار التقييم' : 'Pending', count: stats.pending },
          ].map(tab => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                style={{
                  padding: '0.45rem 0.85rem', borderRadius: 8,
                  border: active ? '1.5px solid var(--navy)' : '1px solid var(--border)',
                  background: active ? 'var(--navy)' : '#fff',
                  color: active ? '#fff' : 'var(--navy)',
                  fontWeight: 700, fontSize: '0.8rem',
                  cursor: 'pointer', fontFamily: 'inherit',
                  display: 'flex', alignItems: 'center', gap: 6,
                  transition: 'all 0.15s'
                }}
              >
                <span>{tab.label}</span>
                <span style={{
                  background: active ? 'rgba(255,255,255,0.2)' : 'var(--cream)',
                  color: active ? '#fff' : 'var(--ink-muted)',
                  padding: '1px 6px', borderRadius: 100, fontSize: '0.7rem'
                }}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Students Table */}
      <div style={{
        background: 'var(--white)', border: '1px solid var(--border)',
        borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)'
      }}>
        {loading ? (
          <div style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--ink-light)' }}>
            <div className="spin" style={{ display: 'inline-block', marginBottom: 8 }}>
              <RefreshCw size={24} color="var(--gold)" />
            </div>
            <p style={{ margin: 0, fontWeight: 600 }}>{isRtl ? 'جارٍ تحميل بيانات الطلاب والتقييمات...' : 'Loading students & evaluations...'}</p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div style={{ padding: '3.5rem 1.5rem', textAlign: 'center', color: 'var(--ink-light)' }}>
            <Users size={36} style={{ marginBottom: 10, opacity: 0.3 }} />
            <p style={{ margin: '0 0 4px', fontWeight: 700, color: 'var(--navy)', fontSize: '0.95rem' }}>
              {isRtl ? 'لم يتم العثور على طلاب مطابقين' : 'No matching students found'}
            </p>
            <p style={{ margin: 0, fontSize: '0.82rem' }}>
              {isRtl ? 'جرب تغيير معايير البحث أو اختيار فوج آخر' : 'Try adjusting your search criteria or selecting a different group'}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ background: 'var(--cream)', borderBottom: '1px solid var(--border)' }}>
                  {[
                    isRtl ? 'اسم الطالب' : 'Student Name',
                    isRtl ? 'الفوج الدراسي' : 'Group',
                    isRtl ? 'حالة التقييم' : 'Evaluation Status',
                    isRtl ? 'محاور الأداء' : 'Competency Highlights',
                    isRtl ? 'الحضور والغياب' : 'Attendance',
                    isRtl ? 'الإجراء' : 'Action'
                  ].map(h => (
                    <th key={h} style={{ padding: '0.85rem 1rem', textAlign: isRtl ? 'right' : 'left', color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.78rem' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map(st => {
                  const ev = st.evaluation;
                  return (
                    <tr
                      key={`${st.studentId}_${st.groupId}`}
                      style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--cream)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      {/* Student info */}
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 36, height: 36, borderRadius: '50%',
                            background: st.isEvaluated ? 'rgba(34,197,94,0.12)' : 'rgba(0,33,71,0.08)',
                            color: st.isEvaluated ? '#15803d' : 'var(--navy)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontWeight: 800, fontSize: '0.85rem', flexShrink: 0
                          }}>
                            {st.studentName?.[0]?.toUpperCase() || 'S'}
                          </div>
                          <div>
                            <div style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '0.88rem' }}>
                              {st.studentName}
                            </div>
                            {st.studentCode && (
                              <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', fontFamily: 'monospace' }}>
                                {st.studentCode}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Group */}
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <div style={{ fontWeight: 700, color: 'var(--navy)', fontSize: '0.84rem' }}>
                          {st.groupName}
                        </div>
                        {st.courseTitleAr && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                            {st.courseTitleAr}
                          </div>
                        )}
                        {userIsAdmin && st.teacherName && (
                          <div style={{ fontSize: '0.72rem', color: 'var(--gold)', fontWeight: 600, marginTop: 2 }}>
                            {isRtl ? `المعلم: أ. ${st.teacherName}` : `Teacher: Prof. ${st.teacherName}`}
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td style={{ padding: '0.85rem 1rem' }}>
                        {st.isEvaluated ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(34,197,94,0.1)', color: '#15803d', padding: '3px 10px', borderRadius: 100, fontSize: '0.76rem', fontWeight: 800 }}>
                            <CheckCircle2 size={13} color="#22c55e" />
                            <span>{isRtl ? 'تم التقييم' : 'Evaluated'} ({st.overallRating} ★)</span>
                          </div>
                        ) : (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(245,158,11,0.1)', color: '#b45309', padding: '3px 10px', borderRadius: 100, fontSize: '0.76rem', fontWeight: 800 }}>
                            <Clock size={13} color="#f59e0b" />
                            <span>{isRtl ? 'بانتظار التقييم' : 'Pending'}</span>
                          </div>
                        )}
                      </td>

                      {/* Highlights */}
                      <td style={{ padding: '0.85rem 1rem' }}>
                        {ev ? (
                          <div style={{ fontSize: '0.78rem', color: 'var(--ink)', maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {ev.recommendation || ev.strengths || (isRtl ? 'تم تسجيل التقييم والملاحظات' : 'Evaluation recorded')}
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.78rem', color: 'var(--ink-light)' }}>—</span>
                        )}
                      </td>

                      {/* Attendance */}
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <div style={{ fontSize: '0.78rem', color: 'var(--ink)' }}>
                          {st.absenceCount > 0 ? (
                            <span style={{ color: st.absenceCount >= 3 ? '#ef4444' : '#d97706', fontWeight: 700 }}>
                              {st.absenceCount} {isRtl ? 'غياب' : 'absences'}
                            </span>
                          ) : (
                            <span style={{ color: '#16a34a', fontWeight: 700 }}>
                              {isRtl ? 'حضور منتظم ✓' : 'Regular ✓'}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Action */}
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <button
                          onClick={() => handleOpenEvalModal(st)}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 6,
                            padding: '0.45rem 0.9rem', borderRadius: 8,
                            background: st.isEvaluated ? 'var(--cream)' : 'var(--navy)',
                            color: st.isEvaluated ? 'var(--navy)' : '#fff',
                            border: `1px solid ${st.isEvaluated ? 'var(--border)' : 'var(--navy)'}`,
                            fontWeight: 700, fontSize: '0.8rem',
                            cursor: 'pointer', fontFamily: 'inherit',
                            transition: 'all 0.15s'
                          }}
                        >
                          <Award size={14} color={st.isEvaluated ? 'var(--gold)' : '#fff'} />
                          <span>{st.isEvaluated ? (isRtl ? 'تعديل التقييم' : 'Edit Evaluation') : (isRtl ? 'تقييم الطالب' : 'Evaluate')}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {evalModalOpen && activeStudent && (
        <StudentEvaluationModal
          isOpen={evalModalOpen}
          onClose={handleCloseEvalModal}
          student={activeStudent}
          teacherId={effectiveTeacherId || activeStudent.teacherId}
          existingEvaluation={activeStudent.evaluation}
          onSave={saveEvaluation}
        />
      )}
    </div>
  );
}

