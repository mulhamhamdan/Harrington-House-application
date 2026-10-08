import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Users, GraduationCap, DollarSign,
  Calendar, BookOpen, LogOut, Menu, X, ChevronRight,
  Shield, ClipboardList, BookMarked
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/portal/dashboard', icon: LayoutDashboard, label: 'لوحة التحكم', labelEn: 'Dashboard', roles: ['admin', 'teacher', 'receptionist'] },
  { to: '/portal/students', icon: Users, label: 'إدارة الطلاب', labelEn: 'Students', roles: ['admin', 'teacher', 'receptionist'] },
  { to: '/portal/placement', icon: ClipboardList, label: 'اختبارات القبول', labelEn: 'Placement Exams', roles: ['admin', 'teacher', 'receptionist'] },
  { to: '/portal/courses', icon: BookMarked, label: 'إدارة الكورسات', labelEn: 'Courses', roles: ['admin', 'teacher', 'receptionist'] },
  { to: '/portal/teachers', icon: GraduationCap, label: 'إدارة المعلمين', labelEn: 'Teachers', roles: ['admin', 'receptionist'] },
  { to: '/portal/finance', icon: DollarSign, label: 'إدارة الماليات', labelEn: 'Finance', roles: ['admin', 'receptionist'] },
  { to: '/portal/scheduling', icon: Calendar, label: 'الجدول والحصص', labelEn: 'Scheduling', roles: ['admin', 'teacher'] },
  { to: '/portal/virtual-rooms', icon: BookOpen, label: 'الغرف الافتراضية', labelEn: 'Virtual Rooms', roles: ['admin', 'teacher', 'student'] },
];

export default function Sidebar() {
  const { profile, role, signOut } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const allowedItems = NAV_ITEMS.filter(item => item.roles.includes(role));

  async function handleLogout() {
    await signOut();
    navigate('/portal/login');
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
          <div style={{ direction: 'rtl' }}>
            <div style={{ color: 'var(--gold)', fontWeight: 800, fontSize: '1.1rem', letterSpacing: '-0.01em', lineHeight: 1.2, fontFamily: 'var(--font-display)' }}>
              Harrington House
            </div>
            <div style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.75rem', marginTop: 2, fontFamily: 'var(--font-ui)' }}>
              بوابة الإدارة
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
          title={collapsed ? 'توسيع القائمة' : 'طي القائمة'}
        >
          {collapsed ? <Menu size={16} /> : <X size={16} />}
        </button>
      </div>

      {/* User badge */}
      {!collapsed && profile && (
        <div style={{
          margin: '1rem 1rem 0.5rem',
          padding: '0.75rem 1rem',
          background: 'var(--navy-light)',
          border: '1px solid var(--border-navy)',
          borderRadius: 8, direction: 'rtl',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: '50%',
              background: 'var(--gold)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--white)', fontWeight: 700, fontSize: '0.9rem', flexShrink: 0,
            }}>
              {profile.full_name?.[0]?.toUpperCase() || '?'}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ color: 'var(--white)', fontWeight: 600, fontSize: '0.85rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {profile.full_name}
              </div>
              <div style={{
                display: 'inline-block', marginTop: 2,
                background: 'var(--navy)',
                color: 'var(--gold)',
                fontSize: '0.65rem', fontWeight: 600, padding: '2px 8px', borderRadius: 100,
                border: '1px solid rgba(196,149,42,0.3)',
              }}>
                {role === 'admin' ? 'مدير النظام' : role === 'teacher' ? 'أستاذ' : role === 'receptionist' ? 'موظف الاستقبال' : 'طالب'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Items */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: '0.5rem 0.75rem', marginTop: '0.5rem' }}>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {allowedItems.map(item => (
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
                  direction: 'rtl',
                  justifyContent: collapsed ? 'center' : 'flex-start',
                  position: 'relative',
                })}
                title={collapsed ? item.label : undefined}
              >
                {({ isActive }) => (
                  <>
                    <item.icon size={18} style={{ flexShrink: 0, color: isActive ? 'var(--gold)' : 'rgba(255,255,255,0.6)' }} />
                    {!collapsed && <span style={{ whiteSpace: 'nowrap' }}>{item.label}</span>}
                    {!collapsed && isActive && (
                      <ChevronRight size={14} style={{ marginRight: 'auto', color: 'var(--gold)', transform: 'rotate(180deg)' }} />
                    )}
                  </>
                )}
              </NavLink>
            </li>
          ))}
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
              borderRadius: 8, marginBottom: 4, direction: 'rtl', transition: 'color 0.2s',
            }}
            title="الموقع العام"
          >
            <Shield size={14} />
            <span>الموقع العام</span>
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
            fontSize: '0.875rem', fontWeight: 500, direction: 'rtl',
            transition: 'all 0.2s', fontFamily: 'inherit',
          }}
          title="تسجيل الخروج"
        >
          <LogOut size={16} style={{ flexShrink: 0 }} />
          {!collapsed && <span>تسجيل الخروج</span>}
        </button>
      </div>
    </aside>
  );
}
