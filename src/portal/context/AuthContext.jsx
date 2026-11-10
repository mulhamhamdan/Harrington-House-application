import React, { createContext, useContext, useState, useEffect } from 'react';
import { portalClient } from '../../lib/portalClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);      // InsForge auth user object
  const [profile, setProfile] = useState(null); // user_profiles row (role, name, etc.)
  const [loading, setLoading] = useState(true);

  // On mount: check if there's an active session
  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const { data } = await portalClient.auth.getCurrentUser();
        if (cancelled) return;
        if (data?.user) {
          setUser(data.user);
          await loadProfile(data.user.id, data.user);
        }
      } catch (e) {
        console.warn('Portal auth init error:', e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => { cancelled = true; };
  }, []);

  async function loadProfile(authUserId, userObj) {
    try {
      let { data } = await portalClient.database
        .from('user_profiles')
        .select('*')
        .eq('auth_user_id', authUserId)
        .maybeSingle();

      // If not found by auth_user_id, try matching by email as fallback
      if (!data && userObj?.email) {
        const { data: byEmail } = await portalClient.database
          .from('user_profiles')
          .select('*')
          .ilike('email', userObj.email.trim())
          .maybeSingle();

        if (byEmail) {
          data = byEmail;
          // Auto-repair auth_user_id in database asynchronously
          if (byEmail.auth_user_id !== authUserId) {
            portalClient.database
              .from('user_profiles')
              .update({ auth_user_id: authUserId })
              .eq('id', byEmail.id)
              .then(() => {})
              .catch(err => console.warn('Repair auth_user_id error:', err));
          }
        }
      }

      if (data) {
        setProfile(data);
        return data;
      } else {
        // Fallback profile if user_profiles row hasn't been created yet
        const fallback = {
          full_name: userObj?.profile?.name || userObj?.email?.split('@')[0] || 'المستخدم',
          email: userObj?.email || '',
          role: 'receptionist',
          is_active: true
        };
        setProfile(fallback);
        return fallback;
      }
    } catch (e) {
      console.warn('loadProfile error:', e);
      const fallback = {
        full_name: userObj?.profile?.name || 'المستخدم',
        email: userObj?.email || '',
        role: 'receptionist',
        is_active: true
      };
      setProfile(fallback);
      return fallback;
    }
  }

  async function signIn(identifier, password) {
    let cleanEmail = identifier ? identifier.trim() : '';
    if (cleanEmail && !cleanEmail.includes('@')) {
      let code = cleanEmail.toUpperCase();
      if (code.startsWith('TCH-') || code.startsWith('TEA-')) {
        cleanEmail = code.toLowerCase() + '@teacher.harrington.dz';
      } else if (code.startsWith('STU-') || /^\d+$/.test(code)) {
        if (!code.startsWith('STU-')) {
          code = 'STU-' + code;
        }
        cleanEmail = code.toLowerCase() + '@student.harrington.dz';
      } else {
        // Teacher or staff username shorthand without domain (e.g. "nadir.kateb")
        cleanEmail = cleanEmail.toLowerCase() + '@harrington.org';
      }
    }

    const { data, error } = await portalClient.auth.signInWithPassword({ email: cleanEmail, password });
    if (error) return { error };
    const p = await loadProfile(data.user.id, data.user);
    if (p && p.is_active === false) {
      await portalClient.auth.signOut();
      setUser(null);
      setProfile(null);
      return { error: new Error('تم تعطيل هذا الحساب من قِبل إدارة المعهد. يرجى مراجعة الإدارة.') };
    }
    setUser(data.user);
    return { data, profile: p };
  }

  async function signOut() {
    await portalClient.auth.signOut();
    setUser(null);
    setProfile(null);
  }

  const role = profile?.role || null;
  const isAdmin = role === 'admin';
  const isAcademicDirector = role === 'academic_director';
  const isTeacher = role === 'teacher';
  const isReceptionist = role === 'receptionist';
  const isAccountant = role === 'accountant';
  const isStudent = role === 'student';

  return (
    <AuthContext.Provider value={{
      user, profile, loading, role,
      isAdmin, isAcademicDirector, isTeacher, isReceptionist, isAccountant, isStudent,
      signIn, signOut, loadProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
