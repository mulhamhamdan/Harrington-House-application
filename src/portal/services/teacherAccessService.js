/**
 * Teacher Access Slip & Account Helper Utility
 * Handles @harrington.org email auto-generation, WhatsApp message formatting,
 * and high-resolution official Teacher Access Slip printing.
 */

// Phonetic map for Arabic to Latin transliteration
const ARABIC_LATIN_MAP = {
  'ا': 'a', 'أ': 'a', 'إ': 'i', 'آ': 'a', 'ء': 'a', 'ئ': 'e', 'ؤ': 'o',
  'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h', 'خ': 'kh',
  'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'ch',
  'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': 'a', 'غ': 'gh',
  'ف': 'f', 'ق': 'k', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n',
  'ه': 'h', 'ة': 'a', 'و': 'ou', 'ى': 'a', 'ي': 'i',
  'َ': '', 'ُ': '', 'ِ': '', 'ّ': '', 'ْ': '', 'ً': '', 'ٌ': '', 'ٍ': '',
};

/**
 * Transliterates Arabic or multi-lingual full name to clean latin slug (e.g. firstname.lastname)
 */
export function slugifyTeacherName(fullName) {
  if (!fullName || typeof fullName !== 'string') return 'teacher';
  let clean = fullName.trim().toLowerCase();

  // If contains Arabic characters, transliterate them
  let transliterated = '';
  for (const ch of clean) {
    if (ARABIC_LATIN_MAP[ch] !== undefined) {
      transliterated += ARABIC_LATIN_MAP[ch];
    } else {
      transliterated += ch;
    }
  }

  // Replace spaces, underscores and dashes with dots
  let slug = transliterated
    .replace(/[^a-z0-9\s.-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '.')
    .replace(/\.+/g, '.')
    .replace(/^\.+|\.+$/g, '');

  if (!slug || slug.length < 2) {
    slug = 'teacher.' + Math.floor(100 + Math.random() * 900);
  }

  return slug;
}

/**
 * Auto-generates standard Harrington login email
 */
export function generateTeacherLoginEmail(fullName) {
  const slug = slugifyTeacherName(fullName);
  return `${slug}@harrington.org`;
}

/**
 * Generates secure suggested initial password
 */
export function generateSuggestedTeacherPassword() {
  const year = new Date().getFullYear();
  const randNum = Math.floor(1000 + Math.random() * 9000);
  return `Teacher@${year}-${randNum}`;
}

/**
 * Generates WhatsApp sharing message
 */
export function getTeacherWhatsAppMessage({ teacherName, loginEmail, password, teacherCode }) {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://harrington.org';
  const loginUrl = `${origin}/portal/login`;

  return `معهد هارينغتون هاوس للغات — Harrington House
━━━━━━━━━━━━━━━━━━━━━━
أهلاً بك الأستاذ(ة): ${teacherName || ''}
يسرنا تزويدكم ببيانات حسابكم للدخول إلى المنظومة الأكاديمية:

🔗 رابط تسجيل الدخول: ${loginUrl}
📧 بريد الدخول الرسمي: ${loginEmail || ''}
${teacherCode ? `🏷️ رمز الأستاذ: ${teacherCode}\n` : ''}🔑 كلمة المرور المؤقتة: ${password || 'مسجلة مسبقاً'}

📌 يتيح لكم الحساب تفقد حصصكم، استعراض جداولكم الأسبوعية، وتحضير الحضور والغياب للطلاب مباشرة.
يرجى الحفاظ على سرية بيانات الدخول الخاصة بكم.
━━━━━━━━━━━━━━━━━━━━━━
إدارة معهد هارينغتون هاوس`;
}

/**
 * Prints high-resolution Teacher Portal Access Slip
 */
export function printTeacherAccessSlip({ teacherName, loginEmail, password, teacherCode, specialization, phone }) {
  if (typeof window === 'undefined') return;

  const origin = window.location.origin;
  const loginUrl = `${origin}/portal/login`;
  const name = teacherName || 'الأستاذ';
  const code = teacherCode || 'TCH-1001';
  const email = loginEmail || `${code.toLowerCase()}@harrington.org`;
  const pass = password || 'مسجلة مسبقاً';
  const dateStr = new Date().toLocaleDateString('ar-DZ', { year: 'numeric', month: 'long', day: 'numeric' });

  let iframe = document.getElementById('print-teacher-slip-iframe');
  if (!iframe) {
    iframe = document.createElement('iframe');
    iframe.id = 'print-teacher-slip-iframe';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);
  }

  const html = `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="utf-8" />
  <title>وصل تسليم بيانات دخول الأستاذ - ${name}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 15mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      margin: 0;
      padding: 10px 0;
      background: #ffffff;
      font-family: 'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif;
      color: #0f172a;
      direction: rtl;
      text-align: right;
      display: flex;
      justify-content: center;
    }
    .slip-container {
      width: 100%;
      max-width: 530px;
      border: 2.5px solid #002147;
      border-radius: 14px;
      padding: 24px 26px;
      background: #ffffff;
      page-break-inside: avoid;
    }
    .slip-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid #c4952a;
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .institute-title {
      font-size: 19px;
      font-weight: 900;
      color: #002147;
      margin: 0 0 4px 0;
    }
    .slip-subtitle {
      font-size: 12.5px;
      font-weight: 700;
      color: #475569;
      margin: 0;
    }
    .logo-badge {
      width: 50px;
      height: 50px;
      background: #002147;
      color: #c4952a;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 900;
      font-size: 24px;
      font-family: 'Times New Roman', serif;
    }
    .doc-badge {
      display: inline-block;
      background: #002147;
      color: #ffffff;
      font-size: 11.5px;
      font-weight: 800;
      padding: 4px 14px;
      border-radius: 6px;
      margin-bottom: 14px;
    }
    .credentials-box {
      background: #f8fafc;
      border: 1.5px solid #cbd5e1;
      border-radius: 10px;
      padding: 16px 18px;
      margin-bottom: 16px;
    }
    .cred-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 8px 0;
      border-bottom: 1px dashed #e2e8f0;
      font-size: 13.5px;
    }
    .cred-row:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }
    .cred-label {
      color: #475569;
      font-weight: 600;
    }
    .cred-value {
      font-weight: 800;
      color: #002147;
    }
    .highlight-value {
      background: #ffffff;
      border: 1.5px solid #002147;
      color: #002147;
      padding: 4px 12px;
      border-radius: 6px;
      font-family: monospace;
      font-size: 14px;
      letter-spacing: 0.5px;
      direction: ltr;
      display: inline-block;
    }
    .pass-value {
      background: #fffbeb;
      border: 1.5px solid #c4952a;
      color: #b45309;
      padding: 4px 12px;
      border-radius: 6px;
      font-family: monospace;
      font-size: 14px;
      direction: ltr;
      display: inline-block;
    }
    .notes-box {
      background: #fffbeb;
      border: 1px solid #fde68a;
      border-radius: 8px;
      padding: 10px 14px;
      font-size: 11.5px;
      color: #92400e;
      line-height: 1.6;
      margin-bottom: 18px;
    }
    .footer-signatures {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      margin-top: 20px;
      padding-top: 12px;
      border-top: 1px solid #e2e8f0;
      font-size: 11.5px;
      color: #64748b;
    }
    .sig-block {
      text-align: center;
      min-width: 130px;
    }
    .sig-line {
      margin-top: 34px;
      border-top: 1px dotted #94a3b8;
      padding-top: 4px;
      font-weight: 700;
      color: #334155;
    }
  </style>
</head>
<body>
  <div class="slip-container">
    <div class="slip-header">
      <div>
        <h1 class="institute-title">معهد هارينغتون هاوس للغات</h1>
        <p class="slip-subtitle">Harrington House Language Institute — Academic Portal</p>
      </div>
      <div class="logo-badge">H</div>
    </div>

    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
      <span class="doc-badge">وصل تسليم بيانات الدخول للأستاذ</span>
      <span style="font-size: 11.5px; color: #64748b; font-weight: 600;">تاريخ الإصدار: ${dateStr}</span>
    </div>

    <div class="credentials-box">
      <div class="cred-row">
        <span class="cred-label">اسم الأستاذ:</span>
        <span class="cred-value">${name}</span>
      </div>
      ${specialization ? `
      <div class="cred-row">
        <span class="cred-label">التخصص / المادة:</span>
        <span class="cred-value">${specialization}</span>
      </div>` : ''}
      <div class="cred-row">
        <span class="cred-label">الرمز الأكاديمي:</span>
        <span class="highlight-value">${code}</span>
      </div>
      <div class="cred-row">
        <span class="cred-label">البريد الإلكتروني للدخول (رسمي):</span>
        <span class="highlight-value">${email}</span>
      </div>
      <div class="cred-row">
        <span class="cred-label">كلمة المرور المؤقتة:</span>
        <span class="pass-value">${pass}</span>
      </div>
      <div class="cred-row">
        <span class="cred-label">رابط البوابة الأكاديمية:</span>
        <span style="font-family: monospace; font-size: 11.5px; color: #0284c7; direction: ltr;">${loginUrl}</span>
      </div>
    </div>

    <div class="notes-box">
      <strong>تعليمات أمنية وإرشادية للأستاذ:</strong>
      <br />• يرجى الاحتفاظ بهذه البطاقة في مكان آمن وعدم مشاركة كلمة المرور مع أي طرف آخر.
      <br />• يمكنك تسجيل الدخول باستخدام البريد الرسمي <strong>(${email})</strong> أو اسم المستخدم فقط.
      <br />• يتيح لك الحساب تفقد أفواجك الدراسية، تسجيل حضور وغياب الطلاب، ومتابعة جدول الحصص.
    </div>

    <div class="footer-signatures">
      <div class="sig-block">
        <div>توقيع واستلام الأستاذ</div>
        <div class="sig-line">${name}</div>
      </div>
      <div class="sig-block">
        <div>إدارة معهد هارينغتون هاوس</div>
        <div class="sig-line">الختم والتوقيع الرسمي</div>
      </div>
    </div>
  </div>
</body>
</html>`;

  const doc = iframe.contentDocument || iframe.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch (e) {
      console.warn('Iframe print error:', e);
    }
  }, 350);
}

