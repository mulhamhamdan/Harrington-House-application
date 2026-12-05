import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../../context/LanguageContext';
import {
  fetchStudentEnrolledGroupIds,
  fetchTeacherIdByEmailForRooms,
  fetchTeacherAssignedGroupIds,
  fetchAllGroupsForVirtualRooms,
  fetchVirtualRooms,
  fetchRoomPosts,
  fetchRoomComments,
  fetchRoomResources,
  fetchRoomRoster,
  createRoomPost,
  createRoomComment,
  togglePinPost,
  deleteRoomPost,
  createRoomResource,
  deleteRoomResource,
  createVirtualRoom,
  updateVirtualRoom,
  deleteVirtualRoom,
  subscribeRoomChannel,
  publishRoomEvent,
} from '../../repositories/virtualRoomRepository';
import {
  Video, FileText, Download, Plus, ExternalLink, BookOpen, X,
  UploadCloud, Folder, Lock, Users, Layers, Pencil, Trash2,
  GraduationCap, AlertCircle, CheckCircle2, Link2, MessageSquare,
  Send, Pin, Paperclip, Music, File, CornerDownLeft, Eye, Clock,
  Sparkles, Check, ChevronDown, ChevronUp, ShieldCheck, Star, Award
} from 'lucide-react';
import { uploadRoomMaterial, isPdfUrl, isAudioUrl, isImageUrl } from '../../utils/roomStorageEngine';
import { useTeacherReviews } from '../../hooks/useTeacherReviews';
import TeacherReviewModal from '../../components/reviews/TeacherReviewModal';
import StudentEvaluationReportModal from '../../components/evaluations/StudentEvaluationReportModal';
import { fetchEvaluationForStudentInGroup } from '../../repositories/evaluationRepository';

const LANG_MAP = {
  english: { ar: 'الإنجليزية', en: 'English', fr: 'Anglais' },
  french:  { ar: 'الفرنسية',  en: 'French',  fr: 'Français' },
  german:  { ar: 'الألمانية',  en: 'German',  fr: 'Allemand' },
  spanish: { ar: 'الإسبانية',  en: 'Spanish', fr: 'Espagnol' },
  italian: { ar: 'الإيطالية',  en: 'Italian', fr: 'Italien' }
};

const LANG_COLORS = { english: '#3b82f6', french: '#8b5cf6', german: '#f59e0b', spanish: '#ec4899', italian: '#10b981' };
const FILE_TYPE_COLORS = {
  PDF: '#ef4444', DOCX: '#3b82f6', MP3: '#8b5cf6', AUDIO: '#8b5cf6',
  ZIP: '#f59e0b', VIDEO: '#22c55e', LINK: '#06b6d4', PPTX: '#f97316', FILE: '#64748b'
};

const VIRTUAL_ROOMS_I18N = {
  ar: {
    pageTitle: 'الغرف الافتراضية للتعلم والمواد الدراسية',
    subStudent: 'فصلك الافتراضي التفاعلي — تواصل مع أستاذك وحمّل الكتب والمذكرات الدراسية',
    subTeacher: 'غرفك التدريسية — نشر الإعلانات، تبادل المواد، والإجابة على استفسارات الطلاب',
    subAdmin: 'إدارة الغرف الافتراضية ومتابعة ساحات التفاعل الأكاديمي',
    btnCreateRoom: 'إنشاء غرفة جديدة',
    loadingRooms: 'جارٍ تحميل الغرفة الافتراضية...',
    noRoomsStudentTitle: 'لا توجد غرف متاحة لحسابك',
    noRoomsStudentDesc: 'لم يتم تسجيلك في أي فوج دراسي بعد، أو أن الفوج لم تُنشأ له غرفة افتراضية. يرجى مراجعة إدارة الاستقبال.',
    noRoomsTitle: 'لا توجد غرف افتراضية مسجلة',
    noRoomsManageDesc: 'قم بإنشاء أول غرفة افتراضية لمجموعة الكورس',
    noRoomsStaffDesc: 'لا توجد غرف مرتبطة بمجموعاتك حاليًا',
    availableRoomsTitle: (count) => `الغرف المتاحة (${count})`,
    defaultRoomDesc: 'فصل تعليمي افتراضي — رابط المحاضرات المباشرة، ساحة النقاش، ومستودع الكتب والمذكرات',
    teacherPrefix: 'الأستاذ المحاضر:',
    btnJoinLive: 'انضمام للبث المباشر (Live Class)',
    noLiveLink: 'لا يوجد رابط بث مباشر حالياً',
    btnEdit: 'تعديل',
    btnDelete: 'حذف الغرفة',
    tabStream: 'ساحة المشاركات والاستفسارات (Q&A)',
    tabMaterials: 'الكتب والمواد الدراسية',
    tabRoster: 'طلاب الفوج والأستاذ',
    sharePrompt: 'شارك إعلاناً، موضوعاً دراسياً، أو تمريناً مع طلاب الفوج...',
    studentPrompt: 'هل لديك سؤال أو استفسار تود طرحه على الأستاذ؟',
    btnPost: 'نشر في الساحة',
    btnPosting: 'جارٍ النشر...',
    labelPostTitle: 'عنوان الموضوع / الإعلان (اختياري)',
    placeholderPostTitle: 'مثال: أسئلة حول الوحدة الرابعة وتمرين القواعد',
    placeholderPostContent: 'اكتب تفاصيل الإعلان أو سؤالك هنا بالتفصيل ليجيبك الأستاذ...',
    attachFile: 'إرفاق ملف / كتاب / تسجيل صوتي',
    noPostsTitle: 'لا توجد مشاركات في الساحة بعد',
    noPostsDesc: 'كن أول من يطرح موضوعاً أو استفساراً في هذه الغرفة!',
    pinnedPost: 'موضوع مثبت في الأعلى',
    btnPin: 'تثبيت الموضوع',
    btnUnpin: 'إلغاء التثبيت',
    btnDeletePost: 'حذف الموضوع',
    commentsCount: (n) => `${n} ردود ومناقشات`,
    addCommentPlaceholder: 'أضف رداً أو سؤالاً للأستاذ...',
    btnSendComment: 'إرسال الرد',
    materialsHeader: (count) => `الكتب والمذكرات المرفوعة (${count})`,
    btnUploadMaterial: 'رفع كتاب أو مذكرة جديدة',
    emptyMaterialsManage: 'لم يتم رفع مذكرات أو كتب لهذه الغرفة بعد. يمكنك رفع ملفات PDF أو مقاطع صوتية.',
    emptyMaterialsView: 'لا توجد كتب أو ملفات مرفوعة لهذه الغرفة بعد. سيقوم أستاذك بمشاركتها قريباً.',
    rosterHeader: (count) => `الطلاب المسجلون في الفوج (${count})`,
    rosterPrivacyNotice: 'حماية الخصوصية: معلومات الاتصال بالطلاب (الهاتف والبريد) محفوظة حصرياً لدى إدارة المعهد.',
    teacherRole: 'الأستاذ المحاضر',
    studentRole: 'طالب مسجل',
    studentStatusConfirmed: 'مسجل بالفوج',
    modalCreateTitle: 'إنشاء غرفة افتراضية جديدة',
    labelAssociatedGroup: 'المجموعة المرتبطة *',
    selectGroupPlaceholder: 'اختر مجموعة الكورس...',
    labelRoomTitle: 'عنوان الغرفة *',
    labelSubject: 'المادة / التخصص الأكاديمي',
    labelLevel: 'المستوى الأكاديمي',
    notSpecifiedSubject: 'تلقائي حسب كورس المجموعة',
    labelMeetingLink: 'رابط البث المباشر (Google Meet / Zoom)',
    labelDescription: 'وصف الغرفة',
    btnSubmitCreate: 'إنشاء الغرفة',
    btnCancel: 'إلغاء',
    modalEditTitle: 'تعديل بيانات الغرفة',
    btnSubmitSave: 'حفظ التعديلات',
    modalUploadTitle: 'رفع كتاب / مذكرات إلى الغرفة',
    labelFileTitle: 'عنوان المادة التعليمية أو الكتاب *',
    placeholderFileTitle: 'مثال: كتاب القواعد والمفردات - المستوى B1',
    labelFileType: 'نوع المادة',
    labelFileChoose: 'اختر الملف من جهازك (PDF، تسجيل صوتي MP3، مستند، صورة)',
    toastRoomCreated: 'تم إنشاء الغرفة الافتراضية بنجاح ✓',
    toastRoomUpdated: 'تم تحديث بيانات الغرفة ✓',
    toastRoomDeleted: 'تم حذف الغرفة',
    toastMaterialUploaded: 'تم رفع المادة التعليمية بنجاح ✓',
    toastPostCreated: 'تم نشر الموضوع بنجاح ✓',
    toastCommentAdded: 'تم إرسال الرد ✓',
    toastDeleteSuccess: 'تم الحذف بنجاح',
    confirmDeleteRoom: (title) => `هل أنت متأكد من حذف الغرفة "${title}"؟`,
  },
  en: {
    pageTitle: 'Virtual Classrooms & Course Materials Hub',
    subStudent: 'Your interactive classroom — connect with your instructor and access course books and notes',
    subTeacher: 'Your designated rooms — share announcements, materials, and answer student questions',
    subAdmin: 'Manage virtual rooms and oversee academic classroom interactions',
    btnCreateRoom: 'Create New Room',
    loadingRooms: 'Loading virtual classroom...',
    noRoomsStudentTitle: 'No Available Classroom Found',
    noRoomsStudentDesc: 'You are not enrolled in any active course group, or a virtual room has not been opened yet. Please consult reception.',
    noRoomsTitle: 'No Virtual Rooms Found',
    noRoomsManageDesc: 'Create the first virtual room for a course group',
    noRoomsStaffDesc: 'No virtual rooms associated with your groups currently',
    availableRoomsTitle: (count) => `Available Rooms (${count})`,
    defaultRoomDesc: 'Interactive virtual classroom — live lecture links, academic discussions, and course materials library',
    teacherPrefix: 'Instructor:',
    btnJoinLive: 'Join Live Class',
    noLiveLink: 'No live link provided',
    btnEdit: 'Edit',
    btnDelete: 'Delete Room',
    tabStream: 'Class Stream & Q&A',
    tabMaterials: 'Course Books & Materials',
    tabRoster: 'Class Roster & Teacher',
    sharePrompt: 'Share an announcement, exercise, or topic with the class...',
    studentPrompt: 'Have a question or query for your instructor?',
    btnPost: 'Post to Stream',
    btnPosting: 'Posting...',
    labelPostTitle: 'Topic / Title (Optional)',
    placeholderPostTitle: 'e.g. Questions regarding Unit 4 Grammar',
    placeholderPostContent: 'Write details of your announcement or question for the instructor...',
    attachFile: 'Attach File / PDF / Audio Track',
    noPostsTitle: 'No Posts on Class Stream Yet',
    noPostsDesc: 'Be the first to start an academic discussion or ask a question!',
    pinnedPost: 'Pinned Announcement',
    btnPin: 'Pin Post',
    btnUnpin: 'Unpin Post',
    btnDeletePost: 'Delete Post',
    commentsCount: (n) => `${n} discussions & replies`,
    addCommentPlaceholder: 'Write a comment or answer...',
    btnSendComment: 'Send Reply',
    materialsHeader: (count) => `Uploaded Books & Study Notes (${count})`,
    btnUploadMaterial: 'Upload Book / Material',
    emptyMaterialsManage: 'No materials uploaded yet. You can upload PDFs or audio tracks.',
    emptyMaterialsView: 'No materials uploaded for this room yet. Your instructor will share them soon.',
    rosterHeader: (count) => `Enrolled Students (${count})`,
    rosterPrivacyNotice: 'Privacy Protection: Student personal contacts (phones and emails) are strictly managed by institute administration.',
    teacherRole: 'Course Instructor',
    studentRole: 'Enrolled Student',
    studentStatusConfirmed: 'Confirmed Student',
    modalCreateTitle: 'Create New Virtual Room',
    labelAssociatedGroup: 'Associated Group *',
    selectGroupPlaceholder: 'Select course group...',
    labelRoomTitle: 'Room Title *',
    labelSubject: 'Course Subject / Field',
    labelLevel: 'Academic Level',
    notSpecifiedSubject: 'Auto-detected from group course',
    labelMeetingLink: 'Live Meeting Link (Google Meet / Zoom)',
    labelDescription: 'Room Description',
    btnSubmitCreate: 'Create Room',
    btnCancel: 'Cancel',
    modalEditTitle: 'Edit Room Details',
    btnSubmitSave: 'Save Changes',
    modalUploadTitle: 'Upload Book / Study Material',
    labelFileTitle: 'File / Book Title *',
    placeholderFileTitle: 'e.g. Grammar & Vocabulary Book - B1',
    labelFileType: 'Material Type',
    labelFileChoose: 'Choose file from your device (PDF, MP3 Audio, Doc, Image)',
    toastRoomCreated: 'Virtual room created successfully ✓',
    toastRoomUpdated: 'Room updated successfully ✓',
    toastRoomDeleted: 'Room deleted',
    toastMaterialUploaded: 'Material uploaded successfully ✓',
    toastPostCreated: 'Post published successfully ✓',
    toastCommentAdded: 'Reply sent ✓',
    toastDeleteSuccess: 'Deleted successfully',
    confirmDeleteRoom: (title) => `Are you sure you want to delete room "${title}"?`,
  },
  fr: {
    pageTitle: 'Salles Virtuelles & Espace Pédagogique',
    subStudent: 'Votre classe interactive — échangez avec votre enseignant et téléchargez vos cours',
    subTeacher: 'Vos salles dédiées — publiez des annonces, partagez des supports et répondez aux questions',
    subAdmin: 'Gestion des salles virtuelles et des flux académiques',
    btnCreateRoom: 'Créer une salle',
    loadingRooms: 'Chargement de la salle virtuelle...',
    noRoomsStudentTitle: 'Aucune salle disponible',
    noRoomsStudentDesc: 'Vous n\'êtes inscrit dans aucun groupe ou la salle n\'est pas encore créée. Contactez la scolarité.',
    noRoomsTitle: 'Aucune salle virtuelle trouvée',
    noRoomsManageDesc: 'Créez la première salle virtuelle pour un groupe',
    noRoomsStaffDesc: 'Aucune salle associée à vos groupes actuellement',
    availableRoomsTitle: (count) => `Salles disponibles (${count})`,
    defaultRoomDesc: 'Classe virtuelle interactive — lien de diffusion, flux de questions et bibliothèque de cours',
    teacherPrefix: 'Enseignant :',
    btnJoinLive: 'Rejoindre le cours en direct',
    noLiveLink: 'Aucun lien en direct fourni',
    btnEdit: 'Modifier',
    btnDelete: 'Supprimer',
    tabStream: 'Flux de la classe & Q&R',
    tabMaterials: 'Livres et supports de cours',
    tabRoster: 'Liste des étudiants',
    sharePrompt: 'Partager une annonce ou un devoir avec les étudiants...',
    studentPrompt: 'Avez-vous une question pour votre enseignant ?',
    btnPost: 'Publier',
    btnPosting: 'Publication...',
    labelPostTitle: 'Titre du sujet (Optionnel)',
    placeholderPostTitle: 'Ex: Questions sur l\'unité 4',
    placeholderPostContent: 'Écrivez votre question ou annonce ici...',
    attachFile: 'Joindre un fichier / PDF / Audio',
    noPostsTitle: 'Aucune publication pour le moment',
    noPostsDesc: 'Soyez le premier à poser une question ou à ouvrir une discussion !',
    pinnedPost: 'Annonce épinglée',
    btnPin: 'Épingler',
    btnUnpin: 'Désépingler',
    btnDeletePost: 'Supprimer',
    commentsCount: (n) => `${n} réponses et échanges`,
    addCommentPlaceholder: 'Ajouter une réponse...',
    btnSendComment: 'Envoyer',
    materialsHeader: (count) => `Documents et livres déposés (${count})`,
    btnUploadMaterial: 'Ajouter un document',
    emptyMaterialsManage: 'Aucun document ajouté. Vous pouvez téléverser des fichiers PDF ou audio.',
    emptyMaterialsView: 'Aucun document déposé pour le moment.',
    rosterHeader: (count) => `Étudiants inscrits (${count})`,
    rosterPrivacyNotice: 'Confidentialité : Les coordonnées des étudiants sont gérées exclusivement par l\'administration.',
    teacherRole: 'Enseignant responsable',
    studentRole: 'Étudiant inscrit',
    studentStatusConfirmed: 'Inscrit au groupe',
    modalCreateTitle: 'Créer une nouvelle salle',
    labelAssociatedGroup: 'Groupe associé *',
    selectGroupPlaceholder: 'Choisir un groupe...',
    labelRoomTitle: 'Titre de la salle *',
    labelSubject: 'Matière / Domaine Académique',
    labelLevel: 'Niveau Académique',
    notSpecifiedSubject: 'Détecté automatiquement depuis le cours',
    labelMeetingLink: 'Lien de direct (Google Meet / Zoom)',
    labelDescription: 'Description',
    btnSubmitCreate: 'Créer la salle',
    btnCancel: 'Annuler',
    modalEditTitle: 'Modifier la salle',
    btnSubmitSave: 'Enregistrer',
    modalUploadTitle: 'Déposer un support de cours',
    labelFileTitle: 'Titre du document *',
    placeholderFileTitle: 'Ex: Manuel de grammaire - Niveau B1',
    labelFileType: 'Type de document',
    labelFileChoose: 'Sélectionner un fichier (PDF, Audio MP3, Doc, Image)',
    toastRoomCreated: 'Salle créée avec succès ✓',
    toastRoomUpdated: 'Salle mise à jour ✓',
    toastRoomDeleted: 'Salle supprimée',
    toastMaterialUploaded: 'Support déposé avec succès ✓',
    toastPostCreated: 'Publication ajoutée avec succès ✓',
    toastCommentAdded: 'Réponse envoyée ✓',
    toastDeleteSuccess: 'Supprimé avec succès',
    confirmDeleteRoom: (title) => `Êtes-vous sûr de vouloir supprimer la salle "${title}" ?`,
  }
};

function getRoomTitle(room, lang) {
  if (!room) return '';
  // Dynamically resolve title if linked to a course and/or group so changes in course data reflect immediately
  const course = room.courses;
  const group = room.course_groups;
  if (course && (course.title_ar || course.title_en)) {
    const courseTitle = lang === 'en'
      ? (course.title_en || course.title_ar)
      : lang === 'fr'
        ? (course.title_fr || course.title_ar)
        : (course.title_ar || course.title_en);
    const groupName = group?.group_name;
    if (courseTitle && groupName) {
      return `${courseTitle} — ${groupName}`;
    }
    if (courseTitle) {
      return courseTitle;
    }
  }
  if (lang === 'en') return room.room_title_en || room.room_title;
  if (lang === 'fr') return room.room_title_fr || room.room_title;
  return room.room_title;
}

function getRoomDescription(room, lang, fallback) {
  if (!room) return fallback;
  if (lang === 'en') return room.description_en || room.description || fallback;
  if (lang === 'fr') return room.description_fr || room.description || fallback;
  return room.description || fallback;
}

function getRoomTeacher(room) {
  if (!room) return null;
  // 1. Direct relationship on virtual_rooms.teacher_id
  if (room.academy_teachers && (room.academy_teachers.full_name || room.academy_teachers.specialization)) {
    return {
      ...room.academy_teachers,
      id: room.academy_teachers.id || room.teacher_id || room.course_groups?.teacher_id
    };
  }
  // 2. Fallback to course_groups.academy_teachers
  if (room.course_groups?.academy_teachers && (room.course_groups.academy_teachers.full_name || room.course_groups.academy_teachers.specialization)) {
    return {
      ...room.course_groups.academy_teachers,
      id: room.course_groups.academy_teachers.id || room.course_groups?.teacher_id || room.teacher_id
    };
  }
  return null;
}

function getRoomSubject(room, lang = 'ar') {
  if (!room) return '';
  // 1. Prioritize course category (e.g. IT, Languages) to match course catalog
  if (room.courses?.course_categories) {
    return room.courses.course_categories['name_' + lang] || room.courses.course_categories.name_ar || room.courses.course_categories.name_en;
  }
  // 2. Course subject
  if (room.courses?.course_subjects) {
    return room.courses.course_subjects['name_' + lang] || room.courses.course_subjects.name_ar || room.courses.course_subjects.name_en;
  }
  // 3. Fallback to direct room subject
  if (room.course_subjects) {
    return room.course_subjects['name_' + lang] || room.course_subjects.name_ar || room.course_subjects.name_en;
  }
  if (room.language && room.language !== 'general') {
    return LANG_MAP[room.language]?.[lang] || room.language;
  }
  return '';
}

function getSubjectBadgeColor(subjectName = '', categorySlug = '') {
  const combined = (subjectName + ' ' + categorySlug).toLowerCase();
  if (/ذكاء|ai|data|بيانات/.test(combined)) return '#8b5cf6';
  if (/برمجة|programming|تطوير|web|مواقع|it|حاسوب|تكنولوجيا|شبكات|أمن/.test(combined)) return '#2563eb';
  if (/رياضيات|math|فيزياء|علوم|طبيعية|فلسفة/.test(combined)) return '#059669';
  if (/إنجليز|english/.test(combined)) return '#3b82f6';
  if (/فرنس|french/.test(combined)) return '#8b5cf6';
  if (/ألمان|german/.test(combined)) return '#f59e0b';
  if (/إسبان|spanish/.test(combined)) return '#ec4899';
  if (/عرب|arabic/.test(combined)) return '#d97706';
  return '#c4952a';
}

function formatRelativeTime(dateStr, lang) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now - d;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffMin < 2) return lang === 'ar' ? 'الآن' : 'just now';
  if (diffMin < 60) return lang === 'ar' ? `منذ ${diffMin} دقيقة` : `${diffMin}m ago`;
  if (diffHour < 24) return lang === 'ar' ? `منذ ${diffHour} ساعة` : `${diffHour}h ago`;
  if (diffDay === 1) return lang === 'ar' ? 'أمس' : 'yesterday';
  return d.toLocaleDateString(lang === 'ar' ? 'ar-DZ' : 'en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function VirtualRooms() {
  const { profile } = useAuth();
  const { language, isRtl } = useLanguage();
  const tr = VIRTUAL_ROOMS_I18N[language] || VIRTUAL_ROOMS_I18N.ar;
  const [searchParams] = useSearchParams();
  const paramGroupId = searchParams.get('groupId');
  const paramRoomId = searchParams.get('roomId');

  const role = profile?.role;
  const isAdmin = role === 'admin' || role === 'academic_director';
  const isTeacher = role === 'teacher';
  const isStudent = role === 'student';
  const canManage = isAdmin || isTeacher;

  // Active rooms & selection
  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('stream'); // 'stream' | 'materials' | 'roster'
  const [toast, setToast] = useState(null);

  // Group identifiers
  const [enrolledGroupIds, setEnrolledGroupIds] = useState([]);
  const [teacherGroupIds, setTeacherGroupIds] = useState([]);
  const [allGroups, setAllGroups] = useState([]);

  // Stream & Q&A Posts
  const [posts, setPosts] = useState([]);
  const [commentsByPost, setCommentsByPost] = useState({});
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [postComposerOpen, setPostComposerOpen] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [postAttachmentFile, setPostAttachmentFile] = useState(null);
  const [posting, setPosting] = useState(false);
  const [commentInputs, setCommentInputs] = useState({});
  const [submittingComment, setSubmittingComment] = useState({});

  // Resources (Books & Study Materials)
  const [resources, setResources] = useState([]);
  const [showAddResource, setShowAddResource] = useState(false);
  const [resourceFile, setResourceFile] = useState(null);
  const [resourceTitle, setResourceTitle] = useState('');
  const [resourceType, setResourceType] = useState('PDF');
  const [uploadingMaterial, setUploadingMaterial] = useState(false);

  // Class Roster (Student names only — strictly NO phone or email)
  const [rosterStudents, setRosterStudents] = useState([]);
  const [loadingRoster, setLoadingRoster] = useState(false);

  // Modals for room creation / editing
  const [showAddRoom, setShowAddRoom] = useState(false);
  const [showEditRoom, setShowEditRoom] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [roomForm, setRoomForm] = useState({
    room_title: '', language: 'general', level: 'All Levels',
    meeting_link: '', description: '', group_id: '', course_id: '',
    subject_id: '', detectedSubject: ''
  });

  // Student Reviews & Academic Evaluations
  const roomTeacher = selectedRoom ? getRoomTeacher(selectedRoom) : null;
  const { submitReview, fetchMyReview } = useTeacherReviews({ teacherId: roomTeacher?.id, viewerRole: role });
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [myReview, setMyReview] = useState(null);
  const [myEvaluation, setMyEvaluation] = useState(null);
  const [evalReportModalOpen, setEvalReportModalOpen] = useState(false);

  useEffect(() => {
    async function loadStudentReviewAndEvaluation() {
      if (!isStudent || !profile?.linked_student_id || !selectedRoom) {
        setMyReview(null);
        setMyEvaluation(null);
        return;
      }
      try {
        const rev = await fetchMyReview(profile.linked_student_id, selectedRoom.group_id);
        setMyReview(rev);

        const ev = await fetchEvaluationForStudentInGroup(profile.linked_student_id, selectedRoom.group_id);
        if (ev && ev.is_visible_to_student !== false) {
          setMyEvaluation(ev);
        } else {
          setMyEvaluation(null);
        }
      } catch (err) {
        console.warn('loadStudentReviewAndEvaluation error:', err);
      }
    }
    loadStudentReviewAndEvaluation();
  }, [isStudent, profile, selectedRoom]);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ── 1. Fetch student's enrolled groups strictly ──
  const loadStudentEnrollments = useCallback(async () => {
    if (!isStudent || !profile?.linked_student_id) return;
    try {
      const ids = await fetchStudentEnrolledGroupIds(profile.linked_student_id);
      setEnrolledGroupIds(ids);
    } catch (e) {
      console.warn('Student enrollments query error:', e);
    }
  }, [isStudent, profile]);

  // ── 2. Fetch teacher's assigned groups ──
  const loadTeacherGroups = useCallback(async () => {
    if (!isTeacher || !profile) return;
    let targetTeacherId = profile.linked_teacher_id;
    if (!targetTeacherId && profile.email) {
      targetTeacherId = await fetchTeacherIdByEmailForRooms(profile.email);
    }
    if (!targetTeacherId) {
      setTeacherGroupIds([]);
      return;
    }
    const groupIds = await fetchTeacherAssignedGroupIds(targetTeacherId);
    setTeacherGroupIds(groupIds);
  }, [isTeacher, profile]);

  // ── 3. Fetch all groups for Admin room creation ──
  const loadFormData = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const groups = await fetchAllGroupsForVirtualRooms();
      setAllGroups(groups);
    } catch (e) {
      console.warn('Load form groups error:', e);
    }
  }, [isAdmin]);

  // ── 4. Load Rooms based on strict role scoping ──
  const loadRooms = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchVirtualRooms({
        isTeacher,
        teacherGroupIds,
        isStudent,
        enrolledGroupIds,
      });

      setRooms(data);
      if (data.length > 0) {
        setSelectedRoom(prev => {
          if (paramGroupId) {
            const matchGroup = data.find(r => r.group_id === paramGroupId);
            if (matchGroup) return matchGroup;
          }
          if (paramRoomId) {
            const matchRoom = data.find(r => r.id === paramRoomId);
            if (matchRoom) return matchRoom;
          }
          if (prev && data.some(r => r.id === prev.id)) {
            return data.find(r => r.id === prev.id);
          }
          return data[0];
        });
      } else {
        setSelectedRoom(null);
      }
    } catch (e) {
      console.warn('Rooms load error:', e);
    } finally {
      setLoading(false);
    }
  }, [isTeacher, isStudent, teacherGroupIds, enrolledGroupIds, paramGroupId, paramRoomId]);

  // ── 5. Load Stream Posts and Comments for Selected Room ──
  const loadRoomPosts = useCallback(async (roomId) => {
    if (!roomId) return;
    setLoadingPosts(true);
    try {
      const postsData = await fetchRoomPosts(roomId);
      setPosts(postsData);

      if (postsData && postsData.length > 0) {
        const postIds = postsData.map(p => p.id);
        const mapped = await fetchRoomComments(postIds);
        setCommentsByPost(mapped);
      } else {
        setCommentsByPost({});
      }
    } catch (e) {
      console.warn('Posts load error:', e);
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  // ── 6. Load Materials & Books ──
  const loadResources = useCallback(async (roomId) => {
    if (!roomId) return;
    try {
      const data = await fetchRoomResources(roomId);
      setResources(data);
    } catch (e) {
      console.warn('Resources load error:', e);
    }
  }, []);

  // ── 7. Load Class Roster (Student names ONLY, NO private contacts) ──
  const loadRoster = useCallback(async (groupId) => {
    if (!groupId) {
      setRosterStudents([]);
      return;
    }
    setLoadingRoster(true);
    try {
      const data = await fetchRoomRoster(groupId);
      setRosterStudents(data);
    } catch (e) {
      console.warn('Roster load error:', e);
    } finally {
      setLoadingRoster(false);
    }
  }, []);

  // ── Initializations ──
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
  }, [enrolledGroupIds, teacherGroupIds, paramGroupId, paramRoomId]);

  useEffect(() => {
    if (paramGroupId && rooms.length > 0) {
      const match = rooms.find(r => r.group_id === paramGroupId);
      if (match) setSelectedRoom(match);
    }
  }, [paramGroupId, rooms]);

  useEffect(() => {
    if (selectedRoom) {
      loadRoomPosts(selectedRoom.id);
      loadResources(selectedRoom.id);
      loadRoster(selectedRoom.group_id);
    }
  }, [selectedRoom, loadRoomPosts, loadResources, loadRoster]);

  // ── Realtime listener for new posts / comments ──
  useEffect(() => {
    if (!selectedRoom?.id) return;
    const channel = subscribeRoomChannel(selectedRoom.id, {
      onPostAdded: () => loadRoomPosts(selectedRoom.id),
      onCommentAdded: () => loadRoomPosts(selectedRoom.id),
    });
    return () => {
      // Cleanup
    };
  }, [selectedRoom?.id, loadRoomPosts]);

  // ── Handle Create Post (Teacher announcement or Student question) ──
  async function handleCreatePost(e) {
    e.preventDefault();
    if (!newPostContent.trim() || !selectedRoom) return;

    setPosting(true);
    try {
      let attachmentUrl = null;
      let attachmentName = null;
      let attachmentType = null;

      if (postAttachmentFile) {
        const uploadRes = await uploadRoomMaterial(postAttachmentFile, selectedRoom.id);
        attachmentUrl = uploadRes.url;
        attachmentName = uploadRes.fileName || postAttachmentFile.name;
        attachmentType = uploadRes.fileType;
      }

      const authorName = profile?.full_name || (isTeacher ? 'الأستاذ' : 'طالب');
      const authorRole = isTeacher ? 'teacher' : isAdmin ? 'admin' : 'student';

      const payload = {
        room_id: selectedRoom.id,
        author_profile_id: profile?.id || null,
        author_name: authorName,
        author_role: authorRole,
        title: newPostTitle.trim() || null,
        content: newPostContent.trim(),
        post_type: isTeacher ? 'announcement' : 'question',
        attachment_url: attachmentUrl,
        attachment_name: attachmentName,
        attachment_type: attachmentType,
        is_pinned: false
      };

      const data = await createRoomPost(payload);
      publishRoomEvent(selectedRoom.id, 'post_added', { room_id: selectedRoom.id });

      setNewPostTitle('');
      setNewPostContent('');
      setPostAttachmentFile(null);
      setPostComposerOpen(false);
      showToast(tr.toastPostCreated);
      loadRoomPosts(selectedRoom.id);
    } catch (err) {
      showToast(err.message || 'Error posting to stream', 'error');
    } finally {
      setPosting(false);
    }
  }

  // ── Handle Add Comment / Reply ──
  async function handleAddComment(postId) {
    const text = commentInputs[postId]?.trim();
    if (!text || !selectedRoom) return;

    setSubmittingComment(prev => ({ ...prev, [postId]: true }));
    try {
      const authorName = profile?.full_name || (isTeacher ? 'الأستاذ' : 'طالب');
      const authorRole = isTeacher ? 'teacher' : isAdmin ? 'admin' : 'student';

      const payload = {
        post_id: postId,
        room_id: selectedRoom.id,
        author_profile_id: profile?.id || null,
        author_name: authorName,
        author_role: authorRole,
        content: text
      };

      await createRoomComment(payload);
      publishRoomEvent(selectedRoom.id, 'comment_added', { room_id: selectedRoom.id, post_id: postId });

      setCommentInputs(prev => ({ ...prev, [postId]: '' }));
      showToast(tr.toastCommentAdded);
      loadRoomPosts(selectedRoom.id);
    } catch (err) {
      showToast(err.message || 'Error sending comment', 'error');
    } finally {
      setSubmittingComment(prev => ({ ...prev, [postId]: false }));
    }
  }

  // ── Handle Toggle Pin Post (Teacher / Admin) ──
  async function handleTogglePin(post) {
    if (!canManage) return;
    try {
      await togglePinPost(post.id, !post.is_pinned);
      loadRoomPosts(selectedRoom.id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // ── Handle Delete Post ──
  async function handleDeletePost(postId) {
    if (!window.confirm(language === 'ar' ? 'هل تريد حذف هذا المنشور وجميع الردود التابعة له؟' : 'Delete this post and replies?')) return;
    try {
      await deleteRoomPost(postId);
      showToast(tr.toastDeleteSuccess);
      loadRoomPosts(selectedRoom.id);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // ── Handle Upload Study Material ──
  async function handleUploadMaterial(e) {
    e.preventDefault();
    if (!selectedRoom || !resourceTitle.trim()) return;

    setUploadingMaterial(true);
    try {
      let finalUrl = '';
      if (resourceFile) {
        const uploadRes = await uploadRoomMaterial(resourceFile, selectedRoom.id);
        finalUrl = uploadRes.url;
      }

      const payload = {
        room_id: selectedRoom.id,
        title: resourceTitle.trim(),
        file_url: finalUrl,
        file_type: resourceType,
        uploaded_by: profile?.full_name || tr.teacherPrefix
      };

      await createRoomResource(payload);

      setShowAddResource(false);
      setResourceTitle('');
      setResourceFile(null);
      setResourceType('PDF');
      showToast(tr.toastMaterialUploaded);
      loadResources(selectedRoom.id);
    } catch (err) {
      showToast(err.message || 'Upload error', 'error');
    } finally {
      setUploadingMaterial(false);
    }
  }

  // ── Delete Resource ──
  async function handleDeleteResource(id) {
    if (!window.confirm(tr.confirmDeleteMaterial || 'Delete material?')) return;
    try {
      await deleteRoomResource(id);
      showToast(tr.toastMaterialDeleted || 'Deleted');
      loadResources(selectedRoom.id);
    } catch (error) {
      showToast(error.message, 'error');
    }
  }

  // ── Create Room (Admin only) ──
  async function handleCreateRoom(e) {
    e.preventDefault();
    try {
      const selectedGroup = allGroups.find(g => g.id === roomForm.group_id);
      const payload = {
        room_title: roomForm.room_title,
        room_title_en: roomForm.room_title,
        room_title_fr: roomForm.room_title,
        language: roomForm.language || selectedGroup?.courses?.teaching_language || 'general',
        level: roomForm.level || selectedGroup?.courses?.level || 'All Levels',
        meeting_link: roomForm.meeting_link || null,
        description: roomForm.description || `الغرفة الافتراضية للفوج: ${selectedGroup?.group_name || ''}`,
        description_en: `Virtual classroom for: ${selectedGroup?.group_name || ''}`,
        description_fr: `Salle de classe virtuelle pour : ${selectedGroup?.group_name || ''}`,
        status: 'active',
        group_id: roomForm.group_id || null,
        teacher_id: selectedGroup?.teacher_id || null,
        course_id: roomForm.course_id || selectedGroup?.course_id || null,
        subject_id: roomForm.subject_id || selectedGroup?.courses?.subject_id || null
      };

      const data = await createVirtualRoom(payload);

      setShowAddRoom(false);
      setRoomForm({ room_title: '', language: 'general', level: 'All Levels', meeting_link: '', description: '', group_id: '', course_id: '', subject_id: '', detectedSubject: '' });
      showToast(tr.toastRoomCreated);
      await loadRooms();
      if (data) setSelectedRoom(data);
    } catch (err) {
      showToast(err.message || tr.toastRoomCreated, 'error');
    }
  }

  // ── Edit Room (Teacher / Admin) ──
  async function handleEditRoom(e) {
    e.preventDefault();
    try {
      const updates = {
        room_title: editingRoom.room_title,
        meeting_link: editingRoom.meeting_link,
        description: editingRoom.description,
        level: editingRoom.level
      };

      await updateVirtualRoom(editingRoom.id, updates);

      showToast(tr.toastRoomUpdated);
      setShowEditRoom(false);
      setEditingRoom(null);
      await loadRooms();
      setSelectedRoom(prev => prev?.id === editingRoom.id ? { ...prev, ...updates } : prev);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // ── Delete Room (Admin only) ──
  async function handleDeleteRoom(room) {
    const title = getRoomTitle(room, language);
    if (!window.confirm(tr.confirmDeleteRoom(title))) return;
    try {
      await deleteVirtualRoom(room.id);
      showToast(tr.toastRoomDeleted);
      const updated = rooms.filter(r => r.id !== room.id);
      setRooms(updated);
      setSelectedRoom(updated[0] || null);
    } catch (error) {
      showToast(error.message, 'error');
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', flexDirection: 'column', gap: 16, color: 'var(--ink-muted)' }}>
        <div style={{ width: 42, height: 42, border: '3px solid var(--border)', borderTopColor: 'var(--gold)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        <span style={{ fontWeight: 600 }}>{tr.loadingRooms}</span>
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

      {/* Floating Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed', top: 80, left: '50%', transform: 'translateX(-50%)',
          zIndex: 9999, background: toast.type === 'error' ? '#ef4444' : '#16a34a',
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
          <h1 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            {tr.pageTitle}
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.88rem' }}>
            {isStudent ? tr.subStudent : isTeacher ? tr.subTeacher : tr.subAdmin}
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setShowAddRoom(true)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'var(--gold)', color: '#fff', border: 'none',
              padding: '0.65rem 1.25rem', borderRadius: 8, fontWeight: 700,
              fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit'
            }}
          >
            <Plus size={16} /> {tr.btnCreateRoom}
          </button>
        )}
      </div>

      {/* No Rooms Condition */}
      {isStudent && rooms.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '4rem 2rem', background: 'var(--white)',
          borderRadius: 16, border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)'
        }}>
          <Lock size={48} style={{ color: 'var(--ink-light)', marginBottom: 16 }} />
          <h2 style={{ color: 'var(--navy)', margin: '0 0 8px' }}>{tr.noRoomsStudentTitle}</h2>
          <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem', maxWidth: 480, margin: '0 auto' }}>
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
        <div style={{
          display: 'grid',
          gridTemplateColumns: rooms.length > 1 ? (isRtl ? '1fr 280px' : '280px 1fr') : '1fr',
          gap: '1.5rem', alignItems: 'start'
        }}>
          {/* ── Rooms Sidebar (Only shown if user has more than 1 room) ── */}
          {rooms.length > 1 && (
            <div style={{ order: isRtl ? 2 : 1, background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
              <h3 style={{ margin: '0 0 1rem', fontSize: '0.95rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Layers size={16} style={{ color: 'var(--gold)' }} />
                {tr.availableRoomsTitle(rooms.length)}
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {rooms.map(r => {
                  const isSelected = selectedRoom?.id === r.id;
                  const subject = getRoomSubject(r, language);
                  const badgeColor = getSubjectBadgeColor(subject, r.courses?.course_categories?.slug || '');
                  const lvl = r.courses?.level || ((r.level && r.level !== 'All Levels') ? r.level : '');
                  return (
                    <div
                      key={r.id}
                      onClick={() => setSelectedRoom(r)}
                      style={{
                        padding: '0.85rem 1rem', borderRadius: 10, cursor: 'pointer',
                        background: isSelected ? 'rgba(196,149,42,0.1)' : 'var(--cream)',
                        border: `1.5px solid ${isSelected ? 'var(--gold)' : 'var(--border)'}`,
                        transition: 'all 0.15s'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, flexWrap: 'wrap' }}>
                        {subject && (
                          <span style={{ background: `${badgeColor}15`, color: badgeColor, padding: '2px 8px', borderRadius: 6, fontSize: '0.7rem', fontWeight: 700 }}>
                            {subject}
                          </span>
                        )}
                        {lvl && (
                          <span style={{ background: 'rgba(0,0,0,0.06)', color: 'var(--ink-muted)', padding: '2px 6px', borderRadius: 6, fontSize: '0.68rem', fontWeight: 700 }}>
                            {lvl}
                          </span>
                        )}
                        {r.course_groups?.group_name && (
                          <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                            {r.course_groups.group_name}
                          </span>
                        )}
                      </div>
                      <div style={{ fontWeight: 800, fontSize: '0.88rem', color: isSelected ? 'var(--gold-dark)' : 'var(--navy)' }}>
                        {getRoomTitle(r, language)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Main Classroom View ── */}
          {selectedRoom && (
            <div style={{ order: isRtl ? 1 : 2, display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* Room Banner */}
              <div style={{
                background: 'linear-gradient(135deg, var(--navy) 0%, #0d2847 100%)',
                color: '#fff', borderRadius: 16, padding: '1.75rem 2rem',
                boxShadow: 'var(--shadow-sm)', position: 'relative', overflow: 'hidden'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', position: 'relative', zIndex: 1 }}>
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                      {(() => {
                        const subject = getRoomSubject(selectedRoom, language);
                        const lvl = selectedRoom.courses?.level || ((selectedRoom.level && selectedRoom.level !== 'All Levels') ? selectedRoom.level : '');
                        return (
                          <>
                            {subject && (
                              <span style={{
                                background: 'var(--gold)', color: '#fff',
                                padding: '3px 12px', borderRadius: 100, fontSize: '0.78rem', fontWeight: 700
                              }}>
                                {subject}
                              </span>
                            )}
                            {lvl && (
                              <span style={{
                                background: 'rgba(255,255,255,0.22)', color: '#fff',
                                padding: '3px 10px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700
                              }}>
                                {lvl}
                              </span>
                            )}
                          </>
                        );
                      })()}
                      {selectedRoom.course_groups?.group_name && (
                        <span style={{
                          background: 'rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.9)',
                          padding: '3px 10px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 600,
                          display: 'flex', alignItems: 'center', gap: 4
                        }}>
                          <Users size={12} /> {selectedRoom.course_groups.group_name}
                        </span>
                      )}
                    </div>

                    <h2 style={{ margin: '0 0 6px', fontSize: '1.35rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: '#ffffff' }}>
                      {getRoomTitle(selectedRoom, language)}
                    </h2>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: 'rgba(255,255,255,0.85)', maxWidth: 540, lineHeight: 1.5 }}>
                      {getRoomDescription(selectedRoom, language, tr.defaultRoomDesc)}
                    </p>

                    {(() => {
                      const teacher = getRoomTeacher(selectedRoom);
                      if (!teacher?.full_name) return null;
                      const spec = LANG_MAP[teacher.specialization]?.[language] || teacher.specialization;
                      return (
                        <div style={{ marginTop: 10, display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.12)', padding: '4px 12px', borderRadius: 8, fontSize: '0.82rem', color: '#f1f5f9' }}>
                          <GraduationCap size={15} color="var(--gold)" />
                          <span>{tr.teacherPrefix} <strong>{teacher.full_name}</strong></span>
                          {spec && (
                            <span style={{ opacity: 0.85, fontSize: '0.78rem' }}>
                              ({spec})
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: isRtl ? 'flex-start' : 'flex-end' }}>
                    {selectedRoom.meeting_link ? (
                      <a
                        href={selectedRoom.meeting_link}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 8,
                          background: '#16a34a', color: '#fff', textDecoration: 'none',
                          padding: '0.75rem 1.4rem', borderRadius: 10, fontWeight: 800,
                          fontSize: '0.88rem', boxShadow: '0 4px 14px rgba(22,163,74,0.35)'
                        }}
                      >
                        <Video size={18} /> {tr.btnJoinLive} <ExternalLink size={14} />
                      </a>
                    ) : (
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        background: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.6)',
                        padding: '0.6rem 1.2rem', borderRadius: 10, fontSize: '0.82rem'
                      }}>
                        <Link2 size={14} /> {tr.noLiveLink}
                      </span>
                    )}

                    {canManage && (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          onClick={() => {
                            setEditingRoom(selectedRoom);
                            setShowEditRoom(true);
                          }}
                          style={{
                            padding: '0.45rem 0.9rem', borderRadius: 8, border: '1px solid rgba(255,255,255,0.2)',
                            background: 'rgba(255,255,255,0.12)', color: '#fff', fontSize: '0.78rem',
                            fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5
                          }}
                        >
                          <Pencil size={13} /> {tr.btnEdit}
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() => handleDeleteRoom(selectedRoom)}
                            style={{
                              padding: '0.45rem 0.9rem', borderRadius: 8, border: '1px solid rgba(239,68,68,0.3)',
                              background: 'rgba(239,68,68,0.2)', color: '#fca5a5', fontSize: '0.78rem',
                              fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5
                            }}
                          >
                            <Trash2 size={13} /> {tr.btnDelete}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ── Tabs Navigation: Stream / Materials / Roster ── */}
              <div style={{
                display: 'flex', gap: 6, background: 'var(--white)',
                border: '1px solid var(--border)', borderRadius: 12, padding: 6,
                boxShadow: 'var(--shadow-sm)'
              }}>
                <button
                  onClick={() => setActiveTab('stream')}
                  style={{
                    flex: 1, padding: '0.65rem 1rem', borderRadius: 8, border: 'none',
                    background: activeTab === 'stream' ? 'var(--navy)' : 'transparent',
                    color: activeTab === 'stream' ? '#fff' : 'var(--ink-muted)',
                    fontWeight: 800, fontSize: '0.86rem', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    fontFamily: 'inherit', transition: 'all 0.15s'
                  }}
                >
                  <MessageSquare size={16} color={activeTab === 'stream' ? 'var(--gold)' : 'currentColor'} />
                  {tr.tabStream}
                  {posts.length > 0 && (
                    <span style={{
                      background: activeTab === 'stream' ? 'rgba(255,255,255,0.2)' : 'rgba(0,33,71,0.08)',
                      padding: '2px 8px', borderRadius: 100, fontSize: '0.72rem'
                    }}>
                      {posts.length}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('materials')}
                  style={{
                    flex: 1, padding: '0.65rem 1rem', borderRadius: 8, border: 'none',
                    background: activeTab === 'materials' ? 'var(--navy)' : 'transparent',
                    color: activeTab === 'materials' ? '#fff' : 'var(--ink-muted)',
                    fontWeight: 800, fontSize: '0.86rem', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    fontFamily: 'inherit', transition: 'all 0.15s'
                  }}
                >
                  <Folder size={16} color={activeTab === 'materials' ? 'var(--gold)' : 'currentColor'} />
                  {tr.tabMaterials}
                  {resources.length > 0 && (
                    <span style={{
                      background: activeTab === 'materials' ? 'rgba(255,255,255,0.2)' : 'rgba(0,33,71,0.08)',
                      padding: '2px 8px', borderRadius: 100, fontSize: '0.72rem'
                    }}>
                      {resources.length}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('roster')}
                  style={{
                    flex: 1, padding: '0.65rem 1rem', borderRadius: 8, border: 'none',
                    background: activeTab === 'roster' ? 'var(--navy)' : 'transparent',
                    color: activeTab === 'roster' ? '#fff' : 'var(--ink-muted)',
                    fontWeight: 800, fontSize: '0.86rem', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    fontFamily: 'inherit', transition: 'all 0.15s'
                  }}
                >
                  <Users size={16} color={activeTab === 'roster' ? 'var(--gold)' : 'currentColor'} />
                  {tr.tabRoster}
                  {rosterStudents.length > 0 && (
                    <span style={{
                      background: activeTab === 'roster' ? 'rgba(255,255,255,0.2)' : 'rgba(0,33,71,0.08)',
                      padding: '2px 8px', borderRadius: 100, fontSize: '0.72rem'
                    }}>
                      {rosterStudents.length}
                    </span>
                  )}
                </button>
              </div>

              {/* ───────────────────────────────────────────────────────────── */}
              {/* TAB 1: GOOGLE CLASSROOM STREAM & Q&A                           */}
              {/* ───────────────────────────────────────────────────────────── */}
              {activeTab === 'stream' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  {/* Post Composer Box */}
                  <div style={{
                    background: 'var(--white)', border: '1px solid var(--border)',
                    borderRadius: 14, padding: '1.25rem 1.5rem', boxShadow: 'var(--shadow-sm)'
                  }}>
                    {!postComposerOpen ? (
                      <div
                        onClick={() => setPostComposerOpen(true)}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 12, padding: '0.75rem 1rem',
                          background: 'var(--cream)', borderRadius: 10, border: '1px dashed var(--border)',
                          cursor: 'pointer', color: 'var(--ink-muted)', fontSize: '0.88rem'
                        }}
                      >
                        <div style={{
                          width: 34, height: 34, borderRadius: '50%',
                          background: isTeacher ? 'var(--gold)' : 'var(--navy)',
                          color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontWeight: 800, fontSize: '0.85rem'
                        }}>
                          {profile?.full_name?.[0]?.toUpperCase() || (isTeacher ? 'T' : 'S')}
                        </div>
                        <span style={{ flex: 1, fontWeight: 500 }}>
                          {isTeacher ? tr.sharePrompt : tr.studentPrompt}
                        </span>
                        <Send size={16} style={{ color: 'var(--gold)' }} />
                      </div>
                    ) : (
                      <form onSubmit={handleCreatePost}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                          <span style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '0.9rem' }}>
                            {isTeacher ? tr.sharePrompt : tr.studentPrompt}
                          </span>
                          <button
                            type="button"
                            onClick={() => { setPostComposerOpen(false); setPostAttachmentFile(null); }}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)' }}
                          >
                            <X size={18} />
                          </button>
                        </div>

                        <input
                          type="text"
                          value={newPostTitle}
                          onChange={e => setNewPostTitle(e.target.value)}
                          placeholder={tr.placeholderPostTitle}
                          style={{
                            width: '100%', padding: '0.65rem 0.85rem', borderRadius: 8,
                            border: '1px solid var(--border)', marginBottom: 8,
                            boxSizing: 'border-box', fontSize: '0.88rem', outline: 'none', fontFamily: 'inherit'
                          }}
                        />

                        <textarea
                          rows={3}
                          required
                          value={newPostContent}
                          onChange={e => setNewPostContent(e.target.value)}
                          placeholder={tr.placeholderPostContent}
                          style={{
                            width: '100%', padding: '0.75rem 0.85rem', borderRadius: 8,
                            border: '1px solid var(--border)', marginBottom: 12,
                            boxSizing: 'border-box', fontSize: '0.88rem', outline: 'none',
                            fontFamily: 'inherit', resize: 'vertical'
                          }}
                        />

                        {/* File Attachment preview */}
                        {postAttachmentFile && (
                          <div style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            background: 'rgba(196,149,42,0.1)', border: '1px solid rgba(196,149,42,0.25)',
                            borderRadius: 8, padding: '0.5rem 0.85rem', marginBottom: 12, fontSize: '0.82rem'
                          }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--navy)', fontWeight: 700 }}>
                              <Paperclip size={14} color="var(--gold)" />
                              {postAttachmentFile.name} ({(postAttachmentFile.size / 1024).toFixed(0)} KB)
                            </span>
                            <button
                              type="button"
                              onClick={() => setPostAttachmentFile(null)}
                              style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                            >
                              <X size={14} />
                            </button>
                          </div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                          <label style={{
                            display: 'inline-flex', alignItems: 'center', gap: 6,
                            padding: '0.45rem 0.85rem', background: 'var(--cream)',
                            border: '1px solid var(--border)', borderRadius: 7,
                            fontSize: '0.8rem', fontWeight: 600, color: 'var(--navy)', cursor: 'pointer'
                          }}>
                            <Paperclip size={14} color="var(--gold)" />
                            {tr.attachFile}
                            <input
                              type="file"
                              onChange={e => setPostAttachmentFile(e.target.files?.[0] || null)}
                              style={{ display: 'none' }}
                            />
                          </label>

                          <div style={{ display: 'flex', gap: 8 }}>
                            <button
                              type="button"
                              onClick={() => { setPostComposerOpen(false); setPostAttachmentFile(null); }}
                              style={{ padding: '0.5rem 1rem', borderRadius: 7, border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer', fontSize: '0.82rem' }}
                            >
                              {tr.btnCancel}
                            </button>
                            <button
                              type="submit"
                              disabled={posting}
                              style={{
                                display: 'inline-flex', alignItems: 'center', gap: 6,
                                padding: '0.5rem 1.25rem', borderRadius: 7, border: 'none',
                                background: 'var(--gold)', color: '#fff', fontWeight: 700,
                                fontSize: '0.82rem', cursor: posting ? 'not-allowed' : 'pointer'
                              }}
                            >
                              {posting ? tr.btnPosting : tr.btnPost}
                            </button>
                          </div>
                        </div>
                      </form>
                    )}
                  </div>

                  {/* Stream Posts Feed */}
                  {loadingPosts ? (
                    <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--ink-light)' }}>
                      {tr.loadingRooms}
                    </div>
                  ) : posts.length === 0 ? (
                    <div style={{
                      textAlign: 'center', padding: '3.5rem 1.5rem', background: 'var(--white)',
                      borderRadius: 14, border: '1px dashed var(--border)'
                    }}>
                      <MessageSquare size={40} style={{ color: 'var(--ink-light)', opacity: 0.4, marginBottom: 10 }} />
                      <h3 style={{ margin: '0 0 4px', fontSize: '1rem', color: 'var(--navy)' }}>{tr.noPostsTitle}</h3>
                      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--ink-muted)' }}>{tr.noPostsDesc}</p>
                    </div>
                  ) : (
                    posts.map(post => {
                      const postComments = commentsByPost[post.id] || [];
                      const isPostTeacher = post.author_role === 'teacher';
                      return (
                        <div
                          key={post.id}
                          style={{
                            background: 'var(--white)',
                            border: post.is_pinned ? '1.5px solid var(--gold)' : '1px solid var(--border)',
                            borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)',
                            position: 'relative'
                          }}
                        >
                          {/* Pinned pill */}
                          {post.is_pinned && (
                            <div style={{
                              display: 'inline-flex', alignItems: 'center', gap: 5,
                              background: 'rgba(196,149,42,0.12)', color: 'var(--gold-dark)',
                              padding: '2px 8px', borderRadius: 6, fontSize: '0.72rem', fontWeight: 800,
                              marginBottom: 10
                            }}>
                              <Pin size={12} /> {tr.pinnedPost}
                            </div>
                          )}

                          {/* Post Header */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div style={{
                                width: 38, height: 38, borderRadius: '50%',
                                background: isPostTeacher ? 'var(--gold)' : 'rgba(0,33,71,0.08)',
                                color: isPostTeacher ? '#fff' : 'var(--navy)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontWeight: 800, fontSize: '0.9rem'
                              }}>
                                {post.author_name?.[0]?.toUpperCase() || 'U'}
                              </div>
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <strong style={{ fontSize: '0.92rem', color: 'var(--navy)' }}>{post.author_name}</strong>
                                  <span style={{
                                    background: isPostTeacher ? 'rgba(196,149,42,0.15)' : 'rgba(0,33,71,0.06)',
                                    color: isPostTeacher ? 'var(--gold)' : 'var(--ink-muted)',
                                    padding: '1px 6px', borderRadius: 4, fontSize: '0.68rem', fontWeight: 700
                                  }}>
                                    {isPostTeacher ? tr.teacherRole : post.author_role === 'admin' ? 'الإدارة' : tr.studentRole}
                                  </span>
                                </div>
                                <span style={{ fontSize: '0.73rem', color: 'var(--ink-light)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                                  <Clock size={11} /> {formatRelativeTime(post.created_at, language)}
                                </span>
                              </div>
                            </div>

                            {/* Actions (Teacher/Admin) */}
                            {canManage && (
                              <div style={{ display: 'flex', gap: 4 }}>
                                <button
                                  onClick={() => handleTogglePin(post)}
                                  title={post.is_pinned ? tr.btnUnpin : tr.btnPin}
                                  style={{
                                    background: 'none', border: 'none', cursor: 'pointer',
                                    padding: 6, color: post.is_pinned ? 'var(--gold)' : 'var(--ink-light)'
                                  }}
                                >
                                  <Pin size={15} />
                                </button>
                                <button
                                  onClick={() => handleDeletePost(post.id)}
                                  title={tr.btnDeletePost}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6, color: '#ef4444' }}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Post Content */}
                          {post.title && (
                            <h4 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 800, color: 'var(--navy)' }}>
                              {post.title}
                            </h4>
                          )}
                          <p style={{ margin: '0 0 14px', fontSize: '0.88rem', color: 'var(--ink)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                            {post.content}
                          </p>

                          {/* Post Attachment */}
                          {post.attachment_url && (
                            <div style={{
                              marginBottom: 14, background: 'var(--cream)', border: '1px solid var(--border)',
                              borderRadius: 10, padding: '0.85rem 1rem'
                            }}>
                              {post.attachment_type === 'AUDIO' || isAudioUrl(post.attachment_url) ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 700, color: 'var(--navy)' }}>
                                    <Music size={16} color="var(--gold)" />
                                    {post.attachment_name || 'Audio Track'}
                                  </div>
                                  <audio controls style={{ width: '100%', height: 38 }}>
                                    <source src={post.attachment_url} />
                                    Your browser does not support the audio element.
                                  </audio>
                                </div>
                              ) : isImageUrl(post.attachment_url) ? (
                                <div>
                                  <img
                                    src={post.attachment_url}
                                    alt="attachment"
                                    style={{ maxWidth: '100%', maxHeight: 260, borderRadius: 8, display: 'block', marginBottom: 6 }}
                                  />
                                  <a href={post.attachment_url} target="_blank" rel="noreferrer" style={{ fontSize: '0.78rem', color: 'var(--navy)', fontWeight: 700, textDecoration: 'none' }}>
                                    {post.attachment_name || 'View Image'} ↗
                                  </a>
                                </div>
                              ) : (
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <FileText size={18} color="#ef4444" />
                                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--navy)' }}>
                                      {post.attachment_name || 'Document'}
                                    </span>
                                  </div>
                                  <a
                                    href={post.attachment_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    download
                                    style={{
                                      display: 'inline-flex', alignItems: 'center', gap: 5,
                                      padding: '0.4rem 0.85rem', background: 'var(--navy)',
                                      color: '#fff', borderRadius: 6, fontSize: '0.78rem',
                                      fontWeight: 700, textDecoration: 'none'
                                    }}
                                  >
                                    <Download size={13} /> {tr.btnDownload}
                                  </a>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Comments & Q&A Thread */}
                          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 10 }}>
                            {postComments.length > 0 && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
                                {postComments.map(c => {
                                  const isTeacherComment = c.author_role === 'teacher';
                                  return (
                                    <div
                                      key={c.id}
                                      style={{
                                        display: 'flex', gap: 8, alignItems: 'flex-start',
                                        background: isTeacherComment ? 'rgba(196,149,42,0.06)' : 'var(--cream)',
                                        border: isTeacherComment ? '1px solid rgba(196,149,42,0.2)' : '1px solid var(--border)',
                                        borderRadius: 8, padding: '0.65rem 0.85rem'
                                      }}
                                    >
                                      <div style={{
                                        width: 28, height: 28, borderRadius: '50%',
                                        background: isTeacherComment ? 'var(--gold)' : 'var(--navy)',
                                        color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: '0.75rem', fontWeight: 800, flexShrink: 0
                                      }}>
                                        {c.author_name?.[0]?.toUpperCase() || 'U'}
                                      </div>
                                      <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                                          <strong style={{ fontSize: '0.82rem', color: 'var(--navy)' }}>{c.author_name}</strong>
                                          {isTeacherComment && (
                                            <span style={{ background: 'var(--gold)', color: '#fff', padding: '1px 5px', borderRadius: 4, fontSize: '0.65rem', fontWeight: 800 }}>
                                              {tr.teacherRole}
                                            </span>
                                          )}
                                          <span style={{ fontSize: '0.7rem', color: 'var(--ink-light)', marginInlineStart: 'auto' }}>
                                            {formatRelativeTime(c.created_at, language)}
                                          </span>
                                        </div>
                                        <div style={{ fontSize: '0.82rem', color: 'var(--ink)', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                                          {c.content}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* Add Comment Input */}
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                              <input
                                type="text"
                                value={commentInputs[post.id] || ''}
                                onChange={e => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                                onKeyDown={e => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddComment(post.id);
                                  }
                                }}
                                placeholder={tr.addCommentPlaceholder}
                                style={{
                                  flex: 1, padding: '0.55rem 0.85rem', borderRadius: 8,
                                  border: '1px solid var(--border)', fontSize: '0.82rem',
                                  outline: 'none', fontFamily: 'inherit', background: 'var(--cream)'
                                }}
                              />
                              <button
                                onClick={() => handleAddComment(post.id)}
                                disabled={submittingComment[post.id] || !commentInputs[post.id]?.trim()}
                                style={{
                                  display: 'inline-flex', alignItems: 'center', gap: 5,
                                  padding: '0.55rem 1rem', borderRadius: 8, border: 'none',
                                  background: 'var(--navy)', color: '#fff', fontSize: '0.8rem',
                                  fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit'
                                }}
                              >
                                <Send size={13} /> {tr.btnSendComment}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* ───────────────────────────────────────────────────────────── */}
              {/* TAB 2: COURSE MATERIALS & BOOKS                                */}
              {/* ───────────────────────────────────────────────────────────── */}
              {activeTab === 'materials' && (
                <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Folder size={18} style={{ color: 'var(--gold)' }} />
                        {tr.materialsHeader(resources.length)}
                      </h3>
                      <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                        {isStudent ? 'الكتب والملفات الدراسية التي يمكنك تحميلها لدراستها ومراجعتها' : 'مستودع الكتب والملفات المشتركة مع طلاب الفوج'}
                      </p>
                    </div>

                    {canManage && (
                      <button
                        onClick={() => setShowAddResource(true)}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 6,
                          padding: '0.6rem 1.1rem', background: 'var(--gold)', color: '#fff',
                          border: 'none', borderRadius: 8, fontWeight: 700, fontSize: '0.82rem',
                          cursor: 'pointer', fontFamily: 'inherit'
                        }}
                      >
                        <UploadCloud size={16} /> {tr.btnUploadMaterial}
                      </button>
                    )}
                  </div>

                  {resources.length === 0 ? (
                    <div style={{
                      textAlign: 'center', padding: '3.5rem 1rem', color: 'var(--ink-light)',
                      background: 'var(--cream)', borderRadius: 12, border: '1px dashed var(--border)'
                    }}>
                      <FileText size={38} style={{ marginBottom: 8, opacity: 0.3 }} />
                      <p style={{ margin: 0, fontSize: '0.88rem' }}>
                        {canManage ? tr.emptyMaterialsManage : tr.emptyMaterialsView}
                      </p>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '0.9rem' }}>
                      {resources.map(res => {
                        const typeColor = FILE_TYPE_COLORS[res.file_type] || '#64748b';
                        return (
                          <div
                            key={res.id}
                            style={{
                              background: 'var(--cream)', border: '1px solid var(--border)',
                              borderRadius: 12, padding: '1.1rem',
                              display: 'flex', flexDirection: 'column', gap: 10,
                              transition: 'transform 0.15s, box-shadow 0.15s'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              <div style={{
                                width: 44, height: 44, borderRadius: 10, flexShrink: 0,
                                background: `${typeColor}18`, display: 'flex', alignItems: 'center',
                                justifyContent: 'center', color: typeColor, fontWeight: 800, fontSize: '0.75rem'
                              }}>
                                {res.file_type || 'FILE'}
                              </div>
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <h4 style={{ margin: '0 0 3px', color: 'var(--navy)', fontSize: '0.9rem', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {res.title}
                                </h4>
                                <span style={{ fontSize: '0.72rem', color: 'var(--ink-light)' }}>
                                  {res.uploaded_by || tr.instituteFallback} • {new Date(res.created_at).toLocaleDateString(language === 'ar' ? 'ar-DZ' : 'en-US')}
                                </span>
                              </div>
                            </div>

                            {/* Material actions */}
                            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', borderTop: '1px solid var(--border)', paddingTop: 8 }}>
                              {res.file_url && (
                                <a
                                  href={res.file_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  download
                                  style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 5,
                                    padding: '0.4rem 0.85rem', background: 'var(--navy)',
                                    color: '#fff', borderRadius: 6, fontSize: '0.78rem',
                                    fontWeight: 700, textDecoration: 'none'
                                  }}
                                >
                                  <Download size={13} /> {tr.btnDownload}
                                </a>
                              )}

                              {canManage && (
                                <button
                                  onClick={() => handleDeleteResource(res.id)}
                                  title="Delete"
                                  style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: 4 }}
                                >
                                  <Trash2 size={15} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ───────────────────────────────────────────────────────────── */}
              {/* TAB 3: CLASS ROSTER (PRIVACY PROTECTED - NO PHONE/EMAIL)       */}
              {/* ───────────────────────────────────────────────────────────── */}
              {activeTab === 'roster' && (
                <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
                  {/* Privacy Alert */}
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    background: 'rgba(0,33,71,0.05)', border: '1px solid rgba(0,33,71,0.12)',
                    borderRadius: 10, padding: '0.85rem 1rem', marginBottom: '1.5rem',
                    fontSize: '0.8rem', color: 'var(--ink-muted)'
                  }}>
                    <ShieldCheck size={18} color="var(--gold)" style={{ flexShrink: 0 }} />
                    <span>{tr.rosterPrivacyNotice}</span>
                  </div>

                  {/* Teacher Section */}
                  {(() => {
                    const teacher = getRoomTeacher(selectedRoom);
                    const spec = teacher ? (LANG_MAP[teacher.specialization]?.[language] || teacher.specialization || (isRtl ? 'أستاذ اللغات' : 'Instructor')) : null;
                    return (
                      <div style={{ marginBottom: '1.75rem' }}>
                        <h4 style={{ margin: '0 0 0.85rem', color: 'var(--navy)', fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          {tr.teacherRole}
                        </h4>
                        {teacher ? (
                          <div style={{
                            display: 'flex', alignItems: 'center', gap: 12,
                            background: 'var(--cream)', border: '1.5px solid rgba(196,149,42,0.3)',
                            borderRadius: 12, padding: '1rem 1.25rem'
                          }}>
                            <div style={{
                              width: 44, height: 44, borderRadius: '50%',
                              background: 'var(--gold)', color: '#fff',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontWeight: 800, fontSize: '1.1rem'
                            }}>
                              {teacher.full_name?.[0]?.toUpperCase() || 'T'}
                            </div>
                            <div>
                              <strong style={{ fontSize: '0.95rem', color: 'var(--navy)', display: 'block' }}>
                                {teacher.full_name}
                              </strong>
                              <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                                {spec}
                              </span>
                            </div>

                            {/* Student Review Action */}
                            {isStudent && teacher && (
                              <button
                                onClick={() => setReviewModalOpen(true)}
                                style={{
                                  display: 'inline-flex', alignItems: 'center', gap: 6,
                                  padding: '0.45rem 0.95rem', borderRadius: 8,
                                  background: myReview ? 'var(--white)' : 'var(--gold)',
                                  color: myReview ? 'var(--gold)' : '#fff',
                                  border: `1.5px solid ${myReview ? 'var(--gold)' : 'transparent'}`,
                                  fontWeight: 800, fontSize: '0.8rem',
                                  cursor: 'pointer', fontFamily: 'inherit',
                                  boxShadow: '0 2px 8px rgba(196,149,42,0.25)',
                                  [isRtl ? 'marginRight' : 'marginLeft']: 'auto'
                                }}
                              >
                                <Star size={14} fill={myReview ? 'var(--gold)' : '#fff'} />
                                <span>{myReview ? (isRtl ? 'تعديل تقييمي للأستاذ' : 'Edit My Review') : (isRtl ? '★ تقييم الأستاذ' : '★ Review Teacher')}</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <div style={{
                            padding: '1rem 1.25rem', background: 'var(--cream)',
                            borderRadius: 12, border: '1px dashed var(--border)',
                            color: 'var(--ink-light)', fontSize: '0.86rem'
                          }}>
                            {isRtl ? 'لم يتم تعيين أستاذ محاضر لهذا الفوج حالياً' : 'No instructor assigned to this group yet'}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Student Academic Evaluation Report Banner */}
                  {isStudent && myEvaluation && (
                    <div style={{
                      marginBottom: '1.5rem', padding: '1rem 1.25rem',
                      background: 'linear-gradient(135deg, rgba(196,149,42,0.1), rgba(0,33,71,0.05))',
                      border: '1.5px solid rgba(196,149,42,0.4)', borderRadius: 12,
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      flexWrap: 'wrap', gap: 10
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Award size={24} color="var(--gold)" />
                        <div>
                          <strong style={{ fontSize: '0.92rem', color: 'var(--navy)', display: 'block' }}>
                            {isRtl ? 'بطاقة تقريرك الأكاديمي من الأستاذ جاهزة للمعاينة' : 'Your Academic Report Card is Available'}
                          </strong>
                          <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                            {isRtl ? `التقييم العام: ${myEvaluation.overall_rating} من 5 نجوم ★` : `Overall Rating: ${myEvaluation.overall_rating} / 5 stars ★`}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => setEvalReportModalOpen(true)}
                        style={{
                          padding: '0.5rem 1.1rem', borderRadius: 8,
                          background: 'var(--navy)', color: '#fff', border: 'none',
                          fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer',
                          display: 'inline-flex', alignItems: 'center', gap: 6,
                          fontFamily: 'inherit', boxShadow: '0 2px 6px rgba(0,33,71,0.2)'
                        }}
                      >
                        <Award size={14} color="var(--gold)" />
                        <span>{isRtl ? 'عرض بطاقة التقييم' : 'View Report Card'}</span>
                      </button>
                    </div>
                  )}

                  {/* Students Section */}
                  <div>
                    <h4 style={{ margin: '0 0 0.85rem', color: 'var(--navy)', fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      {tr.rosterHeader(rosterStudents.length)}
                    </h4>

                    {loadingRoster ? (
                      <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--ink-light)' }}>
                        {tr.loadingRooms}
                      </div>
                    ) : rosterStudents.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--ink-light)', background: 'var(--cream)', borderRadius: 10 }}>
                        لا يوجد طلاب مسجلون في هذا الفوج حالياً
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.75rem' }}>
                        {rosterStudents.map((st, idx) => (
                          <div
                            key={st.id || idx}
                            style={{
                              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                              background: 'var(--cream)', border: '1px solid var(--border)',
                              borderRadius: 10, padding: '0.85rem 1rem'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div style={{
                                width: 34, height: 34, borderRadius: '50%',
                                background: 'rgba(0,33,71,0.1)', color: 'var(--navy)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontWeight: 800, fontSize: '0.85rem'
                              }}>
                                {st.student_name?.[0]?.toUpperCase() || 'S'}
                              </div>
                              <div>
                                <strong style={{ fontSize: '0.86rem', color: 'var(--navy)' }}>
                                  {st.student_name}
                                </strong>
                              </div>
                            </div>

                            <span style={{
                              background: 'rgba(22,163,74,0.12)', color: '#16a34a',
                              padding: '2px 8px', borderRadius: 100, fontSize: '0.7rem', fontWeight: 700
                            }}>
                              {tr.studentStatusConfirmed}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL: UPLOAD STUDY MATERIAL / BOOK                           */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showAddResource && selectedRoom && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1200,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(3px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }}>
          <div style={{
            background: 'var(--white)', border: '1px solid var(--border)',
            borderRadius: 16, width: '100%', maxWidth: 480, padding: '1.75rem',
            boxShadow: '0 20px 40px rgba(0,0,0,0.2)', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
                {tr.modalUploadTitle}
              </h3>
              <button onClick={() => setShowAddResource(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUploadMaterial}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--navy)', display: 'block', marginBottom: 4 }}>
                    {tr.labelFileTitle}
                  </label>
                  <input
                    type="text"
                    required
                    value={resourceTitle}
                    onChange={e => setResourceTitle(e.target.value)}
                    placeholder={tr.placeholderFileTitle}
                    style={{
                      width: '100%', padding: '0.65rem 0.85rem', borderRadius: 8,
                      border: '1px solid var(--border)', boxSizing: 'border-box', fontSize: '0.88rem'
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--navy)', display: 'block', marginBottom: 4 }}>
                    {tr.labelFileType}
                  </label>
                  <select
                    value={resourceType}
                    onChange={e => setResourceType(e.target.value)}
                    style={{
                      width: '100%', padding: '0.65rem 0.85rem', borderRadius: 8,
                      border: '1px solid var(--border)', boxSizing: 'border-box', fontSize: '0.88rem',
                      background: 'var(--white)'
                    }}
                  >
                    <option value="PDF">PDF — كتاب أو مذكرة دراسية</option>
                    <option value="MP3">MP3 — تسجيل صوتي للاستماع</option>
                    <option value="DOCX">Word DOCX — ملف نصي</option>
                    <option value="PPTX">PowerPoint PPTX — عرض تقديمي</option>
                    <option value="ZIP">ZIP — حزمة ملفات</option>
                    <option value="LINK">رابط خارجي</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--navy)', display: 'block', marginBottom: 4 }}>
                    {tr.labelFileChoose}
                  </label>
                  <input
                    type="file"
                    required
                    onChange={e => setResourceFile(e.target.files?.[0] || null)}
                    style={{
                      width: '100%', padding: '0.65rem', borderRadius: 8,
                      border: '1px solid var(--border)', boxSizing: 'border-box', fontSize: '0.85rem',
                      background: 'var(--cream)'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                  <button
                    type="submit"
                    disabled={uploadingMaterial}
                    style={{
                      flex: 1, padding: '0.65rem', borderRadius: 8,
                      background: 'var(--gold)', color: '#fff', border: 'none',
                      fontWeight: 800, fontSize: '0.85rem', cursor: uploadingMaterial ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {uploadingMaterial ? 'جارٍ رفع الملف...' : 'حفظ ونشر المادة للطلاب'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddResource(false)}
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

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL: CREATE VIRTUAL ROOM (Admin only)                       */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showAddRoom && isAdmin && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1200,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(3px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }}>
          <div style={{
            background: 'var(--white)', border: '1px solid var(--border)',
            borderRadius: 16, width: '100%', maxWidth: 500, padding: '1.75rem',
            boxShadow: '0 20px 40px rgba(0,0,0,0.2)', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
                {tr.modalCreateTitle}
              </h3>
              <button onClick={() => setShowAddRoom(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateRoom}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', display: 'block', marginBottom: 4 }}>
                    {tr.labelAssociatedGroup}
                  </label>
                  <select
                    required
                    value={roomForm.group_id}
                    onChange={e => {
                      const gid = e.target.value;
                      const grp = allGroups.find(g => g.id === gid);
                      const courseTitle = grp?.courses ? (grp.courses['title_' + language] || grp.courses.title_ar || grp.courses.title_en || '') : '';
                      const subjectName = grp?.courses?.course_subjects ? (grp.courses.course_subjects['name_' + language] || grp.courses.course_subjects.name_ar || grp.courses.course_subjects.name_en) : (grp?.courses?.course_categories ? (grp.courses.course_categories['name_' + language] || grp.courses.course_categories.name_ar) : '');
                      const autoTitle = (courseTitle && grp?.group_name) ? `${courseTitle} — ${grp.group_name}` : (grp ? `غرفة ${grp.group_name}` : '');
                      const meetLink = (grp?.location && (grp.location.startsWith('http://') || grp.location.startsWith('https://'))) ? grp.location : '';

                      setRoomForm(prev => ({
                        ...prev,
                        group_id: gid,
                        course_id: grp?.course_id || '',
                        room_title: autoTitle || prev.room_title,
                        meeting_link: meetLink || prev.meeting_link,
                        subject_id: grp?.courses?.subject_id || '',
                        detectedSubject: subjectName || '',
                        level: grp?.courses?.level || 'All Levels'
                      }));
                    }}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--white)' }}
                  >
                    <option value="">{tr.selectGroupPlaceholder}</option>
                    {allGroups.map(g => {
                      const cName = g.courses ? (g.courses['title_' + language] || g.courses.title_ar || g.courses.title_en) : '';
                      return (
                        <option key={g.id} value={g.id}>
                          {cName ? `${cName} — ${g.group_name}` : g.group_name}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', display: 'block', marginBottom: 4 }}>
                    {tr.labelRoomTitle}
                  </label>
                  <input
                    type="text"
                    required
                    value={roomForm.room_title}
                    onChange={e => setRoomForm({ ...roomForm, room_title: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: 8, border: '1px solid var(--border)', boxSizing: 'border-box' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', display: 'block', marginBottom: 4 }}>
                      {tr.labelSubject}
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={roomForm.detectedSubject || tr.notSpecifiedSubject}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', color: 'var(--navy)', fontWeight: 700, boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', display: 'block', marginBottom: 4 }}>
                      {tr.labelLevel}
                    </label>
                    <input
                      type="text"
                      value={roomForm.level}
                      onChange={e => setRoomForm({ ...roomForm, level: e.target.value })}
                      placeholder="A1, B1, C1..."
                      style={{ width: '100%', padding: '0.65rem', borderRadius: 8, border: '1px solid var(--border)', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', display: 'block', marginBottom: 4 }}>
                    {tr.labelMeetingLink}
                  </label>
                  <input
                    type="url"
                    value={roomForm.meeting_link}
                    onChange={e => setRoomForm({ ...roomForm, meeting_link: e.target.value })}
                    placeholder="https://meet.google.com/..."
                    style={{ width: '100%', padding: '0.65rem', borderRadius: 8, border: '1px solid var(--border)', boxSizing: 'border-box', direction: 'ltr' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                  <button
                    type="submit"
                    style={{ flex: 1, padding: '0.65rem', borderRadius: 8, background: 'var(--gold)', color: '#fff', border: 'none', fontWeight: 800, cursor: 'pointer' }}
                  >
                    {tr.btnSubmitCreate}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddRoom(false)}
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

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL: EDIT VIRTUAL ROOM (Teacher / Admin)                    */}
      {/* ───────────────────────────────────────────────────────────── */}
      {showEditRoom && editingRoom && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1200,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(3px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
        }}>
          <div style={{
            background: 'var(--white)', border: '1px solid var(--border)',
            borderRadius: 16, width: '100%', maxWidth: 480, padding: '1.75rem',
            boxShadow: '0 20px 40px rgba(0,0,0,0.2)', direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
                {tr.modalEditTitle}
              </h3>
              <button onClick={() => setShowEditRoom(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditRoom}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', display: 'block', marginBottom: 4 }}>
                    {tr.labelRoomTitle}
                  </label>
                  <input
                    type="text"
                    required
                    value={editingRoom.room_title || ''}
                    onChange={e => setEditingRoom({ ...editingRoom, room_title: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: 8, border: '1px solid var(--border)', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', display: 'block', marginBottom: 4 }}>
                    {tr.labelMeetingLink}
                  </label>
                  <input
                    type="url"
                    value={editingRoom.meeting_link || ''}
                    onChange={e => setEditingRoom({ ...editingRoom, meeting_link: e.target.value })}
                    placeholder="https://meet.google.com/..."
                    style={{ width: '100%', padding: '0.65rem', borderRadius: 8, border: '1px solid var(--border)', boxSizing: 'border-box', direction: 'ltr' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy)', display: 'block', marginBottom: 4 }}>
                    {tr.labelDescription}
                  </label>
                  <textarea
                    rows={2}
                    value={editingRoom.description || ''}
                    onChange={e => setEditingRoom({ ...editingRoom, description: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: 8, border: '1px solid var(--border)', boxSizing: 'border-box', fontFamily: 'inherit' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: '0.5rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                  <button
                    type="submit"
                    style={{ flex: 1, padding: '0.65rem', borderRadius: 8, background: 'var(--gold)', color: '#fff', border: 'none', fontWeight: 800, cursor: 'pointer' }}
                  >
                    {tr.btnSubmitSave}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEditRoom(false)}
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

      {/* Teacher Review Modal (Student reviews Teacher anonymously) */}
      {reviewModalOpen && roomTeacher && selectedRoom && (
        <TeacherReviewModal
          isOpen={reviewModalOpen}
          onClose={() => setReviewModalOpen(false)}
          teacher={roomTeacher}
          group={selectedRoom.course_groups || { id: selectedRoom.group_id, course_id: selectedRoom.course_id }}
          studentId={profile?.linked_student_id || profile?.id}
          existingReview={myReview}
          onSubmitReview={async (payload) => {
            await submitReview(payload);
            setMyReview(payload);
            showToast(isRtl ? 'تم إرسال تقييمك للأستاذ بنجاح ✓' : 'Review submitted successfully ✓');
          }}
        />
      )}

      {/* Student Evaluation Report Modal (Student views their evaluation from teacher) */}
      {evalReportModalOpen && myEvaluation && (
        <StudentEvaluationReportModal
          isOpen={evalReportModalOpen}
          onClose={() => setEvalReportModalOpen(false)}
          evaluation={myEvaluation}
          teacherName={roomTeacher?.full_name}
          groupName={selectedRoom?.course_groups?.group_name}
          courseTitle={selectedRoom?.courses?.title_ar}
        />
      )}
    </div>
  );
}
