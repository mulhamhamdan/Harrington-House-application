import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useToast } from '../../../context/ToastContext';
import {
  Users, UserPlus, Shield, ShieldCheck, Mail, Phone, Lock,
  Search, Filter, CheckCircle2, XCircle, Edit2, Loader2,
  GraduationCap, Briefcase, DollarSign, UserCheck, Key, Eye, EyeOff
} from 'lucide-react';

export const ROLE_CONFIG = {
  admin: {
    labelAr: 'مدير عام (Super Admin)',
    labelEn: 'Super Admin',
    labelFr: 'Administrateur Principal',
    color: '#c4952a',
    bg: 'rgba(196,149,42,0.12)',
    icon: ShieldCheck,
    descAr: 'صلاحيات كاملة غير مقيدة على كافة أقسام النظام والماليات والمستخدمين',
    descEn: 'Full unrestricted access to all system modules, finances, and user management',
    descFr: 'Accès complet sans restriction à tous les modules, finances et utilisateurs'
  },
  academic_director: {
    labelAr: 'مدير بيداغوجي (Academic Director)',
    labelEn: 'Academic Director',
    labelFr: 'Directeur Académique',
    color: '#8b5cf6',
    bg: 'rgba(139,92,246,0.12)',
    icon: GraduationCap,
    descAr: 'إدارة الكورسات، الجداول، الأساتذة، الحضور، واعتماد شهادات التدريس',
    descEn: 'Manage courses, schedules, instructors, attendance, and issue certificates',
    descFr: 'Gestion des cours, plannings, enseignants, présences et attestations'
  },
  receptionist: {
    labelAr: 'موظف استقبال وتسجيل (Receptionist)',
    labelEn: 'Receptionist / Registrar',
    labelFr: 'Réceptionniste / Scolarité',
    color: '#3b82f6',
    bg: 'rgba(59,130,246,0.12)',
    icon: Briefcase,
    descAr: 'تسجيل وإدارة الطلاب، الكورسات والمجموعات، الجداول والحصص، الحضور والغياب، واختبارات القبول (بدون ماليات أو إدارة الأساتذة)',
    descEn: 'Students, courses & groups, scheduling, attendance, and placement exams (restricted from finances and faculty management)',
    descFr: 'Étudiants, cours & groupes, plannings, présences et tests de niveau (accès restreint aux finances et enseignants)'
  },
  teacher: {
    labelAr: 'أستاذ محاضر (Teacher)',
    labelEn: 'Teacher / Faculty',
    labelFr: 'Enseignant / Formateur',
    color: '#10b981',
    bg: 'rgba(16,185,129,0.12)',
    icon: GraduationCap,
    descAr: 'الوصول محصور لحصصه ومجموعاته فقط، تحضير الحضور، ورصد الدرجات',
    descEn: 'Access restricted to assigned classes and groups, attendance tracking, and grading',
    descFr: 'Accès réservé aux cours et groupes assignés, suivi des présences et notes'
  },
  accountant: {
    labelAr: 'محاسب مالي (Financial Officer)',
    labelEn: 'Financial Officer',
    labelFr: 'Responsable Financier',
    color: '#f59e0b',
    bg: 'rgba(245,158,11,0.12)',
    icon: DollarSign,
    descAr: 'إدارة مدفوعات الطلاب، مصاريف المعهد، وحساب مستحقات وأجور الأساتذة',
    descEn: 'Manage student payments, institute expenses, and faculty compensation calculations',
    descFr: 'Gestion des paiements étudiants, charges de l\'institut et honoraires enseignants'
  }
};

export function getRoleLabel(roleKey, lang) {
  const role = ROLE_CONFIG[roleKey];
  if (!role) return roleKey;
  if (lang === 'ar') return role.labelAr;
  if (lang === 'fr') return role.labelFr;
  return role.labelEn;
}

export function getRoleDesc(roleKey, lang) {
  const role = ROLE_CONFIG[roleKey];
  if (!role) return '';
  if (lang === 'ar') return role.descAr;
  if (lang === 'fr') return role.descFr || role.descEn || role.descAr;
  return role.descEn || role.descAr;
}

export const USER_MGMT_I18N = {
  ar: {
    pageTitle: 'إدارة المستخدمين والصلاحيات (Staff & Roles)',
    pageSub: 'التحكم بحسابات الموظفين، موظفي الاستقبال، والمحاضرين، وتعيين أدوار الوصول للنظام',
    btnAddUser: 'إضافة مستخدم جديد',
    statTotal: 'إجمالي الحسابات المسجلة',
    statAdmins: 'المدراء (Super Admins)',
    statReceptionists: 'موظفو الاستقبال والتسجيل',
    statTeachers: 'الأساتذة والمحاضرون',
    searchPlaceholder: 'بحث بالاسم، البريد الإلكتروني، أو الهاتف...',
    allRoles: 'جميع الأدوار والصلاحيات',
    colUser: 'المستخدم',
    colRole: 'الدور والصلاحية',
    colPhone: 'الهاتف',
    colAcademicLink: 'الربط الأكاديمي',
    colStatus: 'الحالة',
    colActions: 'إجراءات',
    loadingUsers: 'جاري تحميل سجل المستخدمين...',
    noUsersTitle: 'لم يتم العثور على أي مستخدمين',
    noUsersSub: 'جرب تعديل كلمات البحث أو إضافة مستخدم جديد للنظام',
    linkedTo: (name) => `مرتبط بـ: ${name}`,
    unlinked: 'غير مرتبط بسجل',
    active: 'نشط',
    disabled: 'معطل',
    toggleStatusTitle: 'اضغط للتبديل بين التفعيل والتجميد',
    btnEditRole: 'تعديل الدور',
    modalAddTitle: 'إنشاء حساب موظف / أستاذ جديد',
    labelFullName: 'الاسم الكامل للموظف *',
    placeholderFullName: 'مثال: سارة بوعلام',
    labelEmail: 'البريد الإلكتروني المهني (اسم المستخدم للدخول) *',
    labelPassword: 'كلمة المرور الأولية * (6 خانات على الأقل)',
    labelPhone: 'رقم الهاتف',
    labelRole: 'الدور والصلاحية الأكاديمية (Role) *',
    teacherLinkBoxTitle: '🔗 ربط الحساب بسجل الأستاذ في الأكاديمية',
    selectTeacherPlaceholder: '-- اختر الأستاذ لربط حصصه ومجموعاته --',
    teacherLinkNote: '✓ الربط يتيح للأستاذ رؤية حصصه وتحضير الحضور لمجموعاته تلقائياً',
    teacherLinkWarningTitle: 'لم يتم ربط الحساب بسجل أستاذ',
    teacherLinkWarningIntro: 'إذا أنشأت الحساب بدون ربط:',
    teacherLinkWarningLi1: 'لن يظهر رابط "ملفي الشخصي" في الشريط الجانبي',
    teacherLinkWarningLi2: 'لن تظهر له أي مجموعة دراسية في صفحة الحضور',
    teacherLinkWarningLi3: 'يمكن إصلاح ذلك لاحقاً بالضغط على "تعديل الدور" في الجدول',
    noTeachersNotice: '💡 لا توجد سجلات أساتذة بعد.',
    btnGoToTeachers: 'انتقل لإدارة المعلمين لإضافة ملف أولاً ←',
    btnCreateSubmit: 'إنشاء وتفعيل الحساب',
    creating: 'جاري الإنشاء...',
    btnCancel: 'إلغاء',
    modalEditTitle: (name) => `تعديل صلاحيات: ${name}`,
    labelActiveAccount: 'الحساب نشط ويمكنه تسجيل الدخول',
    noLinkOption: '-- بدون ربط --',
    btnSaveSubmit: 'حفظ التعديلات',
    saving: 'جاري الحفظ...',
    toastLoadError: 'خطأ أثناء تحميل بيانات المستخدمين',
    toastRequiredFields: 'يرجى ملء جميع الحقول المطلوبة',
    toastPassLength: 'يجب أن تكون كلمة المرور 6 أحرف على الأقل',
    toastCreated: (name, role) => `تم إنشاء حساب ${name} بنجاح بصلاحية (${role})`,
    toastCreateError: 'حدث خطأ أثناء إنشاء المستخدم',
    toastUpdated: 'تم تحديث بيانات المستخدم وصلاحياته بنجاح',
    toastUpdateError: 'حدث خطأ أثناء تعديل المستخدم',
    toastAccountActive: 'تم تفعيل الحساب',
    toastAccountDisabled: 'تم تجميد الحساب وإيقافه',
    toastStatusToggleError: 'فشل تحديث حالة الحساب'
  },
  en: {
    pageTitle: 'Staff & Roles Management',
    pageSub: 'Manage staff, receptionists, and instructor accounts and assign access roles',
    btnAddUser: 'Add New User',
    statTotal: 'Total Registered Accounts',
    statAdmins: 'Super Admins',
    statReceptionists: 'Reception & Registration',
    statTeachers: 'Teachers & Faculty',
    searchPlaceholder: 'Search by name, email, or phone...',
    allRoles: 'All Roles & Permissions',
    colUser: 'User',
    colRole: 'Role & Permission',
    colPhone: 'Phone',
    colAcademicLink: 'Academic Link',
    colStatus: 'Status',
    colActions: 'Actions',
    loadingUsers: 'Loading users directory...',
    noUsersTitle: 'No users found',
    noUsersSub: 'Try adjusting your search terms or add a new user to the system',
    linkedTo: (name) => `Linked to: ${name}`,
    unlinked: 'Not linked to a profile',
    active: 'Active',
    disabled: 'Inactive',
    toggleStatusTitle: 'Click to toggle activation status',
    btnEditRole: 'Edit Role',
    modalAddTitle: 'Create New Staff / Faculty Account',
    labelFullName: 'Staff Full Name *',
    placeholderFullName: 'e.g. Sarah Boualam',
    labelEmail: 'Work Email (Login Username) *',
    labelPassword: 'Initial Password * (minimum 6 characters)',
    labelPhone: 'Phone Number',
    labelRole: 'Academic Role & Permission *',
    teacherLinkBoxTitle: '🔗 Link account to Academy Faculty record',
    selectTeacherPlaceholder: '-- Select instructor to link classes & groups --',
    teacherLinkNote: '✓ Linking allows the instructor to view classes and track attendance automatically',
    teacherLinkWarningTitle: 'Account is not linked to a faculty profile',
    teacherLinkWarningIntro: 'If created without linking:',
    teacherLinkWarningLi1: 'The "My Profile" tab will not appear in the sidebar',
    teacherLinkWarningLi2: 'No course groups will appear in the attendance page',
    teacherLinkWarningLi3: 'This can be linked later by clicking "Edit Role" in the table',
    noTeachersNotice: '💡 No faculty profiles created yet.',
    btnGoToTeachers: 'Go to Teachers Management to add profile first →',
    btnCreateSubmit: 'Create & Activate Account',
    creating: 'Creating...',
    btnCancel: 'Cancel',
    modalEditTitle: (name) => `Edit Permissions: ${name}`,
    labelActiveAccount: 'Account is active and allowed to log in',
    noLinkOption: '-- No link --',
    btnSaveSubmit: 'Save Changes',
    saving: 'Saving...',
    toastLoadError: 'Error loading user data',
    toastRequiredFields: 'Please fill in all required fields',
    toastPassLength: 'Password must be at least 6 characters',
    toastCreated: (name, role) => `Created account for ${name} with role (${role})`,
    toastCreateError: 'Error occurred while creating user',
    toastUpdated: 'User details and permissions updated successfully',
    toastUpdateError: 'Error occurred while modifying user',
    toastAccountActive: 'Account activated',
    toastAccountDisabled: 'Account suspended and disabled',
    toastStatusToggleError: 'Failed to update account status'
  },
  fr: {
    pageTitle: 'Gestion des Utilisateurs et Rôles (Staff & Roles)',
    pageSub: 'Contrôlez les comptes employés, réceptionnistes et enseignants, et attribuez les rôles d\'accès',
    btnAddUser: 'Ajouter un utilisateur',
    statTotal: 'Total des comptes enregistrés',
    statAdmins: 'Administrateurs (Super Admins)',
    statReceptionists: 'Réception et Inscription',
    statTeachers: 'Enseignants et Formateurs',
    searchPlaceholder: 'Rechercher par nom, e-mail ou téléphone...',
    allRoles: 'Tous les rôles et permissions',
    colUser: 'Utilisateur',
    colRole: 'Rôle et Permission',
    colPhone: 'Téléphone',
    colAcademicLink: 'Lien académique',
    colStatus: 'Statut',
    colActions: 'Actions',
    loadingUsers: 'Chargement des utilisateurs...',
    noUsersTitle: 'Aucun utilisateur trouvé',
    noUsersSub: 'Essayez de modifier vos critères de recherche ou ajoutez un utilisateur',
    linkedTo: (name) => `Lié à : ${name}`,
    unlinked: 'Non lié à un profil',
    active: 'Actif',
    disabled: 'Désactivé',
    toggleStatusTitle: 'Cliquer pour activer ou désactiver',
    btnEditRole: 'Modifier le rôle',
    modalAddTitle: 'Créer un compte employé / enseignant',
    labelFullName: 'Nom complet de l\'employé *',
    placeholderFullName: 'Ex : Sarah Boualam',
    labelEmail: 'E-mail professionnel (identifiant de connexion) *',
    labelPassword: 'Mot de passe initial * (6 caractères min.)',
    labelPhone: 'Numéro de téléphone',
    labelRole: 'Rôle et permissions d\'accès *',
    teacherLinkBoxTitle: '🔗 Lier le compte au dossier enseignant de l\'académie',
    selectTeacherPlaceholder: '-- Sélectionner l\'enseignant pour lier ses cours --',
    teacherLinkNote: '✓ La liaison permet à l\'enseignant de voir ses cours et gérer les présences automatiquement',
    teacherLinkWarningTitle: 'Compte non lié à un profil enseignant',
    teacherLinkWarningIntro: 'Si vous créez le compte sans liaison :',
    teacherLinkWarningLi1: 'L\'onglet « Mon profil » n\'apparaîtra pas dans la barre latérale',
    teacherLinkWarningLi2: 'Aucun groupe d\'étudiants n\'apparaîtra dans la page des présences',
    teacherLinkWarningLi3: 'Vous pourrez corriger cela ultérieurement via « Modifier le rôle »',
    noTeachersNotice: '💡 Aucun profil enseignant n\'existe pour le moment.',
    btnGoToTeachers: 'Aller à la gestion des enseignants pour créer un profil →',
    btnCreateSubmit: 'Créer et activer le compte',
    creating: 'Création en cours...',
    btnCancel: 'Annuler',
    modalEditTitle: (name) => `Modifier les permissions : ${name}`,
    labelActiveAccount: 'Le compte est actif et autorisé à se connecter',
    noLinkOption: '-- Sans liaison --',
    btnSaveSubmit: 'Enregistrer les modifications',
    saving: 'Enregistrement...',
    toastLoadError: 'Erreur lors du chargement des utilisateurs',
    toastRequiredFields: 'Veuillez remplir tous les champs obligatoires',
    toastPassLength: 'Le mot de passe doit comporter au moins 6 caractères',
    toastCreated: (name, role) => `Compte créé avec succès pour ${name} avec le rôle (${role})`,
    toastCreateError: 'Une erreur est survenue lors de la création de l\'utilisateur',
    toastUpdated: 'Données utilisateur et permissions mises à jour avec succès',
    toastUpdateError: 'Une erreur est survenue lors de la modification',
    toastAccountActive: 'Compte activé',
    toastAccountDisabled: 'Compte suspendu et désactivé',
    toastStatusToggleError: 'Échec de la mise à jour du statut du compte'
  }
};

export default function UserManagement() {
  const { profile } = useAuth();
  const { language, isRtl } = useLanguage();
  const tr = USER_MGMT_I18N[language] || USER_MGMT_I18N.en;
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [teachersList, setTeachersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Add Form
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: '',
    role: 'receptionist',
    linked_teacher_id: ''
  });
  const [showPassword, setShowPassword] = useState(false);

  // Edit Form
  const [editForm, setEditForm] = useState({
    full_name: '',
    role: '',
    phone: '',
    linked_teacher_id: '',
    is_active: true
  });

  async function loadData() {
    setLoading(true);
    try {
      const [uRes, tRes] = await Promise.all([
        portalClient.database
          .from('user_profiles')
          .select('*')
          .order('created_at', { ascending: false }),
        portalClient.database
          .from('academy_teachers')
          .select('id, full_name, specialization, phone')
          .order('full_name', { ascending: true })
      ]);

      if (uRes.data) setUsers(uRes.data);
      if (tRes.data) setTeachersList(tRes.data);
    } catch (e) {
      console.warn('Load users error:', e);
      showToast(tr.toastLoadError, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleCreateUser(e) {
    e.preventDefault();
    if (!form.full_name.trim() || !form.email.trim() || !form.password) {
      showToast(tr.toastRequiredFields, 'warning');
      return;
    }
    if (form.password.length < 6) {
      showToast(tr.toastPassLength, 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const cleanEmail = form.email.toLowerCase().trim();
      const stagingUrl = import.meta.env.VITE_STAGING_INSFORGE_URL || 'https://67zrw32e-hmi.eu-central.insforge.app';
      const stagingAnonKey = import.meta.env.VITE_STAGING_INSFORGE_ANON_KEY || 'anon_1a7f949914326628a41cd51c80266e9611ed53ab897a45da9e74c325040af746';

      // 1. Create auth user in InsForge backend via direct fetch
      // This creates the auth credential without replacing the current admin's localStorage session!
      let authUserId = null;
      try {
        const authRes = await fetch(`${stagingUrl}/api/auth/users`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': stagingAnonKey,
            'Authorization': `Bearer ${stagingAnonKey}`
          },
          body: JSON.stringify({
            email: cleanEmail,
            password: form.password,
            name: form.full_name.trim()
          })
        });

        const authData = await authRes.json();
        if (authRes.ok && (authData.data?.user?.id || authData.user?.id || authData.id)) {
          authUserId = authData.data?.user?.id || authData.user?.id || authData.id;
        } else if (authData.message?.includes('already exists') || authData.error?.includes('already')) {
          // If auth user already exists in auth.users, query their actual UUID
          const { data: rpcId } = await portalClient.database.rpc('get_auth_user_id', { p_email: cleanEmail });
          authUserId = rpcId || null;
        } else {
          throw new Error(authData.message || authData.error || 'فشل إنشاء حساب المصادقة');
        }
      } catch (authErr) {
        console.warn('Auth creation note:', authErr.message);
        // Fallback: try querying actual auth user UUID
        try {
          const { data: rpcId } = await portalClient.database.rpc('get_auth_user_id', { p_email: cleanEmail });
          if (rpcId) authUserId = rpcId;
        } catch (_) {}
      }

      // Check if a profile record with this email already exists
      const { data: existingProfile } = await portalClient.database
        .from('user_profiles')
        .select('id')
        .ilike('email', cleanEmail)
        .maybeSingle();

      // 2. Insert or update record in user_profiles table
      const profilePayload = {
        ...(authUserId ? { auth_user_id: authUserId } : {}),
        full_name: form.full_name.trim(),
        email: cleanEmail,
        role: form.role,
        phone: form.phone.trim() || null,
        linked_teacher_id: form.role === 'teacher' ? (form.linked_teacher_id || null) : null,
        is_active: true
      };

      if (existingProfile) {
        const { error } = await portalClient.database
          .from('user_profiles')
          .update(profilePayload)
          .eq('id', existingProfile.id);
        if (error) throw error;
      } else {
        const { error } = await portalClient.database
          .from('user_profiles')
          .insert([profilePayload]);
        if (error) throw error;
      }

      showToast(tr.toastCreated(form.full_name, getRoleLabel(form.role, language)), 'success');
      setShowAddModal(false);
      setForm({
        full_name: '',
        email: '',
        password: '',
        phone: '',
        role: 'receptionist',
        linked_teacher_id: ''
      });
      loadData();
    } catch (err) {
      showToast(err.message || tr.toastCreateError, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateUser(e) {
    e.preventDefault();
    if (!editingUser) return;

    setSubmitting(true);
    try {
      const updatePayload = {
        full_name: editForm.full_name.trim(),
        role: editForm.role,
        phone: editForm.phone.trim() || null,
        linked_teacher_id: editForm.role === 'teacher' ? (editForm.linked_teacher_id || null) : null,
        is_active: editForm.is_active
      };

      const { error } = await portalClient.database
        .from('user_profiles')
        .update(updatePayload)
        .eq('id', editingUser.id);

      if (error) throw error;

      showToast(tr.toastUpdated, 'success');
      setEditingUser(null);
      loadData();
    } catch (err) {
      showToast(err.message || tr.toastUpdateError, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(user) {
    try {
      const newStatus = !user.is_active;
      const { error } = await portalClient.database
        .from('user_profiles')
        .update({ is_active: newStatus })
        .eq('id', user.id);

      if (error) throw error;

      showToast(newStatus ? tr.toastAccountActive : tr.toastAccountDisabled, newStatus ? 'success' : 'warning');
      setUsers(users.map(u => u.id === user.id ? { ...u, is_active: newStatus } : u));
    } catch (err) {
      showToast(err.message || tr.toastStatusToggleError, 'error');
    }
  }

  // Filtered users
  const filteredUsers = users.filter(u => {
    const q = search.toLowerCase();
    const matchesSearch = !q ||
      u.full_name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.phone?.includes(q);
    const matchesRole = !roleFilter || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  // Role counters
  const totalCount = users.length;
  const adminCount = users.filter(u => u.role === 'admin').length;
  const receptionistCount = users.filter(u => u.role === 'receptionist').length;
  const teacherCount = users.filter(u => u.role === 'teacher').length;

  return (
    <div style={{ padding: '2rem', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left', fontFamily: isRtl ? "'Cairo','Segoe UI',sans-serif" : "'Inter',-apple-system,BlinkMacSystemFont,sans-serif", color: 'var(--ink)' }}>
      
      {/* ── Page Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {tr.pageTitle}
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.88rem' }}>
            {tr.pageSub}
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '0.65rem 1.35rem', borderRadius: 9,
            background: 'var(--gold)', color: '#fff', border: 'none',
            fontWeight: 800, fontSize: '0.88rem', cursor: 'pointer',
            boxShadow: 'var(--shadow-sm)', fontFamily: 'inherit'
          }}
        >
          <UserPlus size={17} />
          <span>{tr.btnAddUser}</span>
        </button>
      </div>

      {/* ── KPI Stats Cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 12, padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(10,37,64,0.08)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Users size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 700 }}>{tr.statTotal}</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--navy)' }}>{totalCount}</div>
          </div>
        </div>

        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 12, padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(196,149,42,0.12)', color: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShieldCheck size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 700 }}>{tr.statAdmins}</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--gold)' }}>{adminCount}</div>
          </div>
        </div>

        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 12, padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(59,130,246,0.12)', color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Briefcase size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 700 }}>{tr.statReceptionists}</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#3b82f6' }}>{receptionistCount}</div>
          </div>
        </div>

        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 12, padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(16,185,129,0.12)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <GraduationCap size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 700 }}>{tr.statTeachers}</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#10b981' }}>{teacherCount}</div>
          </div>
        </div>
      </div>

      {/* ── Filters & Search ── */}
      <div style={{
        background: 'var(--white)', border: '1px solid var(--border)',
        borderRadius: 12, padding: '0.85rem 1.25rem', marginBottom: '1.25rem',
        display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center',
        boxShadow: 'var(--shadow-sm)'
      }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={15} style={{
            position: 'absolute',
            right: isRtl ? 12 : 'auto',
            left: isRtl ? 'auto' : 12,
            top: '50%', transform: 'translateY(-50%)',
            color: 'var(--ink-muted)'
          }} />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={tr.searchPlaceholder}
            style={{
              width: '100%', boxSizing: 'border-box',
              padding: isRtl ? '0.55rem 2.2rem 0.55rem 0.85rem' : '0.55rem 0.85rem 0.55rem 2.2rem',
              borderRadius: 8, border: '1px solid var(--border)',
              background: 'var(--cream)', color: 'var(--ink)', fontSize: '0.85rem',
              fontFamily: 'inherit', outline: 'none'
            }}
          />
        </div>

        <select
          value={roleFilter}
          onChange={e => setRoleFilter(e.target.value)}
          style={{
            padding: '0.55rem 0.85rem', borderRadius: 8,
            border: '1px solid var(--border)', background: 'var(--cream)',
            color: 'var(--ink)', fontSize: '0.85rem', fontFamily: 'inherit', outline: 'none'
          }}
        >
          <option value="">{tr.allRoles}</option>
          {Object.entries(ROLE_CONFIG).map(([key]) => (
            <option key={key} value={key}>
              {getRoleLabel(key, language)}
            </option>
          ))}
        </select>
      </div>

      {/* ── Users Table ── */}
      <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
        {loading ? (
          <div style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--ink-muted)' }}>
            <Loader2 size={32} className="spin" style={{ margin: '0 auto 8px', color: 'var(--gold)' }} />
            <div>{tr.loadingUsers}</div>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--ink-muted)' }}>
            <Users size={40} style={{ margin: '0 auto 8px', opacity: 0.3 }} />
            <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--navy)' }}>{tr.noUsersTitle}</div>
            <div style={{ fontSize: '0.82rem', marginTop: 4 }}>{tr.noUsersSub}</div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: 'var(--cream)', borderBottom: '1px solid var(--border)', color: 'var(--ink-muted)', fontSize: '0.78rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '0.85rem 1.25rem', textAlign: isRtl ? 'right' : 'left' }}>{tr.colUser}</th>
                  <th style={{ padding: '0.85rem 1rem', textAlign: isRtl ? 'right' : 'left' }}>{tr.colRole}</th>
                  <th style={{ padding: '0.85rem 1rem', textAlign: isRtl ? 'right' : 'left' }}>{tr.colPhone}</th>
                  <th style={{ padding: '0.85rem 1rem', textAlign: isRtl ? 'right' : 'left' }}>{tr.colAcademicLink}</th>
                  <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>{tr.colStatus}</th>
                  <th style={{ padding: '0.85rem 1.25rem', textAlign: 'center' }}>{tr.colActions}</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u, idx) => {
                  const roleInfo = ROLE_CONFIG[u.role] || ROLE_CONFIG.receptionist;
                  const RoleIcon = roleInfo.icon;
                  const linkedTeacher = teachersList.find(t => t.id === u.linked_teacher_id);

                  return (
                    <tr key={u.id} style={{ borderBottom: idx !== filteredUsers.length - 1 ? '1px solid var(--border)' : 'none', transition: 'background 0.15s' }}>
                      {/* Name & Email */}
                      <td style={{ padding: '1rem 1.25rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 38, height: 38, borderRadius: '50%',
                            background: roleInfo.bg, color: roleInfo.color,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontWeight: 800, fontSize: '0.95rem', flexShrink: 0
                          }}>
                            {u.full_name?.[0]?.toUpperCase() || 'U'}
                          </div>
                          <div>
                            <div style={{ fontWeight: 800, color: 'var(--navy)' }}>{u.full_name}</div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }}>{u.email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Role Badge */}
                      <td style={{ padding: '1rem' }}>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 6,
                          padding: '3px 10px', borderRadius: 100, fontSize: '0.76rem', fontWeight: 700,
                          background: roleInfo.bg, color: roleInfo.color, border: `1px solid ${roleInfo.color}35`
                        }}>
                          <RoleIcon size={13} />
                          {getRoleLabel(u.role, language)}
                        </span>
                      </td>

                      {/* Phone */}
                      <td style={{ padding: '1rem', color: 'var(--navy)', direction: 'ltr', textAlign: isRtl ? 'right' : 'left', fontWeight: 600 }}>
                        {u.phone || '—'}
                      </td>

                      {/* Linked Teacher */}
                      <td style={{ padding: '1rem' }}>
                        {u.role === 'teacher' ? (
                          linkedTeacher ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.76rem', color: '#10b981', background: 'rgba(16,185,129,0.08)', padding: '2px 8px', borderRadius: 6, border: '1px solid rgba(16,185,129,0.2)' }}>
                              <CheckCircle2 size={12} /> {tr.linkedTo(linkedTeacher.full_name)}
                            </span>
                          ) : (
                            <span style={{ fontSize: '0.76rem', color: '#ef4444', background: 'rgba(239,68,68,0.08)', padding: '2px 8px', borderRadius: 6 }}>
                              {tr.unlinked}
                            </span>
                          )
                        ) : (
                          <span style={{ color: 'var(--ink-light)', fontSize: '0.75rem' }}>—</span>
                        )}
                      </td>

                      {/* Active Status */}
                      <td style={{ padding: '1rem', textAlign: 'center' }}>
                        <button
                          onClick={() => handleToggleActive(u)}
                          title={tr.toggleStatusTitle}
                          style={{
                            border: 'none', background: 'none', cursor: 'pointer', padding: 0
                          }}
                        >
                          {u.is_active ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 10px', borderRadius: 100, fontSize: '0.74rem', fontWeight: 700, background: 'rgba(22,163,74,0.1)', color: '#16a34a', border: '1px solid rgba(22,163,74,0.2)' }}>
                              <CheckCircle2 size={12} /> {tr.active}
                            </span>
                          ) : (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 10px', borderRadius: 100, fontSize: '0.74rem', fontWeight: 700, background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)' }}>
                              <XCircle size={12} /> {tr.disabled}
                            </span>
                          )}
                        </button>
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '1rem 1.25rem', textAlign: 'center' }}>
                        <button
                          onClick={() => {
                            setEditingUser(u);
                            setEditForm({
                              full_name: u.full_name || '',
                              role: u.role || 'receptionist',
                              phone: u.phone || '',
                              linked_teacher_id: u.linked_teacher_id || '',
                              is_active: u.is_active ?? true
                            });
                          }}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            padding: '0.4rem 0.85rem', borderRadius: 7,
                            background: 'var(--cream)', border: '1px solid var(--border)',
                            color: 'var(--navy)', fontSize: '0.78rem', fontWeight: 700,
                            cursor: 'pointer', fontFamily: 'inherit'
                          }}
                        >
                          <Edit2 size={13} /> {tr.btnEditRole}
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

      {/* ── MODAL 1: ADD NEW USER ── */}
      {showAddModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1200,
          background: 'rgba(0,19,38,0.65)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
          padding: '1.5rem 1rem', overflowY: 'auto',
          direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left'
        }}>
          <div style={{
            background: 'var(--white)', borderRadius: 14, width: '100%', maxWidth: 520,
            boxShadow: 'var(--shadow-xl)', border: '1px solid var(--border)',
            display: 'flex', flexDirection: 'column',
            maxHeight: '90vh', margin: 'auto'
          }}>
            {/* Sticky header */}
            <div style={{ padding: '1.25rem 1.75rem 0.75rem', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <UserPlus size={20} color="var(--gold)" />
                  <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.1rem', fontWeight: 800 }}>
                    {tr.modalAddTitle}
                  </h3>
                </div>
                <button
                  onClick={() => setShowAddModal(false)}
                  style={{ background: 'none', border: 'none', color: 'var(--ink-muted)', cursor: 'pointer', fontSize: '1.1rem' }}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Scrollable body */}
            <div style={{ overflowY: 'auto', flex: 1, padding: '1.25rem 1.75rem' }}>
            <form onSubmit={handleCreateUser}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>
                    {tr.labelFullName}
                  </label>
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={e => setForm({ ...form, full_name: e.target.value })}
                    placeholder={tr.placeholderFullName}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid var(--border)', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>
                    {tr.labelEmail}
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    placeholder="sarah@harrington.org"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid var(--border)', boxSizing: 'border-box', direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>
                    {tr.labelPassword}
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={form.password}
                      onChange={e => setForm({ ...form, password: e.target.value })}
                      placeholder="••••••••"
                      style={{ width: '100%', padding: '0.55rem 2.2rem 0.55rem 0.55rem', borderRadius: 7, border: '1px solid var(--border)', boxSizing: 'border-box', direction: 'ltr' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(p => !p)}
                      style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--ink-muted)', cursor: 'pointer' }}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>
                    {tr.labelPhone}
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={e => setForm({ ...form, phone: e.target.value })}
                    placeholder="0550 12 34 56"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid var(--border)', boxSizing: 'border-box', direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>
                    {tr.labelRole}
                  </label>
                  <select
                    value={form.role}
                    onChange={e => setForm({ ...form, role: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid var(--border)', boxSizing: 'border-box', background: '#fff' }}
                  >
                    {Object.entries(ROLE_CONFIG).map(([key]) => (
                      <option key={key} value={key}>
                        {getRoleLabel(key, language)}
                      </option>
                    ))}
                  </select>
                  <div style={{ fontSize: '0.72rem', color: 'var(--gold)', marginTop: 4, fontWeight: 600 }}>
                    {getRoleDesc(form.role, language)}
                  </div>
                </div>

                {/* If role is teacher: Link with academy_teachers */}
                {form.role === 'teacher' && (
                  <div style={{ border: '1px solid rgba(16,185,129,0.3)', borderRadius: 10, overflow: 'hidden' }}>
                    <div style={{ background: 'rgba(16,185,129,0.07)', padding: '0.7rem 0.9rem', borderBottom: '1px solid rgba(16,185,129,0.2)' }}>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#10b981', marginBottom: 4 }}>
                        {tr.teacherLinkBoxTitle}
                      </label>
                      <select
                        value={form.linked_teacher_id}
                        onChange={e => setForm({ ...form, linked_teacher_id: e.target.value })}
                        style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: `1px solid ${!form.linked_teacher_id ? 'rgba(239,68,68,0.4)' : 'rgba(16,185,129,0.4)'}`, boxSizing: 'border-box', background: '#fff' }}
                      >
                        <option value="">{tr.selectTeacherPlaceholder}</option>
                        {teachersList.map(t => (
                          <option key={t.id} value={t.id}>
                            {t.full_name} {t.specialization ? `(${t.specialization})` : ''} {t.phone ? `- ${t.phone}` : ''}
                          </option>
                        ))}
                      </select>
                      <div style={{ fontSize: '0.7rem', color: '#10b981', marginTop: 4, fontWeight: 600 }}>
                        {tr.teacherLinkNote}
                      </div>
                    </div>

                    {/* WARNING when teacher has no linked profile */}
                    {!form.linked_teacher_id && (
                      <div style={{ background: 'rgba(239,68,68,0.06)', padding: '0.7rem 0.9rem' }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                          <span style={{ fontSize: '1rem', flexShrink: 0, marginTop: 1 }}>⚠️</span>
                          <div>
                            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#dc2626', marginBottom: 3 }}>
                              {tr.teacherLinkWarningTitle}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#7f1d1d', lineHeight: 1.55 }}>
                              {tr.teacherLinkWarningIntro}
                              <ul style={{ margin: '4px 0 0 0', paddingRight: isRtl ? 16 : 0, paddingLeft: isRtl ? 0 : 16 }}>
                                <li>{tr.teacherLinkWarningLi1}</li>
                                <li>{tr.teacherLinkWarningLi2}</li>
                                <li>{tr.teacherLinkWarningLi3}</li>
                              </ul>
                            </div>
                            {teachersList.length === 0 && (
                              <div style={{ marginTop: 6, padding: '0.5rem 0.7rem', background: 'rgba(234,179,8,0.1)', border: '1px solid rgba(234,179,8,0.3)', borderRadius: 6 }}>
                                <div style={{ fontSize: '0.72rem', color: '#92400e', fontWeight: 700, marginBottom: 6 }}>
                                  {tr.noTeachersNotice}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => { setShowAddModal(false); navigate('/portal/teachers'); }}
                                  style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 5,
                                    padding: '0.35rem 0.75rem', borderRadius: 6,
                                    background: 'var(--gold)', color: '#fff',
                                    border: 'none', fontSize: '0.73rem', fontWeight: 700,
                                    cursor: 'pointer', fontFamily: 'inherit'
                                  }}
                                >
                                  {tr.btnGoToTeachers}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10, marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                  <button
                    type="submit"
                    disabled={submitting}
                    style={{
                      flex: 1, padding: '0.65rem', borderRadius: 8,
                      background: 'var(--gold)', color: '#fff', border: 'none',
                      fontWeight: 800, fontSize: '0.85rem', cursor: submitting ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
                    }}
                  >
                    {submitting && <Loader2 size={15} className="spin" />}
                    {submitting ? tr.creating : tr.btnCreateSubmit}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    style={{ padding: '0.65rem 1.25rem', borderRadius: 8, background: 'var(--cream)', border: '1px solid var(--border)', cursor: 'pointer' }}
                  >
                    {tr.btnCancel}
                  </button>
                </div>
              </div>
            </form>
            </div>{/* end scrollable body */}
          </div>
        </div>
      )}

      {/* ── MODAL 2: EDIT USER ROLE & DETAILS ── */}
      {editingUser && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1200,
          background: 'rgba(0,19,38,0.65)', backdropFilter: 'blur(5px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem',
          direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left'
        }}>
          <div style={{
            background: 'var(--white)', borderRadius: 14, width: '100%', maxWidth: 480,
            padding: '1.75rem', boxShadow: 'var(--shadow-xl)', border: '1px solid var(--border)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Edit2 size={18} color="var(--gold)" />
                <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.1rem', fontWeight: 800 }}>
                  {tr.modalEditTitle(editingUser.full_name)}
                </h3>
              </div>
              <button
                onClick={() => setEditingUser(null)}
                style={{ background: 'none', border: 'none', color: 'var(--ink-muted)', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateUser}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>
                    {tr.labelFullName}
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.full_name}
                    onChange={e => setEditForm({ ...editForm, full_name: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid var(--border)', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>
                    {tr.labelPhone}
                  </label>
                  <input
                    type="tel"
                    value={editForm.phone}
                    onChange={e => setEditForm({ ...editForm, phone: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid var(--border)', boxSizing: 'border-box', direction: 'ltr', textAlign: isRtl ? 'right' : 'left' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', marginBottom: 4 }}>
                    {tr.labelRole}
                  </label>
                  <select
                    value={editForm.role}
                    onChange={e => setEditForm({ ...editForm, role: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid var(--border)', boxSizing: 'border-box', background: '#fff' }}
                  >
                    {Object.entries(ROLE_CONFIG).map(([key]) => (
                      <option key={key} value={key}>
                        {getRoleLabel(key, language)}
                      </option>
                    ))}
                  </select>
                </div>

                {editForm.role === 'teacher' && (
                  <div style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: 8, padding: '0.75rem' }}>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#10b981', marginBottom: 4 }}>
                      {tr.teacherLinkBoxTitle}
                    </label>
                    <select
                      value={editForm.linked_teacher_id}
                      onChange={e => setEditForm({ ...editForm, linked_teacher_id: e.target.value })}
                      style={{ width: '100%', padding: '0.5rem', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box', background: '#fff' }}
                    >
                      <option value="">{tr.noLinkOption}</option>
                      {teachersList.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.full_name} ({t.specialization})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                  <input
                    type="checkbox"
                    id="edit_is_active"
                    checked={editForm.is_active}
                    onChange={e => setEditForm({ ...editForm, is_active: e.target.checked })}
                  />
                  <label htmlFor="edit_is_active" style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--navy)', cursor: 'pointer' }}>
                    {tr.labelActiveAccount}
                  </label>
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                  <button
                    type="submit"
                    disabled={submitting}
                    style={{
                      flex: 1, padding: '0.65rem', borderRadius: 8,
                      background: 'var(--gold)', color: '#fff', border: 'none',
                      fontWeight: 800, fontSize: '0.85rem', cursor: submitting ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {submitting ? tr.saving : tr.btnSaveSubmit}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    style={{ padding: '0.65rem 1.25rem', borderRadius: 8, background: 'var(--cream)', border: '1px solid var(--border)', cursor: 'pointer' }}
                  >
                    {tr.btnCancel}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
