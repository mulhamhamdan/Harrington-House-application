import React, { useEffect, useState, useCallback } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import {
  Video, FileText, Download, Plus, ExternalLink, BookOpen, X,
  UploadCloud, Folder, Lock, Users, Layers, Pencil, Trash2,
  ChevronRight, ChevronLeft, GraduationCap, AlertCircle, CheckCircle2, Link2
} from 'lucide-react';

const LANG_MAP = {
  english: { ar: 'الإنجليزية', en: 'English', fr: 'Anglais' },
  french:  { ar: 'الفرنسية',  en: 'French',  fr: 'Français' },
  german:  { ar: 'الألمانية',  en: 'German',  fr: 'Allemand' },
  spanish: { ar: 'الإسبانية',  en: 'Spanish', fr: 'Espagnol' }
};

const LANG_COLORS = { english: '#3b82f6', french: '#8b5cf6', german: '#f59e0b', spanish: '#ec4899' };
const FILE_TYPE_COLORS = {
  PDF: '#ef4444', DOCX: '#3b82f6', MP3: '#8b5cf6', ZIP: '#f59e0b',
  VIDEO: '#22c55e', LINK: '#06b6d4', PPTX: '#f97316'
};

const VIRTUAL_ROOMS_I18N = {
  ar: {
    pageTitle: 'الغرف الافتراضية ومخزن الحقائب التعليمية',
    subStudent: 'الغرف المتاحة لك بناءً على مجموعاتك المسجّلة فيها',
    subTeacher: 'غرفك الخاصة — أدر المحتوى والروابط لكل مجموعة تدرسها',
    subAdmin: 'جميع الغرف الافتراضية — فصول التعلم المباشر ومخازن المحتوى',
    btnCreateRoom: 'إنشاء غرفة جديدة',
    loadingRooms: 'جارٍ تحميل الغرف الافتراضية...',
    noRoomsStudentTitle: 'لا توجد غرف متاحة',
    noRoomsStudentDesc: 'لم يتم تسجيلك في أي مجموعة بعد. تواصل مع الاستقبال للتسجيل في كورسك المناسب.',
    noRoomsTitle: 'لا توجد غرف افتراضية',
    noRoomsManageDesc: 'قم بإنشاء أول غرفة افتراضية لمجموعة الكورس',
    noRoomsStaffDesc: 'لا توجد غرف مرتبطة بمجموعاتك حاليًا',
    availableRoomsTitle: (count) => `الغرف المتاحة (${count})`,
    defaultRoomDesc: 'فصل تعليمي افتراضي تفاعلي — رابط مباشر وتبادل المواد الدراسية',
    teacherPrefix: 'الأستاذ:',
    btnJoinLive: 'انضمام للبث المباشر',
    noLiveLink: 'لا يوجد رابط مباشر',
    btnEdit: 'تعديل',
    btnDelete: 'حذف',
    materialsHeader: (count) => `المذكرات والكتب التعليمية (${count})`,
    btnUploadMaterial: 'رفع مذكرة / كتاب',
    emptyMaterialsManage: 'ارفع أول مذكرة أو كتاب تعليمي لهذه الغرفة',
    emptyMaterialsView: 'لا توجد ملفات مرفوعة لهذه الغرفة بعد',
    instituteFallback: 'المعهد',
    btnDownload: 'تنزيل',
    modalCreateTitle: 'إنشاء غرفة افتراضية جديدة',
    labelAssociatedGroup: 'المجموعة المرتبطة *',
    selectGroupPlaceholder: 'اختر مجموعة الكورس...',
    labelRoomTitle: 'عنوان الغرفة *',
    placeholderRoomTitle: 'مثال: غرفة مجموعة الإنجليزية A1 - المجموعة الأولى',
    labelLanguage: 'اللغة',
    labelLevel: 'المستوى',
    labelMeetingLink: 'رابط البث المباشر (Google Meet / Zoom)',
    labelDescription: 'وصف الغرفة',
    placeholderDescription: 'وصف مختصر عن مضمون الغرفة والمواد المشتركة...',
    btnSubmitCreate: 'إنشاء الغرفة',
    btnCancel: 'إلغاء',
    modalEditTitle: 'تعديل بيانات الغرفة',
    btnSubmitSave: 'حفظ التغييرات',
    modalUploadTitle: 'رفع مذكرة / كتاب تعليمي',
    labelFileTitle: 'عنوان الملف / الكتاب *',
    placeholderFileTitle: 'مثال: كتاب القواعد - المستوى A1',
    labelFileUrl: 'رابط الملف (URL) *',
    labelFileType: 'نوع الملف',
    optPdf: 'PDF — كتاب أو مذكرة',
    optDocx: 'Word DOCX',
    optPptx: 'PowerPoint PPTX',
    optMp3: 'صوتي MP3',
    optVideo: 'فيديو تعليمي',
    optLink: 'رابط خارجي',
    optZip: 'أرشيف ZIP',
    uploadNotice: 'ارفع الملف على Google Drive أو Dropbox أو أي خدمة مشاركة، ثم الصق رابط التنزيل المباشر هنا.',
    btnSaveMaterial: 'حفظ في الغرفة',
    toastRoomCreated: 'تم إنشاء الغرفة الافتراضية بنجاح',
    toastRoomUpdated: 'تم تحديث الغرفة بنجاح',
    toastRoomDeleted: 'تم حذف الغرفة',
    toastMaterialUploaded: 'تم رفع المذكرة بنجاح',
    toastMaterialDeleted: 'تم حذف الملف',
    confirmDeleteRoom: (title) => `هل أنت متأكد من حذف الغرفة "${title}"؟`,
    confirmDeleteMaterial: 'هل تريد حذف هذا الملف من الغرفة؟',
  },
  en: {
    pageTitle: 'Virtual Classrooms & Course Materials Hub',
    subStudent: 'Available virtual rooms based on your enrolled course groups',
    subTeacher: 'Your designated rooms — manage live links and study materials for groups you teach',
    subAdmin: 'All virtual rooms — live learning sessions and learning content repositories',
    btnCreateRoom: 'Create New Room',
    loadingRooms: 'Loading virtual rooms...',
    noRoomsStudentTitle: 'No Available Rooms',
    noRoomsStudentDesc: 'You are not enrolled in any course group yet. Please contact reception to enroll.',
    noRoomsTitle: 'No Virtual Rooms Found',
    noRoomsManageDesc: 'Create the first virtual room for a course group',
    noRoomsStaffDesc: 'No virtual rooms associated with your groups currently',
    availableRoomsTitle: (count) => `Available Rooms (${count})`,
    defaultRoomDesc: 'Interactive virtual classroom — live session link and study material sharing',
    teacherPrefix: 'Instructor:',
    btnJoinLive: 'Join Live Stream',
    noLiveLink: 'No live link provided',
    btnEdit: 'Edit',
    btnDelete: 'Delete',
    materialsHeader: (count) => `Study Notes & Course Books (${count})`,
    btnUploadMaterial: 'Upload Note / Book',
    emptyMaterialsManage: 'Upload the first study note or book for this room',
    emptyMaterialsView: 'No files uploaded to this room yet',
    instituteFallback: 'Institute',
    btnDownload: 'Download',
    modalCreateTitle: 'Create New Virtual Room',
    labelAssociatedGroup: 'Associated Group *',
    selectGroupPlaceholder: 'Select course group...',
    labelRoomTitle: 'Room Title *',
    placeholderRoomTitle: 'e.g. English A1 Group 1 Live Room',
    labelLanguage: 'Language',
    labelLevel: 'Level',
    labelMeetingLink: 'Live Meeting Link (Google Meet / Zoom)',
    labelDescription: 'Room Description',
    placeholderDescription: 'Brief description about room content and materials...',
    btnSubmitCreate: 'Create Room',
    btnCancel: 'Cancel',
    modalEditTitle: 'Edit Room Details',
    btnSubmitSave: 'Save Changes',
    modalUploadTitle: 'Upload Study Material / Book',
    labelFileTitle: 'File / Book Title *',
    placeholderFileTitle: 'e.g. Grammar Book - Level A1',
    labelFileUrl: 'File Direct URL *',
    labelFileType: 'File Type',
    optPdf: 'PDF — Book or study note',
    optDocx: 'Word DOCX',
    optPptx: 'PowerPoint PPTX',
    optMp3: 'Audio MP3',
    optVideo: 'Educational Video',
    optLink: 'External Link',
    optZip: 'ZIP Archive',
    uploadNotice: 'Upload the file to Google Drive, Dropbox, or any cloud service, then paste the direct download URL here.',
    btnSaveMaterial: 'Save to Room',
    toastRoomCreated: 'Virtual room created successfully',
    toastRoomUpdated: 'Room updated successfully',
    toastRoomDeleted: 'Room deleted',
    toastMaterialUploaded: 'Material uploaded successfully',
    toastMaterialDeleted: 'File deleted',
    confirmDeleteRoom: (title) => `Are you sure you want to delete room "${title}"?`,
    confirmDeleteMaterial: 'Do you want to delete this file from the room?',
  },
  fr: {
    pageTitle: 'Salles Virtuelles & Espace Pédagogique',
    subStudent: 'Salles virtuelles disponibles selon vos groupes inscrits',
    subTeacher: 'Vos salles dédiées — gérez les liens directs et les supports pour vos groupes',
    subAdmin: 'Toutes les salles virtuelles — sessions en direct et dépôts de contenus pédagogiques',
    btnCreateRoom: 'Créer une salle',
    loadingRooms: 'Chargement des salles virtuelles...',
    noRoomsStudentTitle: 'Aucune salle disponible',
    noRoomsStudentDesc: 'Vous n\'êtes inscrit dans aucun groupe pour le moment. Veuillez contacter la réception.',
    noRoomsTitle: 'Aucune salle virtuelle trouvée',
    noRoomsManageDesc: 'Créez la première salle virtuelle pour un groupe de cours',
    noRoomsStaffDesc: 'Aucune salle virtuelle associée à vos groupes actuellement',
    availableRoomsTitle: (count) => `Salles disponibles (${count})`,
    defaultRoomDesc: 'Classe virtuelle interactive — lien direct et partage de supports de cours',
    teacherPrefix: 'Enseignant :',
    btnJoinLive: 'Rejoindre le direct',
    noLiveLink: 'Aucun lien direct',
    btnEdit: 'Modifier',
    btnDelete: 'Supprimer',
    materialsHeader: (count) => `Supports & Livres Pédagogiques (${count})`,
    btnUploadMaterial: 'Ajouter un support / livre',
    emptyMaterialsManage: 'Ajoutez le premier support ou livre pour cette salle',
    emptyMaterialsView: 'Aucun fichier partagé dans cette salle pour le moment',
    instituteFallback: 'Institut',
    btnDownload: 'Télécharger',
    modalCreateTitle: 'Créer une nouvelle salle virtuelle',
    labelAssociatedGroup: 'Groupe associé *',
    selectGroupPlaceholder: 'Sélectionner un groupe...',
    labelRoomTitle: 'Titre de la salle *',
    placeholderRoomTitle: 'Ex : Salle Live Anglais A1 - Groupe 1',
    labelLanguage: 'Langue',
    labelLevel: 'Niveau',
    labelMeetingLink: 'Lien de visioconférence (Google Meet / Zoom)',
    labelDescription: 'Description de la salle',
    placeholderDescription: 'Brève description du contenu de la salle et des ressources...',
    btnSubmitCreate: 'Créer la salle',
    btnCancel: 'Annuler',
    modalEditTitle: 'Modifier les détails de la salle',
    btnSubmitSave: 'Enregistrer les modifications',
    modalUploadTitle: 'Ajouter un support / livre pédagogique',
    labelFileTitle: 'Titre du fichier / livre *',
    placeholderFileTitle: 'Ex : Livre de grammaire - Niveau A1',
    labelFileUrl: 'Lien direct du fichier (URL) *',
    labelFileType: 'Type de fichier',
    optPdf: 'PDF — Livre ou support',
    optDocx: 'Word DOCX',
    optPptx: 'PowerPoint PPTX',
    optMp3: 'Audio MP3',
    optVideo: 'Vidéo éducative',
    optLink: 'Lien externe',
    optZip: 'Archive ZIP',
    uploadNotice: 'Téléchargez le fichier sur Google Drive, Dropbox ou un service cloud, puis collez le lien direct ici.',
    btnSaveMaterial: 'Enregistrer dans la salle',
    toastRoomCreated: 'Salle virtuelle créée avec succès',
    toastRoomUpdated: 'Salle mise à jour avec succès',
    toastRoomDeleted: 'Salle supprimée',
    toastMaterialUploaded: 'Support ajouté avec succès',
    toastMaterialDeleted: 'Fichier supprimé',
    confirmDeleteRoom: (title) => `Êtes-vous sûr de vouloir supprimer la salle « ${title} » ?`,
    confirmDeleteMaterial: 'Voulez-vous supprimer ce fichier de la salle ?',
  }
};

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────
function getRoomTitle(room, lang) {
  if (!room) return '';
  if (lang === 'en') {
    if (room.room_title_en) return room.room_title_en;
    const title = room.room_title || '';
    if (title.includes('الإنجليزية') || title.toLowerCase().includes('english')) {
      const level = room.level ? ` Level ${room.level}` : '';
      return `English Group${level}`;
    }
    if (title.includes('الفرنسية') || title.toLowerCase().includes('french')) {
      const level = room.level ? ` Level ${room.level}` : '';
      return `French Group${level}`;
    }
    if (title.includes('الألمانية') || title.toLowerCase().includes('german')) {
      const level = room.level ? ` Level ${room.level}` : '';
      return `German Group${level}`;
    }
    if (title.includes('الإسبانية') || title.toLowerCase().includes('spanish')) {
      const level = room.level ? ` Level ${room.level}` : '';
      return `Spanish Group${level}`;
    }
    if (title.includes('غرفة')) {
      return title.replace('غرفة', 'Room');
    }
    return title;
  }
  if (lang === 'fr') {
    if (room.room_title_fr) return room.room_title_fr;
    const title = room.room_title || '';
    if (title.includes('الإنجليزية') || title.toLowerCase().includes('english')) {
      const level = room.level ? ` Niveau ${room.level}` : '';
      return `Groupe d'anglais${level}`;
    }
    if (title.includes('الفرنسية') || title.toLowerCase().includes('french')) {
      const level = room.level ? ` Niveau ${room.level}` : '';
      return `Groupe de français${level}`;
    }
    if (title.includes('الألمانية') || title.toLowerCase().includes('german')) {
      const level = room.level ? ` Niveau ${room.level}` : '';
      return `Groupe d'allemand${level}`;
    }
    if (title.includes('الإسبانية') || title.toLowerCase().includes('spanish')) {
      const level = room.level ? ` Niveau ${room.level}` : '';
      return `Groupe d'espagnol${level}`;
    }
    if (title.includes('غرفة')) {
      return title.replace('غرفة', 'Salle');
    }
    return title;
  }
  return room.room_title || room.room_title_en || room.room_title_fr || '';
}

function getRoomDescription(room, lang, defaultDesc = '') {
  if (!room) return defaultDesc || '';
  if (lang === 'en') {
    if (room.description_en) return room.description_en;
    const desc = room.description || '';
    if (desc.includes('الغرفة الافتراضية الخاصة بطلاب') || desc.includes('المستوى المبتدئ لمشاركة المواد') || desc.includes('ورابط المحاضرات المباشرة')) {
      return 'Virtual classroom for beginner students to share materials and join live lecture sessions.';
    }
    if (/[\u0600-\u06FF]/.test(desc)) {
      return defaultDesc || desc;
    }
    return desc || defaultDesc;
  }
  if (lang === 'fr') {
    if (room.description_fr) return room.description_fr;
    const desc = room.description || '';
    if (desc.includes('الغرفة الافتراضية الخاصة بطلاب') || desc.includes('المستوى المبتدئ لمشاركة المواد') || desc.includes('ورابط المحاضرات المباشرة')) {
      return 'Classe virtuelle pour les étudiants débutants pour partager les ressources et rejoindre les cours en direct.';
    }
    if (/[\u0600-\u06FF]/.test(desc)) {
      return defaultDesc || desc;
    }
    return desc || defaultDesc;
  }
  return room.description || defaultDesc;
}

function getGroupName(name, lang) {
  if (!name) return '';
  if (lang === 'ar') return name;
  if (name.startsWith('مجموعة ')) {
    const rest = name.replace('مجموعة ', '');
    return lang === 'fr' ? `Groupe ${rest}` : `Group ${rest}`;
  }
  return name;
}

const inputStyle = {
  width: '100%', padding: '0.6rem 0.85rem', borderRadius: 8,
  border: '1px solid var(--border)', background: 'var(--cream)',
  fontSize: '0.875rem', color: 'var(--ink)', boxSizing: 'border-box',
  fontFamily: 'inherit'
};
const labelStyle = { fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 700, display: 'block', marginBottom: 4 };
const btnPrimary = {
  display: 'inline-flex', alignItems: 'center', gap: 7, padding: '0.65rem 1.4rem',
  background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 10,
  fontWeight: 700, fontSize: '0.875rem', cursor: 'pointer', fontFamily: 'inherit'
};
const btnSecondary = {
  display: 'inline-flex', alignItems: 'center', gap: 7, padding: '0.55rem 1.1rem',
  background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8,
  color: 'var(--navy)', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit'
};

// ─────────────────────────────────────────────────────────────
// Modal wrapper
// ─────────────────────────────────────────────────────────────
function Modal({ title, onClose, children, maxWidth = 520, isRtl = false }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1200,
      background: 'rgba(0,19,38,0.5)', backdropFilter: 'blur(5px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem',
      direction: isRtl ? 'rtl' : 'ltr'
    }}>
      <div style={{
        background: 'var(--white)', borderRadius: 18, width: '100%',
        maxWidth, boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)',
        maxHeight: '90vh', overflowY: 'auto', fontFamily: 'inherit'
      }}>
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)'
        }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {title}
          </h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)' }}>
            <X size={20} />
          </button>
        </div>
        <div style={{ padding: '1.5rem' }}>{children}</div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────
export default function VirtualRooms() {
  const { profile } = useAuth();
  const { language, isRtl } = useLanguage();
  const tr = VIRTUAL_ROOMS_I18N[language] || VIRTUAL_ROOMS_I18N.en;

  const role = profile?.role; // 'admin' | 'teacher' | 'receptionist' | 'student'
  const isAdmin = role === 'admin';
  const isTeacher = role === 'teacher';
  const isStudent = role === 'student';
  const canManage = isAdmin || isTeacher;

  // State
  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [resources, setResources] = useState([]);
  const [enrolledGroupIds, setEnrolledGroupIds] = useState([]); // for students
  const [teacherGroupIds, setTeacherGroupIds] = useState([]);   // for teachers
  const [allGroups, setAllGroups] = useState([]);               // for admin room creation
  const [allCourses, setAllCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Modals
  const [showAddRoom, setShowAddRoom] = useState(false);
  const [showAddResource, setShowAddResource] = useState(false);
  const [showEditRoom, setShowEditRoom] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);

  // Forms
  const [roomForm, setRoomForm] = useState({
    room_title: '', language: 'english', level: 'A1',
    meeting_link: '', description: '', group_id: '', course_id: ''
  });
  const [resourceForm, setResourceForm] = useState({
    title: '', file_url: '', file_type: 'PDF'
  });

  const dateLocale = language === 'ar' ? 'ar-DZ' : language === 'fr' ? 'fr-FR' : 'en-US';

  // Toast helper
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Fetch student's enrolled groups ──
  const loadStudentEnrollments = useCallback(async () => {
    if (!isStudent || !profile) return;
    const { data } = await portalClient.database
      .from('course_enrollments')
      .select('group_id')
      .eq('status', 'active');
    if (data) {
      const ids = data.map(e => e.group_id).filter(Boolean);
      setEnrolledGroupIds([...new Set(ids)]);
    }
  }, [isStudent, profile]);

  // ── Fetch teacher's assigned groups ──
  const loadTeacherGroups = useCallback(async () => {
    if (!isTeacher || !profile) return;

    let targetTeacherId = profile.linked_teacher_id;
    if (!targetTeacherId && profile.email) {
      const { data: tData } = await portalClient.database
        .from('academy_teachers')
        .select('id')
        .eq('email', profile.email)
        .maybeSingle();
      targetTeacherId = tData?.id;
    }

    if (!targetTeacherId) {
      setTeacherGroupIds([]);
      return;
    }

    const { data: groups } = await portalClient.database
      .from('course_groups')
      .select('id')
      .eq('teacher_id', targetTeacherId);

    if (groups && groups.length > 0) {
      setTeacherGroupIds(groups.map(g => g.id));
    } else {
      setTeacherGroupIds([]);
    }
  }, [isTeacher, profile]);

  // ── Fetch all groups & courses (for admin creation form) ──
  const loadFormData = useCallback(async () => {
    const [{ data: groups }, { data: courses }] = await Promise.all([
      portalClient.database.from('course_groups').select('id, group_name, course_id, courses(title_ar, title_en)').order('group_name'),
      portalClient.database.from('courses').select('id, title_ar, title_en').order('title_ar')
    ]);
    setAllGroups(groups || []);
    setAllCourses(courses || []);
  }, []);

  // ── Load rooms with enrollment-based filtering ──
  const loadRooms = useCallback(async () => {
    setLoading(true);
    try {
      let query = portalClient.database
        .from('virtual_rooms')
        .select('*, academy_teachers(full_name), course_groups(group_name), courses(title_ar, title_en)')
        .order('created_at', { ascending: false });

      if (isTeacher) {
        // Teacher MUST strictly see only rooms for their assigned groups
        if (teacherGroupIds.length > 0) {
          query = query.in('group_id', teacherGroupIds);
        } else {
          // If teacher has no assigned groups, show 0 rooms
          setRooms([]);
          setLoading(false);
          return;
        }
      } else if (isStudent) {
        if (enrolledGroupIds.length > 0) {
          query = query.in('group_id', enrolledGroupIds);
        } else {
          setRooms([]);
          setLoading(false);
          return;
        }
      }

      const { data, error } = await query;
      if (!error) {
        setRooms(data || []);
        if (data?.length > 0 && !selectedRoom) {
          setSelectedRoom(data[0]);
        } else if (data?.length === 0) {
          setSelectedRoom(null);
        }
      }
    } catch (e) {
      console.warn('Virtual rooms load error:', e);
    } finally {
      setLoading(false);
    }
  }, [isTeacher, isStudent, teacherGroupIds, enrolledGroupIds, selectedRoom]);

  // ── Load resources for selected room ──
  const loadResources = useCallback(async (roomId) => {
    if (!roomId) return;
    const { data } = await portalClient.database
      .from('room_resources')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: false });
    setResources(data || []);
  }, []);

  // ── Init ──
  useEffect(() => {
    if (!profile) return;
    Promise.all([
      loadStudentEnrollments(),
      loadTeacherGroups(),
      loadFormData()
    ]);
  }, [profile, loadStudentEnrollments, loadTeacherGroups, loadFormData]);

  useEffect(() => {
    loadRooms();
  }, [enrolledGroupIds, teacherGroupIds]);

  useEffect(() => {
    if (selectedRoom) loadResources(selectedRoom.id);
  }, [selectedRoom]);

  // ── Create Room ──
  async function handleCreateRoom(e) {
    e.preventDefault();
    try {
      const payload = {
        room_title: roomForm.room_title,
        room_title_en: language === 'en' ? roomForm.room_title : (roomForm.room_title_en || roomForm.room_title),
        room_title_fr: language === 'fr' ? roomForm.room_title : (roomForm.room_title_fr || roomForm.room_title),
        language: roomForm.language,
        level: roomForm.level,
        meeting_link: roomForm.meeting_link,
        description: roomForm.description,
        description_en: language === 'en' ? roomForm.description : (roomForm.description_en || roomForm.description),
        description_fr: language === 'fr' ? roomForm.description : (roomForm.description_fr || roomForm.description),
        status: 'active',
        group_id: roomForm.group_id || null,
        course_id: roomForm.course_id || null
      };

      const { data, error } = await portalClient.database
        .from('virtual_rooms')
        .insert([payload]).select().single();

      if (error) throw error;
      setShowAddRoom(false);
      setRoomForm({ room_title: '', language: 'english', level: 'A1', meeting_link: '', description: '', group_id: '', course_id: '' });
      showToast(tr.toastRoomCreated);
      await loadRooms();
      if (data) setSelectedRoom(data);
    } catch (err) {
      showToast(err.message || tr.toastRoomCreated, 'error');
    }
  }

  // ── Edit Room ──
  async function handleEditRoom(e) {
    e.preventDefault();
    try {
      const updates = {
        room_title: editingRoom.room_title,
        meeting_link: editingRoom.meeting_link,
        description: editingRoom.description,
        level: editingRoom.level
      };

      if (language === 'en') {
        updates.room_title_en = editingRoom.room_title;
        updates.description_en = editingRoom.description;
      } else if (language === 'fr') {
        updates.room_title_fr = editingRoom.room_title;
        updates.description_fr = editingRoom.description;
      } else {
        updates.room_title = editingRoom.room_title;
        updates.description = editingRoom.description;
      }

      const { error } = await portalClient.database
        .from('virtual_rooms')
        .update(updates)
        .eq('id', editingRoom.id);

      if (error) throw error;
      showToast(tr.toastRoomUpdated);
      setShowEditRoom(false);
      setEditingRoom(null);
      await loadRooms();
      setSelectedRoom(prev => prev?.id === editingRoom.id ? { ...prev, ...updates } : prev);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // ── Delete Room ──
  async function handleDeleteRoom(room) {
    const roomTitle = getRoomTitle(room, language);
    if (!window.confirm(tr.confirmDeleteRoom(roomTitle))) return;
    const { error } = await portalClient.database
      .from('virtual_rooms').delete().eq('id', room.id);
    if (error) { showToast(error.message, 'error'); return; }
    showToast(tr.toastRoomDeleted);
    const updated = rooms.filter(r => r.id !== room.id);
    setRooms(updated);
    setSelectedRoom(updated[0] || null);
    if (updated[0]) loadResources(updated[0].id);
    else setResources([]);
  }

  // ── Add Resource ──
  async function handleAddResource(e) {
    e.preventDefault();
    if (!selectedRoom) return;
    try {
      const { error } = await portalClient.database
        .from('room_resources')
        .insert([{
          room_id: selectedRoom.id,
          title: resourceForm.title,
          file_url: resourceForm.file_url,
          file_type: resourceForm.file_type,
          uploaded_by: profile?.full_name || tr.teacherPrefix
        }]);

      if (error) throw error;
      setShowAddResource(false);
      setResourceForm({ title: '', file_url: '', file_type: 'PDF' });
      showToast(tr.toastMaterialUploaded);
      loadResources(selectedRoom.id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // ── Delete Resource ──
  async function handleDeleteResource(id) {
    if (!window.confirm(tr.confirmDeleteMaterial)) return;
    const { error } = await portalClient.database.from('room_resources').delete().eq('id', id);
    if (error) { showToast(error.message, 'error'); return; }
    showToast(tr.toastMaterialDeleted);
    loadResources(selectedRoom.id);
  }

  // ── Auto-fill group info in room form ──
  function handleGroupSelect(groupId) {
    const grp = allGroups.find(g => g.id === groupId);
    const prefix = language === 'ar' ? 'غرفة' : language === 'fr' ? 'Salle' : 'Room';
    setRoomForm(prev => ({
      ...prev,
      group_id: groupId,
      course_id: grp?.course_id || '',
      room_title: grp ? `${prefix} ${grp.group_name}` : prev.room_title
    }));
  }

  // ─────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', flexDirection: 'column', gap: 16, color: 'var(--ink-muted)' }}>
        <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: 'var(--gold)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <span>{tr.loadingRooms}</span>
      </div>
    );
  }

  return (
    <div style={{
      padding: '2rem',
      direction: isRtl ? 'rtl' : 'ltr',
      fontFamily: isRtl ? "'Cairo','Segoe UI',sans-serif" : "'Inter',-apple-system,BlinkMacSystemFont,sans-serif",
      color: 'var(--ink)'
    }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: 80, left: '50%', transform: 'translateX(-50%)',
          zIndex: 9999, background: toast.type === 'error' ? '#ef4444' : '#22c55e',
          color: '#fff', padding: '0.75rem 1.5rem', borderRadius: 10,
          fontWeight: 700, boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
          display: 'flex', alignItems: 'center', gap: 8
        }}>
          {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {tr.pageTitle}
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.88rem' }}>
            {isStudent ? tr.subStudent : isTeacher ? tr.subTeacher : tr.subAdmin}
          </p>
        </div>

        {isAdmin && (
          <button onClick={() => setShowAddRoom(true)} style={btnPrimary}>
            <Plus size={16} /> {tr.btnCreateRoom}
          </button>
        )}
      </div>

      {/* Access denied for students with no enrollments */}
      {isStudent && enrolledGroupIds.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '4rem 2rem', background: 'var(--white)',
          borderRadius: 16, border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)'
        }}>
          <Lock size={48} style={{ color: 'var(--ink-light)', marginBottom: 16 }} />
          <h2 style={{ color: 'var(--navy)', margin: '0 0 8px' }}>{tr.noRoomsStudentTitle}</h2>
          <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
            {tr.noRoomsStudentDesc}
          </p>
        </div>
      ) : rooms.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '4rem 2rem', background: 'var(--white)',
          borderRadius: 16, border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)'
        }}>
          <BookOpen size={48} style={{ color: 'var(--ink-light)', marginBottom: 16 }} />
          <h2 style={{ color: 'var(--navy)', margin: '0 0 8px' }}>{tr.noRoomsTitle}</h2>
          <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
            {canManage ? tr.noRoomsManageDesc : tr.noRoomsStaffDesc}
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: isRtl ? '1fr 280px' : '280px 1fr', gap: '1.5rem', alignItems: 'start' }}>

          {/* ── Rooms Sidebar (Placed logically based on LTR/RTL or order) ── */}
          <div style={{ order: isRtl ? 2 : 1, background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
            <h3 style={{ margin: '0 0 1rem', fontSize: '0.95rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Layers size={16} style={{ color: 'var(--gold)' }} />
              {tr.availableRoomsTitle(rooms.length)}
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {rooms.map(r => {
                const langColor = LANG_COLORS[r.language] || 'var(--gold)';
                const isSel = selectedRoom?.id === r.id;
                return (
                  <div
                    key={r.id}
                    onClick={() => setSelectedRoom(r)}
                    style={{
                      background: isSel ? 'var(--navy)' : 'var(--cream)',
                      color: isSel ? '#fff' : 'var(--ink)',
                      border: `1.5px solid ${isSel ? 'var(--navy)' : 'var(--border)'}`,
                      borderRadius: 10, padding: '0.85rem 1rem', cursor: 'pointer',
                      transition: 'all 0.15s', position: 'relative'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <h4 style={{ margin: 0, fontSize: '0.85rem', fontWeight: 700, color: isSel ? '#ffffff' : 'var(--navy)' }}>
                        {getRoomTitle(r, language)}
                      </h4>
                      <span style={{
                        fontSize: '0.7rem', fontWeight: 800,
                        background: isSel ? 'var(--gold)' : `${langColor}20`,
                        color: isSel ? '#fff' : langColor,
                        padding: '2px 7px', borderRadius: 5
                      }}>{r.level}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.75rem', opacity: isSel ? 0.9 : 0.7, color: isSel ? '#ffffff' : 'inherit' }}>
                      {LANG_MAP[r.language]?.[language] || r.language}
                    </p>
                    {r.course_groups?.group_name && (
                      <p style={{ margin: '4px 0 0', fontSize: '0.72rem', opacity: isSel ? 0.8 : 0.55, color: isSel ? '#ffffff' : 'inherit', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Users size={10} /> {getGroupName(r.course_groups.group_name, language)}
                      </p>
                    )}
                    {isSel && (
                      isRtl ? (
                        <ChevronLeft size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
                      ) : (
                        <ChevronRight size={14} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)' }} />
                      )
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Room Detail ── */}
          {selectedRoom && (
            <div style={{ order: isRtl ? 1 : 2, display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

              {/* Room Banner */}
              <div style={{
                background: 'linear-gradient(135deg, var(--navy) 0%, #1a3a5e 100%)',
                color: '#fff', borderRadius: 16, padding: '1.75rem 2rem',
                boxShadow: 'var(--shadow-sm)', position: 'relative', overflow: 'hidden'
              }}>
                {/* Decorative circle */}
                <div style={{
                  position: 'absolute', top: -30, [isRtl ? 'left' : 'right']: -30, width: 160, height: 160,
                  borderRadius: '50%', background: 'rgba(255,255,255,0.04)'
                }} />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', position: 'relative' }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <span style={{
                        background: 'var(--gold)', color: '#fff',
                        padding: '3px 12px', borderRadius: 100, fontSize: '0.78rem', fontWeight: 700
                      }}>
                        {selectedRoom.level} — {LANG_MAP[selectedRoom.language]?.[language] || selectedRoom.language}
                      </span>
                      {selectedRoom.course_groups?.group_name && (
                        <span style={{
                          background: 'rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.9)',
                          padding: '3px 10px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 600,
                          display: 'flex', alignItems: 'center', gap: 4
                        }}>
                          <Users size={11} /> {getGroupName(selectedRoom.course_groups.group_name, language)}
                        </span>
                      )}
                    </div>
                    <h2 style={{ margin: '0 0 8px', fontSize: '1.3rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: '#ffffff' }}>
                      {getRoomTitle(selectedRoom, language)}
                    </h2>
                    <p style={{ margin: 0, fontSize: '0.875rem', color: 'rgba(255,255,255,0.85)', maxWidth: 500, lineHeight: 1.6 }}>
                      {getRoomDescription(selectedRoom, language, tr.defaultRoomDesc)}
                    </p>
                    {selectedRoom.academy_teachers?.full_name && (
                      <p style={{ margin: '8px 0 0', fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <GraduationCap size={13} /> {tr.teacherPrefix} {selectedRoom.academy_teachers.full_name}
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: isRtl ? 'flex-start' : 'flex-end' }}>
                    {selectedRoom.meeting_link ? (
                      <a
                        href={selectedRoom.meeting_link}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 8,
                          background: '#22c55e', color: '#fff', textDecoration: 'none',
                          padding: '0.75rem 1.4rem', borderRadius: 10, fontWeight: 800,
                          fontSize: '0.875rem', boxShadow: '0 4px 12px rgba(34,197,94,0.35)'
                        }}
                      >
                        <Video size={17} /> {tr.btnJoinLive} <ExternalLink size={13} />
                      </a>
                    ) : (
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)',
                        padding: '0.6rem 1.2rem', borderRadius: 10, fontSize: '0.82rem'
                      }}>
                        <Link2 size={14} /> {tr.noLiveLink}
                      </span>
                    )}

                    {/* Teacher/Admin controls */}
                    {canManage && (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          onClick={() => {
                            setEditingRoom({
                              ...selectedRoom,
                              room_title: getRoomTitle(selectedRoom, language),
                              description: getRoomDescription(selectedRoom, language, '')
                            });
                            setShowEditRoom(true);
                          }}
                          style={{ ...btnSecondary, background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', fontSize: '0.78rem' }}
                        >
                          <Pencil size={13} /> {tr.btnEdit}
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() => handleDeleteRoom(selectedRoom)}
                            style={{ ...btnSecondary, background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', fontSize: '0.78rem' }}
                          >
                            <Trash2 size={13} /> {tr.btnDelete}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Resources / Files */}
              <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: 8 }}>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Folder size={18} style={{ color: 'var(--gold)' }} />
                    {tr.materialsHeader(resources.length)}
                  </h3>
                  {canManage && (
                    <button onClick={() => setShowAddResource(true)} style={btnSecondary}>
                      <UploadCloud size={15} /> {tr.btnUploadMaterial}
                    </button>
                  )}
                </div>

                {resources.length === 0 ? (
                  <div style={{
                    textAlign: 'center', padding: '3rem 1rem', color: 'var(--ink-light)',
                    background: 'var(--cream)', borderRadius: 10, border: '1px dashed var(--border)'
                  }}>
                    <FileText size={36} style={{ marginBottom: 8, opacity: 0.3 }} />
                    <p style={{ margin: 0 }}>
                      {canManage ? tr.emptyMaterialsManage : tr.emptyMaterialsView}
                    </p>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '0.85rem' }}>
                    {resources.map(res => {
                      const typeColor = FILE_TYPE_COLORS[res.file_type] || '#64748b';
                      return (
                        <div key={res.id} style={{
                          background: 'var(--cream)', border: '1px solid var(--border)',
                          borderRadius: 12, padding: '1rem 1.1rem',
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                          gap: 12, transition: 'box-shadow 0.15s'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
                            <div style={{
                              width: 42, height: 42, borderRadius: 9, flexShrink: 0,
                              background: `${typeColor}18`, display: 'flex', alignItems: 'center',
                              justifyContent: 'center', color: typeColor, fontWeight: 800, fontSize: '0.7rem'
                            }}>
                              {res.file_type || 'FILE'}
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <h4 style={{ margin: '0 0 2px', color: 'var(--navy)', fontSize: '0.875rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {res.title}
                              </h4>
                              <span style={{ fontSize: '0.72rem', color: 'var(--ink-light)' }}>
                                {res.uploaded_by || tr.instituteFallback} • {new Date(res.created_at).toLocaleDateString(dateLocale)}
                              </span>
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                            <a
                              href={res.file_url}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                display: 'flex', alignItems: 'center', gap: 5,
                                padding: '0.4rem 0.85rem', background: 'var(--gold)',
                                color: '#fff', borderRadius: 7, textDecoration: 'none',
                                fontWeight: 700, fontSize: '0.78rem'
                              }}
                            >
                              <Download size={13} /> {tr.btnDownload}
                            </a>
                            {canManage && (
                              <button
                                onClick={() => handleDeleteResource(res.id)}
                                style={{
                                  display: 'flex', alignItems: 'center',
                                  padding: '0.4rem 0.6rem', background: '#fee2e2',
                                  color: '#ef4444', border: 'none', borderRadius: 7, cursor: 'pointer'
                                }}
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── MODAL: Create Room (Admin only) ─── */}
      {showAddRoom && (
        <Modal title={tr.modalCreateTitle} onClose={() => setShowAddRoom(false)} isRtl={isRtl}>
          <form onSubmit={handleCreateRoom} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div>
              <label style={labelStyle}>{tr.labelAssociatedGroup}</label>
              <select
                required
                value={roomForm.group_id}
                onChange={e => handleGroupSelect(e.target.value)}
                style={inputStyle}
              >
                <option value="">{tr.selectGroupPlaceholder}</option>
                {allGroups.map(g => {
                  const courseTitle = language === 'ar' ? (g.courses?.title_ar || g.courses?.title_en) : (g.courses?.title_en || g.courses?.title_ar);
                  return (
                    <option key={g.id} value={g.id}>
                      {g.group_name} {courseTitle ? `— ${courseTitle}` : ''}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label style={labelStyle}>{tr.labelRoomTitle}</label>
              <input
                type="text" required value={roomForm.room_title}
                onChange={e => setRoomForm({ ...roomForm, room_title: e.target.value })}
                style={inputStyle} placeholder={tr.placeholderRoomTitle}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label style={labelStyle}>{tr.labelLanguage}</label>
                <select value={roomForm.language} onChange={e => setRoomForm({ ...roomForm, language: e.target.value })} style={inputStyle}>
                  <option value="english">{LANG_MAP.english[language] || 'English'}</option>
                  <option value="french">{LANG_MAP.french[language] || 'Français'}</option>
                  <option value="german">{LANG_MAP.german[language] || 'German'}</option>
                  <option value="spanish">{LANG_MAP.spanish[language] || 'Espagnol'}</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>{tr.labelLevel}</label>
                <select value={roomForm.level} onChange={e => setRoomForm({ ...roomForm, level: e.target.value })} style={inputStyle}>
                  {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label style={labelStyle}>{tr.labelMeetingLink}</label>
              <input
                type="url" value={roomForm.meeting_link}
                onChange={e => setRoomForm({ ...roomForm, meeting_link: e.target.value })}
                style={{ ...inputStyle, direction: 'ltr' }}
                placeholder="https://meet.google.com/..."
              />
            </div>

            <div>
              <label style={labelStyle}>{tr.labelDescription}</label>
              <textarea
                value={roomForm.description}
                onChange={e => setRoomForm({ ...roomForm, description: e.target.value })}
                rows={3}
                style={{ ...inputStyle, resize: 'vertical' }}
                placeholder={tr.placeholderDescription}
              />
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
              <button type="submit" style={{ ...btnPrimary, flex: 1 }}>
                <CheckCircle2 size={15} /> {tr.btnSubmitCreate}
              </button>
              <button type="button" onClick={() => setShowAddRoom(false)} style={{ ...btnSecondary, padding: '0.65rem 1.2rem' }}>
                {tr.btnCancel}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ─── MODAL: Edit Room (Teacher / Admin) ─── */}
      {showEditRoom && editingRoom && (
        <Modal title={tr.modalEditTitle} onClose={() => { setShowEditRoom(false); setEditingRoom(null); }} isRtl={isRtl}>
          <form onSubmit={handleEditRoom} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div>
              <label style={labelStyle}>{tr.labelRoomTitle}</label>
              <input
                type="text" required value={editingRoom.room_title}
                onChange={e => setEditingRoom({ ...editingRoom, room_title: e.target.value })}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>{tr.labelMeetingLink}</label>
              <input
                type="url" value={editingRoom.meeting_link || ''}
                onChange={e => setEditingRoom({ ...editingRoom, meeting_link: e.target.value })}
                style={{ ...inputStyle, direction: 'ltr' }}
              />
            </div>
            <div>
              <label style={labelStyle}>{tr.labelLevel}</label>
              <select value={editingRoom.level} onChange={e => setEditingRoom({ ...editingRoom, level: e.target.value })} style={inputStyle}>
                {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>{tr.labelDescription}</label>
              <textarea
                value={editingRoom.description || ''}
                onChange={e => setEditingRoom({ ...editingRoom, description: e.target.value })}
                rows={3} style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
              <button type="submit" style={{ ...btnPrimary, flex: 1 }}>
                <CheckCircle2 size={15} /> {tr.btnSubmitSave}
              </button>
              <button type="button" onClick={() => { setShowEditRoom(false); setEditingRoom(null); }} style={btnSecondary}>
                {tr.btnCancel}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ─── MODAL: Add Resource ─── */}
      {showAddResource && (
        <Modal title={tr.modalUploadTitle} onClose={() => setShowAddResource(false)} isRtl={isRtl}>
          <form onSubmit={handleAddResource} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div>
              <label style={labelStyle}>{tr.labelFileTitle}</label>
              <input
                type="text" required
                value={resourceForm.title}
                onChange={e => setResourceForm({ ...resourceForm, title: e.target.value })}
                style={inputStyle}
                placeholder={tr.placeholderFileTitle}
              />
            </div>
            <div>
              <label style={labelStyle}>{tr.labelFileUrl}</label>
              <input
                type="url" required
                value={resourceForm.file_url}
                onChange={e => setResourceForm({ ...resourceForm, file_url: e.target.value })}
                style={{ ...inputStyle, direction: 'ltr' }}
                placeholder="https://drive.google.com/..."
              />
            </div>
            <div>
              <label style={labelStyle}>{tr.labelFileType}</label>
              <select
                value={resourceForm.file_type}
                onChange={e => setResourceForm({ ...resourceForm, file_type: e.target.value })}
                style={inputStyle}
              >
                <option value="PDF">{tr.optPdf}</option>
                <option value="DOCX">{tr.optDocx}</option>
                <option value="PPTX">{tr.optPptx}</option>
                <option value="MP3">{tr.optMp3}</option>
                <option value="VIDEO">{tr.optVideo}</option>
                <option value="LINK">{tr.optLink}</option>
                <option value="ZIP">{tr.optZip}</option>
              </select>
            </div>

            <div style={{
              background: '#fffbeb', border: '1px solid #fde68a',
              borderRadius: 8, padding: '0.75rem 1rem', fontSize: '0.8rem',
              color: '#92400e', display: 'flex', gap: 8, alignItems: 'flex-start'
            }}>
              <AlertCircle size={15} style={{ marginTop: 1, flexShrink: 0 }} />
              <span>
                {tr.uploadNotice}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem' }}>
              <button type="submit" style={{ ...btnPrimary, flex: 1 }}>
                <UploadCloud size={15} /> {tr.btnSaveMaterial}
              </button>
              <button type="button" onClick={() => setShowAddResource(false)} style={btnSecondary}>
                {tr.btnCancel}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
