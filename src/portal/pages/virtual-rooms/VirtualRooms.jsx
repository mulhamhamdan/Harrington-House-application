import React, { useEffect, useState } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { Video, FileText, Download, Plus, ExternalLink, BookOpen, Layers, X, UploadCloud, Folder, CheckCircle } from 'lucide-react';

const LANG_MAP = { english: 'الإنجليزية', french: 'الفرنسية', german: 'الألمانية', spanish: 'الإسبانية' };
const LANG_COLORS = { english: '#3b82f6', french: '#8b5cf6', german: '#f59e0b', spanish: '#ec4899' };

export default function VirtualRooms() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin' || profile?.role === 'teacher';

  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddRoom, setShowAddRoom] = useState(false);
  const [showAddResource, setShowAddResource] = useState(false);

  // Forms
  const [roomForm, setRoomForm] = useState({
    room_title: 'مجموعة اللغة الإنجليزية المستوى A1',
    language: 'english',
    level: 'A1',
    meeting_link: 'https://meet.google.com/abc-defg-hij',
    description: 'الغرفة الافتراضية الخاصة بطلاب المستوى المبتدئ لمشاركة المواد ورابط المحاضرات المباشرة'
  });

  const [resourceForm, setResourceForm] = useState({
    title: '', file_url: '', file_type: 'PDF'
  });

  async function loadRooms() {
    setLoading(true);
    try {
      const { data, error } = await portalClient.database
        .from('virtual_rooms')
        .select('*, academy_teachers(full_name)')
        .order('created_at', { ascending: false });

      if (!error) {
        setRooms(data || []);
        if (data?.length > 0 && !selectedRoom) {
          setSelectedRoom(data[0]);
        }
      }
    } catch (e) {
      console.warn('Virtual rooms load error:', e);
    } finally {
      setLoading(false);
    }
  }

  async function loadResources(roomId) {
    if (!roomId) return;
    try {
      const { data } = await portalClient.database
        .from('room_resources')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: false });

      setResources(data || []);
    } catch (e) {
      console.warn('Resources load error:', e);
    }
  }

  useEffect(() => {
    loadRooms();
  }, []);

  useEffect(() => {
    if (selectedRoom) {
      loadResources(selectedRoom.id);
    }
  }, [selectedRoom]);

  async function handleCreateRoom(e) {
    e.preventDefault();
    try {
      const payload = {
        room_title: roomForm.room_title,
        language: roomForm.language,
        level: roomForm.level,
        meeting_link: roomForm.meeting_link,
        description: roomForm.description,
        status: 'active'
      };

      const { data, error } = await portalClient.database
        .from('virtual_rooms')
        .insert([payload])
        .select()
        .single();

      if (error) throw error;

      setShowAddRoom(false);
      loadRooms();
      if (data) setSelectedRoom(data);
    } catch (err) {
      alert(err.message || 'خطأ أثناء إنشأ الغرفة الافتراضية');
    }
  }

  async function handleAddResource(e) {
    e.preventDefault();
    if (!selectedRoom) return;
    try {
      const payload = {
        room_id: selectedRoom.id,
        title: resourceForm.title,
        file_url: resourceForm.file_url,
        file_type: resourceForm.file_type,
        uploaded_by: profile?.full_name || 'الأستاذ'
      };

      const { error } = await portalClient.database
        .from('room_resources')
        .insert([payload]);

      if (error) throw error;

      setShowAddResource(false);
      setResourceForm({ title: '', file_url: '', file_type: 'PDF' });
      loadResources(selectedRoom.id);
    } catch (err) {
      alert(err.message || 'خطأ أثناء إضافة الملف');
    }
  }

  return (
    <div style={{ padding: '2rem', direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            الغرف الافتراضية ومخزن الحقائب التعليمية
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.88rem' }}>
            منصة الفصول الافتراضية، الروابط المباشرة، وتنزيل كتب وملفات الدورات
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setShowAddRoom(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--gold)', border: 'none', borderRadius: 10,
              color: 'var(--white)', fontWeight: 700, fontSize: '0.875rem',
              padding: '0.65rem 1.25rem', cursor: 'pointer', fontFamily: 'inherit', boxShadow: 'var(--shadow-sm)'
            }}
          >
            <Plus size={16} /> إنشاء غرفة جديدة
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2.5fr', gap: '1.5rem', alignItems: 'start' }}>
        {/* Left Column: Rooms Directory */}
        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
          <h3 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            قائمة الغرف المتاحة ({rooms.length})
          </h3>

          {rooms.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--ink-light)', fontSize: '0.85rem' }}>
              لا توجد غرف افتراضية مسجلة
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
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
                      border: `1px solid ${isSel ? 'var(--navy)' : 'var(--border)'}`,
                      borderRadius: 10, padding: '0.85rem 1rem', cursor: 'pointer',
                      transition: 'all 0.15s'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <h4 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 700 }}>{r.room_title}</h4>
                      <span style={{ fontSize: '0.7rem', fontWeight: 800, background: isSel ? 'var(--gold)' : `${langColor}20`, color: isSel ? '#fff' : langColor, padding: '1px 6px', borderRadius: 4 }}>
                        {r.level}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.75rem', opacity: 0.7 }}>
                      {LANG_MAP[r.language] || r.language}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Selected Room Vault & Direct Link */}
        {selectedRoom ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Room Banner */}
            <div style={{ background: 'var(--navy)', color: '#fff', borderRadius: 14, padding: '1.75rem', boxShadow: 'var(--shadow-sm)', position: 'relative', overflow: 'hidden' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <span style={{ background: 'var(--gold)', color: '#fff', padding: '3px 10px', borderRadius: 100, fontSize: '0.78rem', fontWeight: 700 }}>
                    {selectedRoom.level} — {LANG_MAP[selectedRoom.language]}
                  </span>
                  <h2 style={{ margin: '10px 0 6px', fontSize: '1.35rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>
                    {selectedRoom.room_title}
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(255,255,255,0.7)', maxWidth: 600 }}>
                    {selectedRoom.description || 'فصل تعليمي افتراضي تفاعلي للمناقشات وتبادل الكتب والملفات الدراسية'}
                  </p>
                </div>

                {selectedRoom.meeting_link && (
                  <a
                    href={selectedRoom.meeting_link}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 8,
                      background: '#22c55e', color: '#fff', textDecoration: 'none',
                      padding: '0.75rem 1.5rem', borderRadius: 10, fontWeight: 800,
                      fontSize: '0.9rem', boxShadow: '0 4px 12px rgba(34,197,94,0.3)'
                    }}
                  >
                    <Video size={18} /> انضمام للبث المباشر (Google Meet) <ExternalLink size={14} />
                  </a>
                )}
              </div>
            </div>

            {/* Resource Files Table */}
            <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Folder size={18} style={{ color: 'var(--gold)' }} /> كتب ومذكرات الغرفة ({resources.length})
                </h3>

                {isAdmin && (
                  <button
                    onClick={() => setShowAddResource(true)}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.55rem 1.1rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--navy)', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'inherit' }}
                  >
                    <UploadCloud size={15} /> رفع مذكرة جديدة
                  </button>
                )}
              </div>

              {resources.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--ink-light)', background: 'var(--cream)', borderRadius: 10, border: '1px border var(--border)' }}>
                  <FileText size={36} style={{ marginBottom: 8, opacity: 0.3 }} />
                  <p style={{ margin: 0 }}>لا توجد ملفات مرفوعة لهذه الغرفة بعد</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {resources.map(res => (
                    <div key={res.id} style={{ background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 10, padding: '0.85rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 38, height: 38, borderRadius: 8, background: 'rgba(196,149,42,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gold)', fontWeight: 800, fontSize: '0.75rem' }}>
                          {res.file_type || 'FILE'}
                        </div>
                        <div>
                          <h4 style={{ margin: 0, color: 'var(--navy)', fontSize: '0.9rem', fontWeight: 700 }}>{res.title}</h4>
                          <span style={{ fontSize: '0.75rem', color: 'var(--ink-light)' }}>تم الرفع بواسطة: {res.uploaded_by || 'المعهد'}</span>
                        </div>
                      </div>

                      <a
                        href={res.file_url}
                        target="_blank"
                        rel="noreferrer"
                        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.45rem 1rem', background: 'var(--gold)', color: '#fff', borderRadius: 8, textDecoration: 'none', fontWeight: 700, fontSize: '0.8rem' }}
                      >
                        <Download size={14} /> تنزيل
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>
            اختر غرفة لمشاهدة التفاصيل والموارد
          </div>
        )}
      </div>

      {/* MODAL: ADD ROOM */}
      {showAddRoom && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,19,38,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 500, padding: '1.5rem', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.1rem', fontWeight: 800 }}>إنشاء غرفة افتراضية جديدة</h3>
              <button onClick={() => setShowAddRoom(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleCreateRoom} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>عنوان الغرفة</label>
                <input type="text" required value={roomForm.room_title} onChange={e => setRoomForm({ ...roomForm, room_title: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>اللغة</label>
                  <select value={roomForm.language} onChange={e => setRoomForm({ ...roomForm, language: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)' }}>
                    <option value="english">الإنجليزية</option>
                    <option value="french">الفرنسية</option>
                    <option value="german">الألمانية</option>
                    <option value="spanish">الإسبانية</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>المستوى</label>
                  <select value={roomForm.level} onChange={e => setRoomForm({ ...roomForm, level: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)' }}>
                    {['A1','A2','B1','B2','C1','C2'].map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>رابط البث المباشر (Google Meet / Zoom)</label>
                <input type="url" value={roomForm.meeting_link} onChange={e => setRoomForm({ ...roomForm, meeting_link: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box', direction: 'ltr' }} />
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: '1rem' }}>
                <button type="submit" style={{ flex: 1, padding: '0.75rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>تأكيد إنشاء الغرفة</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD RESOURCE */}
      {showAddResource && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,19,38,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 500, padding: '1.5rem', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.1rem', fontWeight: 800 }}>إضافة مذكرة / كتاب تعليمي</h3>
              <button onClick={() => setShowAddResource(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleAddResource} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>عنوان المذكرة / الكتاب *</label>
                <input type="text" required placeholder="مثال: كتاب القواعد والتراكيب - المستوى A1" value={resourceForm.title} onChange={e => setResourceForm({ ...resourceForm, title: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>رابط الملف / التنزيل (URL) *</label>
                <input type="url" required placeholder="https://example.com/books/a1-grammar.pdf" value={resourceForm.file_url} onChange={e => setResourceForm({ ...resourceForm, file_url: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box', direction: 'ltr' }} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>نوع الملف</label>
                <select value={resourceForm.file_type} onChange={e => setResourceForm({ ...resourceForm, file_type: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)' }}>
                  <option value="PDF">PDF</option>
                  <option value="DOCX">Word DOCX</option>
                  <option value="MP3">صوتي MP3</option>
                  <option value="ZIP">أرشيف ZIP</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: '1rem' }}>
                <button type="submit" style={{ flex: 1, padding: '0.75rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>حفظ المذكرة في الغرفة</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
