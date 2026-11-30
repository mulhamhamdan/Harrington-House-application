import React, { useState } from 'react';
import {
  Image, Upload, FileText, Eye, Trash2, Download, X, ChevronLeft, ChevronRight
} from 'lucide-react';
import { fileToBase64, isPdfUrl } from '../../utils/studentStorageEngine';

const I18N = {
  ar: {
    sectionTitle: 'بطاقة الهوية الوطنية (الوجه الأمامي والخلفي - اختياري)',
    pdfHint: 'يمكنك رفع صورتين للوجهين أو ملف PDF واحد يجمعهما معاً',
    frontLabel: 'الوجه الأمامي للهوية',
    backLabel: 'الوجه الخلفي للهوية',
    chooseFile: 'اختر صورة أو PDF',
    changeFile: 'تغيير',
    remove: 'حذف',
    preview: 'معاينة',
    download: 'تحميل',
    pdfDoc: 'ملف PDF',
    frontShort: 'الأمامي',
    backShort: 'الخلفي',
    dualPdfDone: 'تم إرفاق ملف PDF في الوجه الأمامي (يكفي إذا كان يضم الوجهين).',
  },
  en: {
    sectionTitle: 'National ID Card (Front & Back - Optional)',
    pdfHint: 'Upload front & back images, or a single combined PDF file',
    frontLabel: 'Front Side',
    backLabel: 'Back Side',
    chooseFile: 'Choose image or PDF',
    changeFile: 'Change',
    remove: 'Remove',
    preview: 'Preview',
    download: 'Download',
    pdfDoc: 'PDF Document',
    frontShort: 'Front',
    backShort: 'Back',
    dualPdfDone: 'PDF attached on Front side (sufficient if it contains both sides).',
  },
  fr: {
    sectionTitle: 'Carte d\'identité nationale (Recto & Verso - Facultatif)',
    pdfHint: 'Téléversez le recto et le verso, ou un seul fichier PDF combiné',
    frontLabel: 'Recto (Face avant)',
    backLabel: 'Verso (Face arrière)',
    chooseFile: 'Choisir image ou PDF',
    changeFile: 'Changer',
    remove: 'Supprimer',
    preview: 'Aperçu',
    download: 'Télécharger',
    pdfDoc: 'Document PDF',
    frontShort: 'Recto',
    backShort: 'Verso',
    dualPdfDone: 'PDF joint au recto (suffisant s\'il contient les deux faces).',
  },
};

/**
 * Lightbox modal supporting single or dual-sided ID card images with quick side switching.
 */
export function IdCardLightboxModal({
  isOpen,
  onClose,
  frontSrc = '',
  backSrc = '',
  initialSide = 'front',
  lang = 'ar',
}) {
  const tr = I18N[lang] || I18N.ar;
  const hasFront = Boolean(frontSrc && !isPdfUrl(frontSrc));
  const hasBack = Boolean(backSrc && !isPdfUrl(backSrc));

  const [activeSide, setActiveSide] = useState(initialSide);

  React.useEffect(() => {
    if (isOpen) {
      if (initialSide === 'back' && hasBack) setActiveSide('back');
      else if (hasFront) setActiveSide('front');
      else if (hasBack) setActiveSide('back');
    }
  }, [isOpen, initialSide, hasFront, hasBack]);

  if (!isOpen || (!hasFront && !hasBack)) return null;

  const currentSrc = activeSide === 'back' && hasBack ? backSrc : (hasFront ? frontSrc : backSrc);
  const currentLabel = activeSide === 'back' && hasBack ? tr.backLabel : tr.frontLabel;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 2000,
        background: 'rgba(0,0,0,0.88)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: '1rem', cursor: 'zoom-out',
        fontFamily: "'Cairo','Segoe UI',sans-serif",
      }}
    >
      {/* Top Side Switcher (if both images exist) */}
      {hasFront && hasBack && (
        <div
          onClick={ev => ev.stopPropagation()}
          style={{
            display: 'flex', gap: 8, marginBottom: 12,
            background: 'rgba(255,255,255,0.12)', padding: 4, borderRadius: 10,
            backdropFilter: 'blur(8px)',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveSide('front')}
            style={{
              padding: '6px 16px', borderRadius: 7, border: 'none', cursor: 'pointer',
              background: activeSide === 'front' ? 'var(--gold)' : 'transparent',
              color: '#fff', fontWeight: 700, fontSize: '0.82rem', fontFamily: 'inherit',
            }}
          >
            {tr.frontLabel}
          </button>
          <button
            type="button"
            onClick={() => setActiveSide('back')}
            style={{
              padding: '6px 16px', borderRadius: 7, border: 'none', cursor: 'pointer',
              background: activeSide === 'back' ? 'var(--gold)' : 'transparent',
              color: '#fff', fontWeight: 700, fontSize: '0.82rem', fontFamily: 'inherit',
            }}
          >
            {tr.backLabel}
          </button>
        </div>
      )}

      <div onClick={ev => ev.stopPropagation()} style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12 }}>
        {hasFront && hasBack && (
          <button
            type="button"
            onClick={() => setActiveSide(s => (s === 'front' ? 'back' : 'front'))}
            style={{
              background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '50%',
              width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', color: '#fff',
            }}
            title={currentLabel}
          >
            <ChevronRight size={20} />
          </button>
        )}

        <img
          src={currentSrc}
          alt={currentLabel}
          style={{
            maxWidth: '84vw', maxHeight: '78vh', objectFit: 'contain',
            borderRadius: 10, boxShadow: '0 10px 50px rgba(0,0,0,0.7)',
          }}
        />

        {hasFront && hasBack && (
          <button
            type="button"
            onClick={() => setActiveSide(s => (s === 'front' ? 'back' : 'front'))}
            style={{
              background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '50%',
              width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', color: '#fff',
            }}
            title={currentLabel}
          >
            <ChevronLeft size={20} />
          </button>
        )}
      </div>

      {/* Close button */}
      <button
        type="button"
        onClick={onClose}
        style={{
          position: 'absolute', top: 16, right: 16,
          background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '50%',
          width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', color: '#fff',
        }}
      >
        <X size={20} />
      </button>

      {/* Bottom Label + Download */}
      <div
        onClick={ev => ev.stopPropagation()}
        style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 14 }}
      >
        <span style={{ color: 'rgba(255,255,255,0.85)', fontSize: '0.85rem', fontWeight: 700 }}>
          {currentLabel}
        </span>
        <a
          href={currentSrc}
          target="_blank"
          rel="noreferrer"
          download
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '0.45rem 1.1rem', background: 'rgba(255,255,255,0.15)',
            backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.3)',
            borderRadius: 9, color: '#fff', fontWeight: 700, fontSize: '0.82rem', textDecoration: 'none',
          }}
        >
          <Download size={14} /> {tr.download}
        </a>
      </div>
    </div>
  );
}

/**
 * Read-only dual-sided ID card display (used on StudentProfile view mode).
 */
export function IdCardPreviewCard({ frontUrl = '', backUrl = '', lang = 'ar' }) {
  const tr = I18N[lang] || I18N.ar;
  const [lightboxSide, setLightboxSide] = useState(null);

  if (!frontUrl && !backUrl) return null;

  const sides = [
    { key: 'front', label: tr.frontLabel, url: frontUrl },
    { key: 'back', label: tr.backLabel, url: backUrl },
  ].filter(s => Boolean(s.url));

  return (
    <>
      <div style={{
        marginTop: '1rem',
        background: 'rgba(196,149,42,0.05)',
        border: '1px solid rgba(196,149,42,0.25)',
        borderRadius: 12, padding: '1rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: '0.75rem' }}>
          <Image size={15} color="var(--gold)" />
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {tr.sectionTitle}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          {sides.map(side => {
            const pdf = isPdfUrl(side.url);
            return (
              <div
                key={side.key}
                style={{
                  background: 'var(--white)', border: '1px solid var(--border)',
                  borderRadius: 10, padding: '0.75rem',
                  display: 'flex', flexDirection: 'column', gap: 8,
                }}
              >
                <span style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--navy)' }}>
                  {side.label}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {pdf ? (
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
                      borderRadius: 8, padding: '0.55rem 0.9rem',
                    }}>
                      <FileText size={20} color="#ef4444" />
                      <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink)' }}>{tr.pdfDoc}</span>
                    </div>
                  ) : (
                    <img
                      src={side.url}
                      alt={side.label}
                      onClick={() => setLightboxSide(side.key)}
                      style={{
                        width: 112, height: 70, objectFit: 'cover',
                        borderRadius: 8, border: '1.5px solid var(--border)',
                        cursor: 'zoom-in', boxShadow: 'var(--shadow-sm)',
                      }}
                    />
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {!pdf && (
                      <button
                        type="button"
                        onClick={() => setLightboxSide(side.key)}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 5,
                          padding: '5px 10px', borderRadius: 7, background: 'var(--cream)',
                          border: '1px solid var(--border)', fontSize: '0.76rem',
                          cursor: 'pointer', fontWeight: 600, fontFamily: 'inherit', color: 'var(--navy)',
                        }}
                      >
                        <Eye size={12} /> {tr.preview}
                      </button>
                    )}
                    <a
                      href={side.url}
                      target="_blank"
                      rel="noreferrer"
                      download
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5,
                        padding: '5px 10px', borderRadius: 7, background: 'rgba(22,163,74,0.07)',
                        border: '1px solid rgba(22,163,74,0.2)', fontSize: '0.76rem',
                        fontWeight: 600, color: '#16a34a', textDecoration: 'none', fontFamily: 'inherit',
                      }}
                    >
                      <Download size={12} /> {tr.download}
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <IdCardLightboxModal
        isOpen={Boolean(lightboxSide)}
        onClose={() => setLightboxSide(null)}
        frontSrc={frontUrl}
        backSrc={backUrl}
        initialSide={lightboxSide || 'front'}
        lang={lang}
      />
    </>
  );
}

/**
 * Shared dual-sided ID card uploader (Front + Back) with built-in preview and lightbox.
 */
export default function IdCardDualUploader({
  frontPreview = '',
  backPreview = '',
  frontFileName = '',
  backFileName = '',
  onFrontSelect,
  onFrontClear,
  onBackSelect,
  onBackClear,
  lang = 'ar',
  compact = false,
}) {
  const tr = I18N[lang] || I18N.ar;
  const [lightboxSide, setLightboxSide] = useState(null);

  async function handleFileChange(event, side) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const preview = isPdfUrl(file.name) ? `pdf:${file.name}` : await fileToBase64(file);
    if (side === 'front') {
      onFrontSelect?.(file, preview);
    } else {
      onBackSelect?.(file, preview);
    }
  }

  const renderSlot = ({ side, label, preview, fileName, onClear }) => {
    const isPdf = isPdfUrl(preview);
    const thumbHeight = compact ? 58 : 70;
    const thumbWidth = compact ? 92 : 112;

    return (
      <div style={{
        background: 'var(--white)',
        border: '1px solid var(--border)',
        borderRadius: 10,
        padding: compact ? '0.7rem' : '0.85rem',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <span style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--navy)' }}>
            {label}
          </span>
          {preview && (
            <span style={{
              fontSize: '0.66rem', fontWeight: 700, padding: '1px 7px', borderRadius: 100,
              background: 'rgba(22,163,74,0.1)', color: '#16a34a',
            }}>
              ✓
            </span>
          )}
        </div>

        {preview ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {isPdf ? (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6,
                background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
                borderRadius: 8, padding: '0.45rem 0.75rem',
              }}>
                <FileText size={18} color="#ef4444" />
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink)', maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {fileName || tr.pdfDoc}
                </span>
              </div>
            ) : (
              <img
                src={preview}
                alt={label}
                onClick={() => setLightboxSide(side)}
                style={{
                  width: thumbWidth, height: thumbHeight, objectFit: 'cover',
                  borderRadius: 7, border: '1.5px solid var(--border)', cursor: 'zoom-in',
                }}
              />
            )}

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {!isPdf && (
                <button
                  type="button"
                  onClick={() => setLightboxSide(side)}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    padding: '4px 9px', borderRadius: 6, background: 'var(--cream)',
                    border: '1px solid var(--border)', fontSize: '0.73rem',
                    cursor: 'pointer', fontFamily: 'inherit', color: 'var(--navy)', fontWeight: 600,
                  }}
                >
                  <Eye size={12} /> {tr.preview}
                </button>
              )}

              <label style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                padding: '4px 9px', borderRadius: 6, background: 'var(--cream)',
                border: '1px solid var(--border)', fontSize: '0.73rem',
                cursor: 'pointer', fontFamily: 'inherit', color: 'var(--ink)', fontWeight: 600,
              }}>
                <Upload size={12} /> {tr.changeFile}
                <input
                  type="file"
                  accept="image/*,.pdf"
                  style={{ display: 'none' }}
                  onChange={(e) => handleFileChange(e, side)}
                />
              </label>

              <button
                type="button"
                onClick={onClear}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  padding: '4px 9px', borderRadius: 6, background: 'rgba(239,68,68,0.08)',
                  border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444',
                  fontSize: '0.73rem', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600,
                }}
              >
                <Trash2 size={12} /> {tr.remove}
              </button>
            </div>
          </div>
        ) : (
          <label style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            cursor: 'pointer', padding: compact ? '0.65rem 0.75rem' : '0.85rem 1rem',
            borderRadius: 8, background: 'var(--cream)', border: '1px dashed var(--border)',
            width: '100%', boxSizing: 'border-box',
          }}>
            <Upload size={15} color="var(--ink-muted)" />
            <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
              {tr.chooseFile}
            </span>
            <input
              type="file"
              accept="image/*,.pdf"
              style={{ display: 'none' }}
              onChange={(e) => handleFileChange(e, side)}
            />
          </label>
        )}
      </div>
    );
  };

  return (
    <>
      <div style={{
        background: 'rgba(196,149,42,0.05)',
        border: '1px dashed rgba(196,149,42,0.4)',
        borderRadius: 12,
        padding: compact ? '0.85rem' : '1rem',
      }}>
        <div style={{ marginBottom: '0.65rem' }}>
          <p style={{ margin: 0, fontSize: compact ? '0.78rem' : '0.82rem', fontWeight: 700, color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: 7 }}>
            <Image size={15} /> {tr.sectionTitle}
          </p>
          <p style={{ margin: '2px 0 0', fontSize: '0.71rem', color: 'var(--ink-muted)' }}>
            {isPdfUrl(frontPreview) && !backPreview ? tr.dualPdfDone : tr.pdfHint}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
          {renderSlot({
            side: 'front',
            label: tr.frontLabel,
            preview: frontPreview,
            fileName: frontFileName,
            onClear: onFrontClear,
          })}
          {renderSlot({
            side: 'back',
            label: tr.backLabel,
            preview: backPreview,
            fileName: backFileName,
            onClear: onBackClear,
          })}
        </div>
      </div>

      <IdCardLightboxModal
        isOpen={Boolean(lightboxSide)}
        onClose={() => setLightboxSide(null)}
        frontSrc={frontPreview}
        backSrc={backPreview}
        initialSide={lightboxSide || 'front'}
        lang={lang}
      />
    </>
  );
}
