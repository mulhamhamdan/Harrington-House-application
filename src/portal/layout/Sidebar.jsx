import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  LayoutDashboard, Users, GraduationCap, DollarSign,
  Calendar, BookOpen, LogOut, Menu, X, ChevronRight,
  Shield, ClipboardList, BookMarked, ClipboardCheck, Award
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/portal/dashboard',    icon: LayoutDashboard, key: 'dashboard',    label: 'لوحة التحكم',                labelEn: 'Dashboard',           labelFr: 'Tableau de bord',              roles: ['admin', 'academic_director', 'teacher', 'receptionist', 'accountant'] },
  { to: '/portal/attendance',   icon: ClipboardCheck,  key: 'attendance',   label: 'تحضير الحضور والغياب',      labelEn: 'Attendance',          labelFr: 'Présences',                    roles: ['admin', 'academic_director', 'teacher', 'receptionist'] },
  { to: '/portal/courses',      icon: BookMarked,      key: 'courses',      label: 'كورساتي ومجموعاتي',         labelEn: 'My Courses & Groups', labelFr: 'Mes Cours & Groupes',          roles: ['admin', 'academic_director', 'receptionist', 'teacher'] },
  { to: '/portal/virtual-rooms',icon: BookOpen,        key: 'virtual_rooms',label: 'الغرف الافتراضية',          labelEn: 'Virtual Rooms',       labelFr: 'Salles virtuelles',            roles: ['admin', 'academic_director', 'teacher', 'student', 'receptionist'] },
  { to: '/portal/evaluations',  icon: Award,           key: 'evaluations',  label: 'متابعة وتقييمات الطلاب',   labelEn: 'Student Evaluations', labelFr: 'Évaluations des étudiants',   roles: ['admin', 'academic_director', 'teacher'] },
  { to: '/portal/students',     icon: Users,           key: 'students',     label: 'إدارة الطلاب',              labelEn: 'Students',            labelFr: 'Gestion des étudiants',        roles: ['admin', 'academic_director', 'receptionist'] },
  { to: '/portal/scheduling',   icon: Calendar,        key: 'scheduling',   label: 'الجدول والحصص',             labelEn: 'Scheduling',          labelFr: 'Planning',                     roles: ['admin', 'academic_director', 'teacher', 'receptionist'] },
  { to: '/portal/finance',      icon: DollarSign,      key: 'finance',      label: 'إدارة الماليات',            labelEn: 'Finance',             labelFr: 'Finances',                     roles: ['admin', 'accountant'] },
  { to: '/portal/placement',    icon: ClipboardList,   key: 'placement',    label: 'اختبارات القبول',           labelEn: 'Placement Exams',     labelFr: 'Tests de niveau',              roles: ['admin', 'academic_director', 'receptionist'] },
  { to: '/portal/teachers',     icon: GraduationCap,   key: 'teachers',     label: 'إدارة المعلمين',            labelEn: 'Teachers',            labelFr: 'Enseignants',                  roles: ['admin', 'academic_director'] },
  { to: '/portal/users',        icon: Shield,          key: 'users',        label: 'المستخدمون والصلاحيات',    labelEn: 'Users & Roles',       labelFr: 'Utilisateurs & Rôles',         roles: ['admin'] },
];

export default function Sidebar() {
  const { profile, role, signOut, user } = useAuth();
  const { language, t, isRtl } = useLanguage();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const effectiveRole = role || profile?.role || 'admin';
  let allowedItems = NAV_ITEMS.filter(item => item.roles.includes(effectiveRole));

  // If role is teacher, provide a direct link to their own profile and certificates
  if (effectiveRole === 'teacher' && profile?.linked_teacher_id) {
    allowedItems.push({
      to: `/portal/teachers/${profile.linked_teacher_id}`,
      icon: GraduationCap,
      key: 'my_profile',
      label: 'ملفي الشخصي ومستنداتي',
      labelEn: 'My Profile & Docs',
      labelFr: 'Mon Profil & Documents',
      roles: ['teacher']
    });
  }

  async function handleLogout() {
    await signOut();
    navigate('/portal/login');
  }

  function getItemLabel(item) {
    if (language === 'fr') return item.labelFr || t(`portal.${item.key}`);
    if (language === 'en') return item.labelEn || t(`portal.${item.key}`);
    return item.label || t(`portal.${item.key}`);
  }

  function getRoleLabel() {
    if (effectiveRole === 'admin') return language === 'en' ? 'Super Admin' : 'مدير عام للنظام';
    if (effectiveRole === 'academic_director') return language === 'en' ? 'Academic Director' : 'مدير بيداغوجي';
    if (effectiveRole === 'teacher') return language === 'en' ? 'Teacher' : 'أستاذ محاضر';
    if (effectiveRole === 'receptionist') return language === 'en' ? 'Receptionist' : 'استقبال وتسجيل';
    if (effectiveRole === 'accountant') return language === 'en' ? 'Accountant' : 'محاسب مالي';
    return effectiveRole;
  }

  const sidebarWidth = collapsed ? 72 : 256;

  return (
    <aside style={{
      width: sidebarWidth,
      minHeight: '100vh',
      background: 'var(--navy)',
      borderRight: '1px solid var(--border-navy)',
      display: 'flex', flexDirection: 'column',
      transition: 'width 0.25s cubic-bezier(0.4,0,0.2,1)',
      position: 'relative',
      flexShrink: 0,
      zIndex: 100,
      fontFamily: "'Cairo', 'Segoe UI', sans-serif",
    }}>
      {/* Header / Logo area */}
      <div style={{
        padding: collapsed ? '1.25rem 0' : '1.25rem 1.25rem',
        borderBottom: '1px solid rgba(196,149,42,0.15)',
        display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between',
        minHeight: 72,
      }}>
        {!collapsed && (
          <div style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
            <div style={{ color: 'var(--gold)', fontWeight: 800, fontSize: '1.1rem', letterSpacing: '-0.01em', lineHeight: 1.2, fontFamily: 'var(--font-display)' }}>
              Harrington House
            </div>
            <div style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.75rem', marginTop: 2, fontFamily: 'var(--font-ui)' }}>
              {t('portal.portal_title')}
            </div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          style={{
            background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 8, width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', color: 'rgba(255,255,255,0.6)', flexShrink: 0,
            transition: 'all 0.2s',
          }}
          title={collapsed ? t('portal.expand_menu') : t('portal.collapse_menu')}
        >
          {collapsed ? <Menu size={16} /> : <X size={16} />}
        </button>
      </div>

      {/* User badge */}
      {!collapsed && (
        <div style={{
          margin: '1rem 1rem 0.5rem',
          padding: '0.75rem 1rem',
          background: 'var(--navy-light)',
          border: '1px solid var(--border-navy)',
          borderRadius: 8, direction: isRtl ? 'rtl' : 'ltr',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: '50%',
              background: 'var(--gold)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--white)', fontWeight: 700, fontSize: '0.9rem', flexShrink: 0,
            }}>
              {(profile?.full_name || user?.profile?.name || user?.email || 'M')[0]?.toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ color: 'var(--white)', fontWeight: 600, fontSize: '0.85rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {(profile?.full_name === 'مدير النظام الرئيسي' || profile?.full_name === 'مدير النظام')
                  ? (language === 'en' ? 'Super Admin' : language === 'fr' ? 'Administrateur Principal' : (profile?.full_name || 'مدير النظام'))
                  : (profile?.full_name || user?.profile?.name || user?.email?.split('@')[0] || 'Mulhem Hamdan')}
              </div>
              <div style={{
                display: 'inline-block', marginTop: 2,
                background: 'var(--navy)',
                color: 'var(--gold)',
                fontSize: '0.65rem', fontWeight: 600, padding: '2px 8px', borderRadius: 100,
                border: '1px solid rgba(196,149,42,0.3)',
              }}>
                {getRoleLabel()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Items */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: '0.5rem 0.75rem', marginTop: '0.5rem' }}>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {allowedItems.map(item => {
            const itemLabel = getItemLabel(item);
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  style={({ isActive }) => ({
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: collapsed ? '0.7rem 0' : '0.7rem 0.9rem',
                    borderRadius: 10,
                    textDecoration: 'none',
                    color: isActive ? 'var(--gold)' : 'rgba(255,255,255,0.75)',
                    background: isActive ? 'rgba(255,255,255,0.06)' : 'transparent',
                    border: '1px solid transparent',
                    fontWeight: isActive ? 600 : 400,
                    fontSize: '0.875rem',
                    transition: 'all 0.18s ease',
                    direction: isRtl ? 'rtl' : 'ltr',
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    position: 'relative',
                  })}
                  title={collapsed ? itemLabel : undefined}
                >
                  {({ isActive }) => (
                    <>
                      <item.icon size={18} style={{ flexShrink: 0, color: isActive ? 'var(--gold)' : 'rgba(255,255,255,0.6)' }} />
                      {!collapsed && <span style={{ whiteSpace: 'nowrap' }}>{itemLabel}</span>}
                      {!collapsed && isActive && (
                        <ChevronRight
                          size={14}
                          style={{
                            marginRight: isRtl ? 'auto' : undefined,
                            marginLeft: isRtl ? undefined : 'auto',
                            color: 'var(--gold)',
                            transform: isRtl ? 'rotate(180deg)' : 'none'
                          }}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom: Public site link + Logout */}
      <div style={{ padding: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.07)' }}>
        {!collapsed && (
          <a
            href="/"
            style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '0.6rem 0.9rem',
              color: 'rgba(255,255,255,0.4)', textDecoration: 'none', fontSize: '0.8rem',
              borderRadius: 8, marginBottom: 4, direction: isRtl ? 'rtl' : 'ltr', transition: 'color 0.2s',
            }}
            title={t('portal.public_site')}
          >
            <Shield size={14} />
            <span>{t('portal.public_site')}</span>
          </a>
        )}
        <button
          onClick={handleLogout}
          style={{
            width: '100%', display: 'flex', alignItems: 'center',
            gap: 10, padding: collapsed ? '0.7rem 0' : '0.7rem 0.9rem',
            justifyContent: collapsed ? 'center' : 'flex-start',
            background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.2)',
            borderRadius: 10, color: '#f87171', cursor: 'pointer',
            fontSize: '0.875rem', fontWeight: 500, direction: isRtl ? 'rtl' : 'ltr',
            transition: 'all 0.2s', fontFamily: 'inherit',
          }}
          title={t('portal.logout')}
        >
          <LogOut size={16} style={{ flexShrink: 0 }} />
          {!collapsed && <span>{t('portal.logout')}</span>}
        </button>
      </div>
    </aside>
  );
}

