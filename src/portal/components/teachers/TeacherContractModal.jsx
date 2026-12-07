import React, { useState } from 'react';
import {
  FileText, Printer, X, CheckCircle, ShieldCheck, Download,
  Settings, Globe, Calendar, User, Building, QrCode,
  Save, Loader2, Sparkles, Plus, Trash2, ArrowUp, ArrowDown,
  RotateCcw, AlertTriangle, CheckCircle2, ChevronRight, Edit3,
  BadgeAlert, BookOpen, Clock, DollarSign, Award, Layers
} from 'lucide-react';
import { portalClient } from '../../../lib/portalClient';
import { useToast } from '../../../context/ToastContext';
import {
  DEFAULT_CONTRACT_CLAUSES,
  CONTRACT_UI_TEXT,
  interpolateContractText
} from '../../constants/teacherContractTemplates';
import { sanitizePhoneInput } from '../../../utils/phoneInput';

export default function TeacherContractModal({
  teacher,
  existingContract = null,
  onClose,
  onContractSaved
}) {
  if (!teacher) return null;

  const { showToast } = useToast();

  // Selected language: 'ar', 'en', 'fr'
  const [contractLang, setContractLang] = useState(existingContract?.language || 'ar');
  const [activeTab, setActiveTab] = useState('preview'); // 'preview' | 'edit' | 'meta'
  const [saving, setSaving] = useState(false);
  const [savedContract, setSavedContract] = useState(existingContract);

  // Auto-generate serial contract number if not existing
  const initialContractNumber = existingContract?.contract_number ||
    `HH-CTR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  // Dates defaults: today and 1 year later
  const todayStr = new Date().toISOString().split('T')[0];
  const nextYearStr = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  // Metadata form state
  const [meta, setMeta] = useState({
    contract_number: initialContractNumber,
    teacher_name: existingContract?.teacher_name || teacher.full_name || '',
    teacher_name_en: existingContract?.teacher_name_en || teacher.full_name || '',
    national_id: existingContract?.national_id || teacher.id_card_key || '',
    phone: existingContract?.phone || teacher.phone || '',
    email: existingContract?.email || teacher.email || '',
    specialization: existingContract?.specialization || teacher.specialization || 'English Language',
    hourly_rate: existingContract?.hourly_rate ?? (teacher.hourly_rate || 1500),
    weekly_hours: existingContract?.weekly_hours || 12,
    contract_type: existingContract?.contract_type || 'part_time',
    probation_months: existingContract?.probation_months ?? 3,
    start_date: existingContract?.start_date || todayStr,
    end_date: existingContract?.end_date || nextYearStr,
    issue_date: existingContract?.issue_date || todayStr,
    status: existingContract?.status || 'signed',
    notes: existingContract?.notes || ''
  });

  // Clauses state: initialize from existing contract custom_clauses, or deep clone default clauses
  const [clauses, setClauses] = useState(() => {
    if (existingContract?.custom_clauses && Array.isArray(existingContract.custom_clauses) && existingContract.custom_clauses.length > 0) {
      return existingContract.custom_clauses;
    }
    return JSON.parse(JSON.stringify(DEFAULT_CONTRACT_CLAUSES));
  });

  // UI Strings for currently selected language
  const t = CONTRACT_UI_TEXT[contractLang] || CONTRACT_UI_TEXT.ar;
  const isRtl = contractLang === 'ar';

  // Helper to extract text for current language or fallback
  const getLangText = (objOrStr) => {
    if (!objOrStr) return '';
    if (typeof objOrStr === 'string') return objOrStr;
    return objOrStr[contractLang] || objOrStr.ar || objOrStr.en || objOrStr.fr || '';
  };

  // Interpolation variables
  const templateVars = {
    teacher_name: meta.teacher_name,
    hourly_rate: Number(meta.hourly_rate).toLocaleString(),
    weekly_hours: meta.weekly_hours,
    probation_months: meta.probation_months,
    start_date: meta.start_date,
    end_date: meta.end_date,
    specialization: meta.specialization
  };

  // Verification URL for QR code
  const verificationUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/verify/contract/${meta.contract_number}`
    : `https://theharrington.org/verify/contract/${meta.contract_number}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(verificationUrl)}`;

  // Handle printing using an isolated print iframe for flawless multi-page rendering
  const handlePrint = () => {
    const originalTitle = document.title;
    const safeName = (meta.teacher_name_en || meta.teacher_name || 'Teacher').replace(/[^a-zA-Z0-9 ]/g, '').trim();
    const printDocTitle = `Harrington-House-Contract-${safeName}-${meta.contract_number}`;
    document.title = printDocTitle;

    const contractElem = document.getElementById('printable-teacher-contract');
    if (!contractElem) {
      window.print();
      return;
    }

    try {
      // Remove any existing print iframe
      const oldIframe = document.getElementById('contract-print-iframe');
      if (oldIframe) {
        oldIframe.remove();
      }

      // Create isolated hidden iframe
      const iframe = document.createElement('iframe');
      iframe.id = 'contract-print-iframe';
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.style.visibility = 'hidden';
      iframe.style.zIndex = '-9999';
      document.body.appendChild(iframe);

      const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
      iframeDoc.open();
      iframeDoc.write(`<!DOCTYPE html>
<html lang="${contractLang}" dir="${isRtl ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8" />
  <title>${printDocTitle}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Playfair+Display:wght@700;900&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm 15mm 15mm 15mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff !important;
      color: #0a2540 !important;
      font-family: ${isRtl ? "'Cairo', 'Segoe UI', Arial, sans-serif" : "'Inter', 'Segoe UI', Arial, sans-serif"};
      line-height: 1.6;
      font-size: 13px;
      width: 100%;
      height: auto;
      overflow: visible;
    }
    .printable-contract-container {
      width: 100% !important;
      max-width: 100% !important;
      min-height: auto !important;
      background: #ffffff !important;
      padding: 8mm 10mm !important;
      border: 8px double #0a2540 !important;
      position: relative !important;
      box-shadow: none !important;
      margin: 0 auto !important;
    }
    .no-print {
      display: none !important;
    }
    h1, h2, h3, h4 {
      font-family: var(--font-display, "Playfair Display", 'Cairo', serif);
    }
    .clause-item {
      page-break-inside: avoid;
      break-inside: avoid;
      margin-bottom: 1.15rem;
      padding-bottom: 0.85rem;
      border-bottom: 1px solid #f1f5f9;
    }
    .signatures-section {
      page-break-inside: avoid;
      break-inside: avoid;
      margin-top: 1.5rem;
      padding-top: 1.25rem;
      border-top: 2px solid #0a2540;
    }
    .parties-section {
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .preamble-section {
      page-break-inside: avoid;
      break-inside: avoid;
    }
    img {
      max-width: 100%;
    }
  </style>
</head>
<body>
  ${contractElem.outerHTML}
</body>
</html>`);
      iframeDoc.close();

      setTimeout(() => {
        try {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
        } catch (err) {
          console.warn('Iframe print failed, fallback to window.print():', err);
          document.body.classList.add('contract-printing');
          document.documentElement.classList.add('contract-printing');
          window.print();
          setTimeout(() => {
            document.body.classList.remove('contract-printing');
            document.documentElement.classList.remove('contract-printing');
          }, 2000);
        } finally {
          setTimeout(() => {
            document.title = originalTitle;
          }, 2000);
        }
      }, 350);
    } catch (e) {
      console.warn('Print exception, fallback to window.print():', e);
      document.body.classList.add('contract-printing');
      document.documentElement.classList.add('contract-printing');
      window.print();
      setTimeout(() => {
        document.title = originalTitle;
        document.body.classList.remove('contract-printing');
        document.documentElement.classList.remove('contract-printing');
      }, 2000);
    }
  };

  // Add a new custom clause
  const handleAddClause = () => {
    const newId = `custom_clause_${Date.now()}`;
    const newClause = {
      id: newId,
      category: 'custom',
      isDefault: false,
      title: {
        ar: `البند ${clauses.length + 1}: شروط وتفاهمات إضافية خاصة`,
        en: `Article ${clauses.length + 1}: Supplementary Specific Provisions`,
        fr: `Article ${clauses.length + 1} : Dispositions Particulières Complémentaires`
      },
      content: {
        ar: `يتفق الطرفان على الالتزام بالشروط الإضافية الآتية:\n1. التزام الطرف الثاني بتقديم الدعم الأكاديمي والأنشطة الإضافية عند الطلب.\n2. التزام الطرف الأول بتوفير التسهيلات اللوجستية المتفق عليها.`,
        en: `Both parties agree to adhere to the following supplementary provisions:\n1. The Second Party undertakes to provide academic support and extracurricular workshops upon request.\n2. The First Party undertakes to provide the requisite logistical facilitation.`,
        fr: `Les deux parties conviennent de respecter les dispositions complémentaires suivantes :\n1. La Seconde Partie s'engage à dispenser un soutien pédagogique lors des ateliers programmés.\n2. La Première Partie assure les facilités logistiques convenues.`
      }
    };
    setClauses(prev => [...prev, newClause]);
    showToast(t.toasts.clauseAdded, 'success');
    setActiveTab('edit');
  };

  // Update clause title
  const handleClauseTitleChange = (id, newTitle) => {
    setClauses(prev => prev.map(c => {
      if (c.id !== id) return c;
      const titleObj = typeof c.title === 'object' ? { ...c.title } : { ar: c.title, en: c.title, fr: c.title };
      titleObj[contractLang] = newTitle;
      return { ...c, title: titleObj };
    }));
  };

  // Update clause content
  const handleClauseContentChange = (id, newContent) => {
    setClauses(prev => prev.map(c => {
      if (c.id !== id) return c;
      const contentObj = typeof c.content === 'object' ? { ...c.content } : { ar: c.content, en: c.content, fr: c.content };
      contentObj[contractLang] = newContent;
      return { ...c, content: contentObj };
    }));
  };

  // Delete clause
  const handleDeleteClause = (id) => {
    setClauses(prev => prev.filter(c => c.id !== id));
    showToast(t.toasts.clauseDeleted, 'info');
  };

  // Move clause up / down
  const handleMoveClause = (index, direction) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= clauses.length) return;
    setClauses(prev => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = temp;
      return copy;
    });
  };

  // Reset to default templates
  const handleResetClauses = () => {
    if (window.confirm(t.toasts.resetConfirm)) {
      setClauses(JSON.parse(JSON.stringify(DEFAULT_CONTRACT_CLAUSES)));
      showToast('تمت استعادة البنود النموذجية الافتراضية بنجاح', 'info');
    }
  };

  // Save Contract to database
  const handleSaveContract = async () => {
    setSaving(true);
    try {
      const payload = {
        contract_number: meta.contract_number.trim(),
        teacher_id: teacher.id || null,
        teacher_name: meta.teacher_name.trim(),
        teacher_name_en: meta.teacher_name_en.trim() || meta.teacher_name.trim(),
        national_id: meta.national_id.trim() || null,
        phone: meta.phone.trim() || null,
        email: meta.email.trim() || null,
        specialization: meta.specialization.trim() || null,
        hourly_rate: parseFloat(meta.hourly_rate) || 0,
        contract_type: meta.contract_type,
        status: meta.status,
        language: contractLang,
        start_date: meta.start_date || null,
        end_date: meta.end_date || null,
        probation_months: parseInt(meta.probation_months, 10) || 3,
        weekly_hours: parseInt(meta.weekly_hours, 10) || 12,
        custom_clauses: clauses,
        notes: meta.notes.trim() || null,
        updated_at: new Date().toISOString()
      };

      if (savedContract?.id) {
        // Update
        const { data, error } = await portalClient.database
          .from('teacher_contracts')
          .update(payload)
          .eq('id', savedContract.id)
          .select()
          .single();
        if (error) throw error;
        setSavedContract(data);
        showToast(t.toasts.savedSuccess, 'success');
        if (onContractSaved) onContractSaved(data);
      } else {
        // Insert
        const { data, error } = await portalClient.database
          .from('teacher_contracts')
          .insert([payload])
          .select()
          .single();
        if (error) throw error;
        setSavedContract(data);
        showToast(t.toasts.savedSuccess, 'success');
        if (onContractSaved) onContractSaved(data);
      }
    } catch (err) {
      console.error('Contract save error:', err);
      showToast(err.message || t.toasts.saveError, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="contract-modal-backdrop" style={{
      position: 'fixed', inset: 0, zIndex: 1400,
      background: 'rgba(0, 19, 38, 0.78)', backdropFilter: 'blur(6px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '1rem', overflowY: 'auto'
    }}>
      <div className="contract-modal-card" style={{
        background: '#ffffff', borderRadius: 16, width: '100%', maxWidth: 1120,
        boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.55)', overflow: 'hidden', position: 'relative',
        maxHeight: '95vh', display: 'flex', flexDirection: 'column'
      }}>

        {/* ── Top Control Bar (Hidden on Print) ── */}
        <div className="no-print" style={{
          background: 'var(--navy, #001326)', padding: '0.85rem 1.5rem',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          color: '#fff', borderBottom: '2px solid var(--gold, #C4952A)', flexWrap: 'wrap', gap: 12
        }}>
          {/* Left branding */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 38, height: 38, borderRadius: 9, background: 'rgba(196,149,42,0.18)',
              border: '1px solid var(--gold, #C4952A)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--gold, #C4952A)'
            }}>
              <ShieldCheck size={22} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <strong style={{ fontSize: '1.02rem', color: '#fff', fontFamily: 'var(--font-display, "Playfair Display", serif)' }}>
                  {t.modalTitle}
                </strong>
                <span style={{
                  fontSize: '0.7rem', padding: '2px 8px', borderRadius: 100,
                  background: savedContract ? 'rgba(34,197,94,0.2)' : 'rgba(234,179,8,0.2)',
                  color: savedContract ? '#4ade80' : '#facc15', border: '1px solid currentColor', fontWeight: 700
                }}>
                  {savedContract ? t.badgeRegistered : t.badgeDraft}
                </span>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--gold, #C4952A)' }}>
                {t.modalSubtitle} &bull; {meta.contract_number}
              </div>
            </div>
          </div>

          {/* Center Tabs */}
          <div style={{ display: 'inline-flex', background: 'rgba(255,255,255,0.08)', borderRadius: 9, padding: 3, gap: 4 }}>
            <button
              onClick={() => setActiveTab('preview')}
              style={{
                border: 'none', padding: '5px 12px', borderRadius: 7,
                background: activeTab === 'preview' ? 'var(--gold, #C4952A)' : 'transparent',
                color: activeTab === 'preview' ? '#fff' : 'rgba(255,255,255,0.75)',
                fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                display: 'inline-flex', alignItems: 'center', gap: 5
              }}
            >
              <FileText size={14} /> {t.tabPreview}
            </button>
            <button
              onClick={() => setActiveTab('edit')}
              style={{
                border: 'none', padding: '5px 12px', borderRadius: 7,
                background: activeTab === 'edit' ? 'var(--gold, #C4952A)' : 'transparent',
                color: activeTab === 'edit' ? '#fff' : 'rgba(255,255,255,0.75)',
                fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                display: 'inline-flex', alignItems: 'center', gap: 5
              }}
            >
              <Edit3 size={14} /> {t.tabEdit} ({clauses.length})
            </button>
            <button
              onClick={() => setActiveTab('meta')}
              style={{
                border: 'none', padding: '5px 12px', borderRadius: 7,
                background: activeTab === 'meta' ? 'var(--gold, #C4952A)' : 'transparent',
                color: activeTab === 'meta' ? '#fff' : 'rgba(255,255,255,0.75)',
                fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                display: 'inline-flex', alignItems: 'center', gap: 5
              }}
            >
              <Settings size={14} /> {t.tabMeta}
            </button>
          </div>

          {/* Right Language Selector & Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {/* 3 Languages Switcher */}
            <div style={{ display: 'inline-flex', background: 'rgba(255,255,255,0.1)', borderRadius: 8, padding: 3 }}>
              {[
                { id: 'ar', label: '🇩🇿 العربية' },
                { id: 'en', label: '🇬🇧 English' },
                { id: 'fr', label: '🇫🇷 Français' },
              ].map(lang => (
                <button
                  key={lang.id}
                  onClick={() => setContractLang(lang.id)}
                  style={{
                    border: 'none', padding: '4px 9px', borderRadius: 6,
                    background: contractLang === lang.id ? 'var(--gold, #C4952A)' : 'transparent',
                    color: contractLang === lang.id ? '#fff' : 'rgba(255,255,255,0.75)',
                    fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit'
                  }}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            {/* Save Button */}
            <button
              onClick={handleSaveContract}
              disabled={saving}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '0.45rem 1rem', borderRadius: 8,
                background: '#16a34a', color: '#fff', border: 'none',
                fontSize: '0.78rem', fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit', boxShadow: '0 2px 4px rgba(0,0,0,0.15)'
              }}
            >
              {saving ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
              {savedContract ? 'تحديث وحفظ' : t.actions.save}
            </button>

            {/* Print Button */}
            <button
              onClick={handlePrint}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '0.45rem 1.15rem', borderRadius: 8,
                background: 'var(--gold, #C4952A)', color: '#fff', border: 'none',
                fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(196,149,42,0.3)', fontFamily: 'inherit'
              }}
            >
              <Printer size={15} /> {t.actions.print}
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              style={{
                background: 'rgba(255,255,255,0.12)', border: 'none',
                color: '#fff', width: 32, height: 32, borderRadius: 8,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* ── SUB-VIEW 2: EDIT CLAUSES (Interactive Customizer Form) ── */}
        {activeTab === 'edit' && (
          <div className="no-print" style={{
            flex: 1, overflowY: 'auto', padding: '1.5rem', background: '#f8fafc',
            direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left',
            fontFamily: "'Cairo', 'Segoe UI', sans-serif"
          }}>
            {/* Action Bar inside customizer */}
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              background: '#ffffff', padding: '1rem 1.25rem', borderRadius: 12,
              border: '1px solid #e2e8f0', marginBottom: '1.25rem', boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              flexWrap: 'wrap', gap: 10
            }}>
              <div>
                <h3 style={{ margin: 0, color: 'var(--navy, #001326)', fontSize: '1rem', fontWeight: 800 }}>
                  {t.tabEdit} — ({clauses.length} {isRtl ? 'بنود معتمدة' : 'Clauses'})
                </h3>
                <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.78rem' }}>
                  {isRtl
                    ? 'يمكنك تعديل أي بند مباشرة، تغيير الصياغة، أو إضافة بنود وشروط جزائية مخصصة، وإعادة ترتيبها بحرية.'
                    : 'You can directly edit any clause, modify phrasing, add penalty conditions, or reorder clauses.'}
                </p>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  onClick={handleAddClause}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '0.5rem 1rem', borderRadius: 8,
                    background: 'var(--navy, #001326)', color: 'var(--gold, #C4952A)',
                    border: '1px solid var(--gold, #C4952A)', fontSize: '0.8rem', fontWeight: 700,
                    cursor: 'pointer', fontFamily: 'inherit'
                  }}
                >
                  <Plus size={15} /> {t.actions.addClause}
                </button>

                <button
                  onClick={handleResetClauses}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '0.5rem 0.9rem', borderRadius: 8,
                    background: '#ffffff', color: '#ef4444',
                    border: '1px solid #fca5a5', fontSize: '0.78rem', fontWeight: 600,
                    cursor: 'pointer', fontFamily: 'inherit'
                  }}
                >
                  <RotateCcw size={14} /> {t.actions.resetClauses}
                </button>
              </div>
            </div>

            {/* List of Clauses Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {clauses.map((clause, idx) => {
                const titleVal = getLangText(clause.title);
                const contentVal = getLangText(clause.content);
                const categoryLabel = t.clauseForm.categories[clause.category] || clause.category;

                const isPenalties = clause.category === 'retention_penalties';

                return (
                  <div
                    key={clause.id || idx}
                    style={{
                      background: '#ffffff', border: isPenalties ? '1.5px solid #f59e0b' : '1px solid #e2e8f0',
                      borderRadius: 12, padding: '1.25rem',
                      boxShadow: isPenalties ? '0 4px 12px rgba(245, 158, 11, 0.08)' : '0 1px 3px rgba(0,0,0,0.04)',
                      transition: 'border-color 0.2s'
                    }}
                  >
                    {/* Clause Header */}
                    <div style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      marginBottom: '0.85rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.65rem',
                      flexWrap: 'wrap', gap: 8
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{
                          background: isPenalties ? '#fef3c7' : 'rgba(0,19,38,0.06)',
                          color: isPenalties ? '#b45309' : 'var(--navy, #001326)',
                          fontSize: '0.72rem', fontWeight: 800, padding: '3px 8px', borderRadius: 6
                        }}>
                          {isRtl ? `البند ${idx + 1}` : `Article ${idx + 1}`}
                        </span>

                        <span style={{
                          fontSize: '0.72rem', fontWeight: 700, padding: '3px 8px', borderRadius: 6,
                          background: '#f1f5f9', color: '#475569'
                        }}>
                          🏷️ {categoryLabel}
                        </span>

                        {isPenalties && (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            fontSize: '0.7rem', fontWeight: 800, color: '#d97706',
                            background: '#fffbeb', padding: '2px 8px', borderRadius: 100, border: '1px solid #fde68a'
                          }}>
                            <BadgeAlert size={12} /> {isRtl ? 'بند الغرامات والمسؤولية' : 'Penalty & Retention Clause'}
                          </span>
                        )}
                      </div>

                      {/* Reorder & Delete controls */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <button
                          type="button"
                          onClick={() => handleMoveClause(idx, 'up')}
                          disabled={idx === 0}
                          title={t.actions.moveUp}
                          style={{
                            background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 6,
                            width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: idx === 0 ? 'not-allowed' : 'pointer', opacity: idx === 0 ? 0.35 : 1
                          }}
                        >
                          <ArrowUp size={13} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleMoveClause(idx, 'down')}
                          disabled={idx === clauses.length - 1}
                          title={t.actions.moveDown}
                          style={{
                            background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 6,
                            width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: idx === clauses.length - 1 ? 'not-allowed' : 'pointer', opacity: idx === clauses.length - 1 ? 0.35 : 1
                          }}
                        >
                          <ArrowDown size={13} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteClause(clause.id)}
                          title={t.actions.deleteClause}
                          style={{
                            background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6,
                            width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: 'pointer', color: '#ef4444'
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    {/* Title Input */}
                    <div style={{ marginBottom: '0.75rem' }}>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                        {t.clauseForm.titleLabel} ({contractLang.toUpperCase()})
                      </label>
                      <input
                        type="text"
                        value={titleVal}
                        onChange={(e) => handleClauseTitleChange(clause.id, e.target.value)}
                        style={{
                          width: '100%', boxSizing: 'border-box', padding: '0.55rem 0.75rem',
                          borderRadius: 7, border: '1px solid #cbd5e1', fontSize: '0.85rem', fontWeight: 700,
                          color: 'var(--navy, #001326)', background: '#fff', outline: 'none'
                        }}
                      />
                    </div>

                    {/* Content Textarea */}
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                        {t.clauseForm.contentLabel} ({contractLang.toUpperCase()})
                      </label>
                      <textarea
                        rows={isPenalties ? 8 : 6}
                        value={contentVal}
                        onChange={(e) => handleClauseContentChange(clause.id, e.target.value)}
                        style={{
                          width: '100%', boxSizing: 'border-box', padding: '0.65rem 0.75rem',
                          borderRadius: 7, border: '1px solid #cbd5e1', fontSize: '0.82rem',
                          color: '#1e293b', background: '#fff', outline: 'none', lineHeight: 1.6,
                          fontFamily: 'inherit', resize: 'vertical'
                        }}
                      />
                    </div>

                    {/* Quick variables helper tags */}
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6, alignItems: 'center' }}>
                      <span style={{ fontSize: '0.68rem', color: '#64748b' }}>
                        {isRtl ? 'المتغيرات المتاحة:' : 'Placeholders:'}
                      </span>
                      {['{{hourly_rate}}', '{{probation_months}}', '{{start_date}}', '{{end_date}}', '{{weekly_hours}}', '{{teacher_name}}'].map(tag => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => handleClauseContentChange(clause.id, `${contentVal} ${tag}`)}
                          style={{
                            background: '#f1f5f9', border: '1px dashed #cbd5e1', borderRadius: 4,
                            padding: '1px 6px', fontSize: '0.68rem', color: '#475569', cursor: 'pointer'
                          }}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── SUB-VIEW 3: METADATA & PARTIES DETAILS ── */}
        {activeTab === 'meta' && (
          <div className="no-print" style={{
            flex: 1, overflowY: 'auto', padding: '1.5rem', background: '#f8fafc',
            direction: isRtl ? 'rtl' : 'ltr', textAlign: isRtl ? 'right' : 'left',
            fontFamily: "'Cairo', 'Segoe UI', sans-serif"
          }}>
            <div style={{
              background: '#ffffff', borderRadius: 12, padding: '1.5rem',
              border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
            }}>
              <h3 style={{ margin: '0 0 1.25rem', color: 'var(--navy, #001326)', fontSize: '1.05rem', fontWeight: 800 }}>
                {t.tabMeta}
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', color: '#334155', marginBottom: 4 }}>
                    {t.metaFields.contractNumber} *
                  </label>
                  <input
                    type="text"
                    value={meta.contract_number}
                    onChange={e => setMeta({ ...meta, contract_number: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', color: '#334155', marginBottom: 4 }}>
                    {t.metaFields.teacherName} *
                  </label>
                  <input
                    type="text"
                    value={meta.teacher_name}
                    onChange={e => setMeta({ ...meta, teacher_name: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', color: '#334155', marginBottom: 4 }}>
                    {t.metaFields.teacherNameEn}
                  </label>
                  <input
                    type="text"
                    value={meta.teacher_name_en}
                    onChange={e => setMeta({ ...meta, teacher_name_en: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid #cbd5e1', boxSizing: 'border-box', direction: 'ltr' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', color: '#334155', marginBottom: 4 }}>
                    {t.metaFields.nationalId}
                  </label>
                  <input
                    type="text"
                    value={meta.national_id}
                    onChange={e => setMeta({ ...meta, national_id: e.target.value })}
                    placeholder="CNI: 1234567890 / Pass: 20XXXXX"
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', color: '#334155', marginBottom: 4 }}>
                    {t.metaFields.phone}
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={meta.phone}
                    onChange={e => setMeta({ ...meta, phone: sanitizePhoneInput(e.target.value) })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid #cbd5e1', boxSizing: 'border-box', direction: 'ltr' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', color: '#334155', marginBottom: 4 }}>
                    {t.metaFields.email}
                  </label>
                  <input
                    type="email"
                    value={meta.email}
                    onChange={e => setMeta({ ...meta, email: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid #cbd5e1', boxSizing: 'border-box', direction: 'ltr' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', color: '#334155', marginBottom: 4 }}>
                    {t.metaFields.specialization}
                  </label>
                  <input
                    type="text"
                    value={meta.specialization}
                    onChange={e => setMeta({ ...meta, specialization: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', color: '#334155', marginBottom: 4 }}>
                    {t.metaFields.hourlyRate} *
                  </label>
                  <input
                    type="number"
                    value={meta.hourly_rate}
                    onChange={e => setMeta({ ...meta, hourly_rate: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', color: '#334155', marginBottom: 4 }}>
                    {t.metaFields.weeklyHours}
                  </label>
                  <input
                    type="number"
                    value={meta.weekly_hours}
                    onChange={e => setMeta({ ...meta, weekly_hours: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', color: '#334155', marginBottom: 4 }}>
                    {t.metaFields.contractType}
                  </label>
                  <select
                    value={meta.contract_type}
                    onChange={e => setMeta({ ...meta, contract_type: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid #cbd5e1', boxSizing: 'border-box', background: '#fff' }}
                  >
                    <option value="part_time">{t.contractTypes.part_time}</option>
                    <option value="full_time">{t.contractTypes.full_time}</option>
                    <option value="semester">{t.contractTypes.semester}</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', color: '#334155', marginBottom: 4 }}>
                    {t.metaFields.probationMonths}
                  </label>
                  <input
                    type="number"
                    value={meta.probation_months}
                    onChange={e => setMeta({ ...meta, probation_months: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', color: '#334155', marginBottom: 4 }}>
                    {t.metaFields.status}
                  </label>
                  <select
                    value={meta.status}
                    onChange={e => setMeta({ ...meta, status: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid #cbd5e1', boxSizing: 'border-box', background: '#fff' }}
                  >
                    <option value="signed">{t.contractStatus.signed}</option>
                    <option value="pending">{t.contractStatus.pending}</option>
                    <option value="draft">{t.contractStatus.draft}</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', color: '#334155', marginBottom: 4 }}>
                    {t.metaFields.startDate}
                  </label>
                  <input
                    type="date"
                    value={meta.start_date}
                    onChange={e => setMeta({ ...meta, start_date: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', color: '#334155', marginBottom: 4 }}>
                    {t.metaFields.endDate}
                  </label>
                  <input
                    type="date"
                    value={meta.end_date}
                    onChange={e => setMeta({ ...meta, end_date: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', color: '#334155', marginBottom: 4 }}>
                    {t.metaFields.issueDate}
                  </label>
                  <input
                    type="date"
                    value={meta.issue_date}
                    onChange={e => setMeta({ ...meta, issue_date: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                  />
                </div>

                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.8rem', color: '#334155', marginBottom: 4 }}>
                    {t.metaFields.notes}
                  </label>
                  <textarea
                    rows={3}
                    value={meta.notes}
                    onChange={e => setMeta({ ...meta, notes: e.target.value })}
                    placeholder="أي اتفاقات إضافية تخص قاعات التدريس، البرامج التجريبية، أو جداول خاصة..."
                    style={{ width: '100%', padding: '0.55rem', borderRadius: 7, border: '1px solid #cbd5e1', boxSizing: 'border-box', fontFamily: 'inherit' }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── SUB-VIEW 1: PRINTABLE OFFICIAL CONTRACT DOCUMENT ── */}
        <div
          style={{
            flex: 1, overflowY: 'auto', padding: '1.5rem', background: '#e2e8f0',
            display: activeTab === 'preview' ? 'flex' : 'none',
            justifyContent: 'center'
          }}
          className={activeTab === 'preview' ? 'contract-scroll-container' : 'contract-hidden-container'}
        >
          <div
              id="printable-teacher-contract"
              className="printable-contract-container contract-paper"
              style={{
                background: '#ffffff',
                width: '100%',
                maxWidth: '880px',
                minHeight: '1150px',
                padding: '2.5rem 3rem',
                boxSizing: 'border-box',
                position: 'relative',
                boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
                fontFamily: isRtl ? "'Cairo', 'Segoe UI', Arial, sans-serif" : "'Inter', 'Segoe UI', Arial, sans-serif",
                color: '#0a2540',
                direction: isRtl ? 'rtl' : 'ltr',
                textAlign: isRtl ? 'right' : 'left',
                border: '10px double #0a2540',
                lineHeight: 1.6
              }}
            >
              {/* Inner Gold Border */}
              <div style={{
                position: 'absolute', inset: 8,
                border: '1.5px solid #c4952a',
                pointerEvents: 'none',
                opacity: 0.8
              }} />

              {/* ── 1. OFFICIAL INSTITUTIONAL HEADER ── */}
              <div style={{
                borderBottom: '2px solid #0a2540',
                paddingBottom: '1rem',
                marginBottom: '1.5rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12
              }}>
                {/* Logo & Institute Name */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <img
                    src="/logo.png"
                    alt="Harrington House"
                    style={{ height: 60, objectFit: 'contain' }}
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                  <div>
                    <div style={{
                      fontSize: '1.15rem', fontWeight: 900, color: '#0a2540',
                      letterSpacing: isRtl ? '0' : '0.04em',
                      fontFamily: 'var(--font-display, "Playfair Display", serif)'
                    }}>
                      {isRtl ? 'معهد هارينغتون للتعليم واللغات' : 'HARRINGTON HOUSE EDUCATIONAL CENTRE'}
                    </div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#c4952a', marginTop: 2 }}>
                      {isRtl
                        ? 'مركز التميز الأكاديمي الدولي — سيدي بلعباس، الجزائر'
                        : 'Centre of Academic Excellence — Sidi Bel Abbès, Algeria'}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: '#64748b' }}>
                      In Partnership with Mindots Academy Dubai & Academic Network
                    </div>
                  </div>
                </div>

                {/* Contract Reference Box */}
                <div style={{
                  textAlign: isRtl ? 'left' : 'right',
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  borderRadius: 8,
                  padding: '0.5rem 0.9rem',
                  fontSize: '0.74rem'
                }}>
                  <div>
                    <span style={{ color: '#64748b' }}>Ref: </span>
                    <strong style={{ color: '#0a2540', fontFamily: 'monospace' }}>{meta.contract_number}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b' }}>{isRtl ? 'التاريخ: ' : 'Date: '}</span>
                    <strong style={{ color: '#0a2540' }}>{meta.issue_date}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b' }}>{isRtl ? 'الحالة: ' : 'Status: '}</span>
                    <strong style={{ color: '#16a34a' }}>{t.contractStatus[meta.status] || meta.status}</strong>
                  </div>
                </div>
              </div>

              {/* ── 2. CONTRACT MAIN TITLE ── */}
              <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
                <span style={{
                  display: 'inline-block',
                  background: 'rgba(196,149,42,0.12)',
                  color: '#926514',
                  border: '1px solid #c4952a',
                  padding: '3px 14px',
                  borderRadius: 100,
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  marginBottom: 6
                }}>
                  {isRtl ? 'وثيقة تعاقد رسمي ملزمة' : 'OFFICIAL BINDING EMPLOYMENT AGREEMENT'}
                </span>

                <h1 style={{
                  margin: '4px 0',
                  fontSize: '1.45rem',
                  fontWeight: 900,
                  color: '#0a2540',
                  fontFamily: 'var(--font-display, "Playfair Display", serif)'
                }}>
                  {isRtl
                    ? 'عقد تدريس وتكليف أكاديمي رسمي'
                    : contractLang === 'fr'
                    ? 'CONTRAT D’ENSEIGNEMENT ET D’ENGAGEMENT PROFESSIONNEL'
                    : 'ACADEMIC INSTRUCTION & FACULTY EMPLOYMENT CONTRACT'}
                </h1>

                <div style={{ fontSize: '0.78rem', color: '#475569', fontStyle: 'italic' }}>
                  {isRtl
                    ? `بين معهد هارينغتون والأستاذ(ة): ${meta.teacher_name}`
                    : `Between Harrington House and Faculty Instructor: ${meta.teacher_name_en || meta.teacher_name}`}
                </div>
              </div>

              {/* ── 3. CONTRACT PARTIES ── */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: '1.1rem 1.35rem',
                marginBottom: '1.5rem',
                fontSize: '0.82rem',
                display: 'flex',
                flexDirection: 'column',
                gap: 12
              }}>
                {/* First Party */}
                <div>
                  <div style={{ fontWeight: 800, color: '#0a2540', marginBottom: 2 }}>
                    🏛️ {t.partiesHeader.firstPartyTitle}
                  </div>
                  <div style={{ color: '#334155' }}>
                    <strong>{t.partiesHeader.firstPartyName}</strong>، {t.partiesHeader.firstPartyAddress}، {t.partiesHeader.firstPartyRep}، ويشار إليه في هذا العقد بـ <em>(الطرف الأول / The Institute)</em>.
                  </div>
                </div>

                <div style={{ borderTop: '1px dashed #cbd5e1' }} />

                {/* Second Party */}
                <div>
                  <div style={{ fontWeight: 800, color: '#0a2540', marginBottom: 2 }}>
                    👨‍🏫 {t.partiesHeader.secondPartyTitle}
                  </div>
                  <div style={{ color: '#334155' }}>
                    الأستاذ(ة): <strong>{meta.teacher_name}</strong> {meta.teacher_name_en ? `(${meta.teacher_name_en})` : ''} &bull;{' '}
                    <span>{isRtl ? 'بطاقة هوية / جواز: ' : 'ID/Passport: '}<strong>{meta.national_id || '—'}</strong></span> &bull;{' '}
                    <span>{isRtl ? 'الهاتف: ' : 'Phone: '}<strong>{meta.phone || '—'}</strong></span> &bull;{' '}
                    <span>{isRtl ? 'التخصص: ' : 'Specialization: '}<strong>{meta.specialization}</strong></span> &bull;{' '}
                    <span>{isRtl ? 'الأجر المعتمد: ' : 'Hourly Rate: '}<strong>{Number(meta.hourly_rate).toLocaleString()} DZD</strong></span>،{' '}
                    ويشار إليه في هذا العقد بـ <em>(الطرف الثاني / The Instructor)</em>.
                  </div>
                </div>
              </div>

              {/* ── 4. PREAMBLE (التمهيد) ── */}
              <div style={{
                marginBottom: '1.5rem',
                background: 'rgba(196,149,42,0.04)',
                borderRight: isRtl ? '3px solid #c4952a' : 'none',
                borderLeft: isRtl ? 'none' : '3px solid #c4952a',
                padding: '0.85rem 1.15rem',
                fontSize: '0.8rem',
                color: '#334155',
                textAlign: 'justify'
              }}>
                <div style={{ fontWeight: 800, color: '#0a2540', marginBottom: 4 }}>
                  ⚖️ {t.partiesHeader.preambleTitle}
                </div>
                <div>
                  {t.partiesHeader.preambleText}
                </div>
              </div>

              {/* ── 5. ARTICLES & CLAUSES ── */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '2rem' }}>
                {clauses.map((clause, idx) => {
                  const title = getLangText(clause.title);
                  const rawContent = getLangText(clause.content);
                  const interpolated = interpolateContractText(rawContent, templateVars);
                  const isPenalties = clause.category === 'retention_penalties';

                  return (
                    <div
                      key={clause.id || idx}
                      style={{
                        paddingBottom: '0.9rem',
                        borderBottom: '1px solid #f1f5f9',
                        pageBreakInside: 'avoid'
                      }}
                    >
                      {/* Clause Title */}
                      <h3 style={{
                        margin: '0 0 0.5rem',
                        fontSize: '0.92rem',
                        fontWeight: 800,
                        color: isPenalties ? '#9a3412' : '#0a2540',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        background: isPenalties ? 'rgba(245, 158, 11, 0.08)' : 'transparent',
                        padding: isPenalties ? '4px 8px' : '0',
                        borderRadius: 6
                      }}>
                        {isPenalties && <BadgeAlert size={15} color="#d97706" />}
                        <span>{title}</span>
                      </h3>

                      {/* Clause Content formatted */}
                      <div style={{
                        fontSize: '0.8rem',
                        color: '#1e293b',
                        whiteSpace: 'pre-line',
                        textAlign: 'justify',
                        paddingRight: isRtl ? '0.5rem' : '0',
                        paddingLeft: isRtl ? '0' : '0.5rem',
                        lineHeight: 1.65
                      }}>
                        {interpolated}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* ── 6. SPECIAL PROVISIONS IF ANY ── */}
              {meta.notes && (
                <div style={{
                  marginBottom: '1.75rem',
                  padding: '0.75rem 1rem',
                  borderRadius: 8,
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.78rem',
                  pageBreakInside: 'avoid'
                }}>
                  <strong style={{ color: '#0a2540' }}>
                    {isRtl ? '📌 شروط وتفاهمات خاصة مضافة:' : '📌 Special Agreed Provisions:'}
                  </strong>
                  <div style={{ marginTop: 4, color: '#334155', whiteSpace: 'pre-line' }}>
                    {meta.notes}
                  </div>
                </div>
              )}

              {/* ── 7. OFFICIAL ACKNOWLEDGEMENT & SIGNATURES ── */}
              <div style={{
                marginTop: '1.5rem',
                borderTop: '2px solid #0a2540',
                paddingTop: '1.25rem',
                pageBreakInside: 'avoid'
              }}>
                <div style={{
                  fontSize: '0.74rem',
                  color: '#64748b',
                  textAlign: 'center',
                  marginBottom: '1.5rem',
                  fontStyle: 'italic'
                }}>
                  {t.signatures.notice}
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1.2fr 0.8fr 1.2fr',
                  alignItems: 'end',
                  gap: '1.5rem',
                  textAlign: 'center'
                }}>
                  {/* First Party Signature (Institute) */}
                  <div style={{ textAlign: isRtl ? 'right' : 'left', fontSize: '0.78rem' }}>
                    <div style={{ fontWeight: 800, color: '#0a2540', marginBottom: 3 }}>
                      {t.signatures.firstPartyLabel}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#64748b', marginBottom: 12 }}>
                      {t.signatures.firstPartyTitle}
                    </div>

                    <div style={{ height: 42, display: 'flex', alignItems: 'center', color: '#0a2540' }}>
                      <span style={{ fontFamily: 'cursive', fontSize: '1.3rem', fontWeight: 800 }}>
                        Dr. N. Kateb / Academic Board
                      </span>
                    </div>

                    <div style={{
                      borderTop: '1.5px solid #0a2540',
                      paddingTop: 4,
                      fontSize: '0.68rem',
                      color: '#64748b'
                    }}>
                      {t.signatures.signaturePlaceholder}
                    </div>
                  </div>

                  {/* Center Official Seal & QR Code */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{
                      width: 90, height: 90, borderRadius: '50%',
                      border: '3px double #c4952a', margin: '0 auto 6px',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                      color: '#c4952a', fontWeight: 800, fontSize: '0.62rem',
                      transform: 'rotate(-4deg)', background: 'rgba(196,149,42,0.05)',
                      textTransform: 'uppercase', lineHeight: 1.15
                    }}>
                      <div style={{ fontSize: '0.52rem', letterSpacing: '0.08em', color: '#0a2540' }}>HARRINGTON HOUSE</div>
                      <div style={{ fontSize: '0.72rem', fontWeight: 900, color: '#c4952a', margin: '2px 0' }}>CONTRACT</div>
                      <div style={{ fontSize: '0.66rem', fontWeight: 900, color: '#0a2540' }}>OFFICIAL SEAL</div>
                      <div style={{ fontSize: '0.48rem', letterSpacing: '0.05em', color: '#4b5563' }}>ACCREDITED 2026</div>
                    </div>

                    <div style={{ fontSize: '0.62rem', color: '#94a3b8' }}>
                      {meta.contract_number}
                    </div>
                  </div>

                  {/* Second Party Signature (Teacher) */}
                  <div style={{ textAlign: isRtl ? 'left' : 'right', fontSize: '0.78rem' }}>
                    <div style={{ fontWeight: 800, color: '#0a2540', marginBottom: 3 }}>
                      {t.signatures.secondPartyLabel}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: '#16a34a', fontWeight: 700, marginBottom: 12 }}>
                      ✓ {t.signatures.secondPartyAcknowledgement}
                    </div>

                    <div style={{ height: 42, display: 'flex', alignItems: 'center', justifyContent: isRtl ? 'flex-start' : 'flex-end', color: '#0a2540' }}>
                      <span style={{ fontFamily: 'cursive', fontSize: '1.2rem', fontWeight: 700, color: '#334155' }}>
                        {meta.teacher_name}
                      </span>
                    </div>

                    <div style={{
                      borderTop: '1.5px solid #0a2540',
                      paddingTop: 4,
                      fontSize: '0.68rem',
                      color: '#64748b'
                    }}>
                      {isRtl ? 'توقيع الأستاذ وتاريخ التوقيع' : 'Instructor Signature & Date'}
                    </div>
                  </div>
                </div>

                {/* Micro Security Footer */}
                <div style={{
                  borderTop: '1px dotted #cbd5e1',
                  marginTop: '1.5rem',
                  paddingTop: 6,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.62rem',
                  color: '#94a3b8'
                }}>
                  <div>
                    Harrington House Educational Centre &bull; Hai Benyekhlef, Sidi Bel Abbès, Algeria
                  </div>
                  <div>
                    Doc Ref: {meta.contract_number} &bull; Digital Verification: theharrington.org
                  </div>
                </div>

              </div>

            </div>
          </div>
        </div>

        {/* ── PRINT MEDIA STYLES ── */}
        <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .spin { animation: spin 1s linear infinite; }

        @media print {
          /* 1. Neutralize html and body */
          html, body {
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            height: auto !important;
            min-height: 100% !important;
            overflow: visible !important;
            display: block !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          /* 2. Hide all non-printable elements */
          nav, header, footer, .no-print, button, .sidebar, .topbar {
            display: none !important;
          }

          body * {
            visibility: hidden;
          }

          /* 3. Neutralize modal overlays so document breaks across pages naturally */
          .contract-modal-backdrop,
          .contract-modal-card,
          .contract-scroll-container,
          .contract-hidden-container {
            position: static !important;
            width: 100% !important;
            max-width: 100% !important;
            max-height: none !important;
            height: auto !important;
            overflow: visible !important;
            display: block !important;
            padding: 0 !important;
            margin: 0 !important;
            background: transparent !important;
            box-shadow: none !important;
            border: none !important;
            backdrop-filter: none !important;
          }

          /* 4. Display the contract container cleanly */
          .printable-contract-container,
          .printable-contract-container * {
            visibility: visible !important;
          }

          .printable-contract-container {
            position: relative !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            min-height: auto !important;
            margin: 0 auto !important;
            padding: 10mm 12mm !important;
            box-shadow: none !important;
            border: 8px double #0a2540 !important;
            background: #ffffff !important;
            display: block !important;
            page-break-after: auto !important;
          }

          .printable-contract-container .clause-item,
          .printable-contract-container .parties-block,
          .printable-contract-container .preamble-block,
          .printable-contract-container .signatures-section {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }

          @page {
            size: A4 portrait;
            margin: 12mm 15mm 15mm 15mm;
          }
        }
      `}</style>
    </div>
  );
}
