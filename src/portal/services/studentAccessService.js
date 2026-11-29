/**
 * Student Access Slip & Account Helper Utility
 * Handles StudentName_StudentID password generation, WhatsApp messaging,
 * unified receipt credentials, and official Student Portal Access Slip printing.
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
 * Transliterates Arabic or multi-lingual full name and extracts clean Latin First Name
 * Example: "أحمد بن عيسى" -> "Ahmed", "sarah benali" -> "Sarah"
 */
export function slugifyStudentFirstName(fullName) {
  if (!fullName || typeof fullName !== 'string') return 'Student';

  // Get first name token
  const firstToken = fullName.trim().split(/\s+/)[0] || '';
  if (!firstToken) return 'Student';

  // Transliterate if Arabic
  let transliterated = '';
  for (const ch of firstToken.toLowerCase()) {
    if (ARABIC_LATIN_MAP[ch] !== undefined) {
      transliterated += ARABIC_LATIN_MAP[ch];
    } else {
      transliterated += ch;
    }
  }

  // Keep only alphanumeric
  const clean = transliterated.replace(/[^a-zA-Z0-9]/g, '').trim();
  if (!clean || clean.length < 2) return 'Student';

  // Capitalize first letter
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

/**
 * Extracts numeric ID part from student code
 * Example: "STU-1013" -> "1013", "1013" -> "1013"
 */
export function extractStudentNumericId(studentCode) {
  if (!studentCode) return '1001';
  const match = String(studentCode).match(/\d+/);
  return match ? match[0] : '1001';
}

/**
 * Generates simpler student password formula: StudentName_StudentID
 * Example: "Ahmed Ismail" + "STU-1013" -> "Ahmed_1013"
 * Guarantees length >= 6 characters for authentication compliance.
 */
export function generateStudentSimplePassword(fullName, studentCodeOrId) {
  const firstName = slugifyStudentFirstName(fullName);
  const id = extractStudentNumericId(studentCodeOrId);
  let pass = `${firstName}_${id}`;

  if (pass.length < 6) {
    pass = `Student_${id}`;
  }
  return pass;
}

/**
 * Auto-generates standard student login email: lower(code)@student.harrington.dz
 */
export function generateStudentLoginEmail(studentCode) {
  const code = (studentCode || 'STU-1001').toLowerCase();
  return `${code}@student.harrington.dz`;
}

/**
 * Generates unified WhatsApp message containing payment confirmation AND portal login credentials
 */
export function getStudentReceiptWhatsAppMessage({ receipt, credentials }) {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://harrington.org';
  const loginUrl = `${origin}/portal/login`;
  const name = receipt?.student_name || credentials?.studentName || '';
  const code = credentials?.studentCode || receipt?.student_code || 'STU-1001';
  const pass = credentials?.password || receipt?.password || 'مسجلة مسبقاً';
  const course = receipt?.course_name || '';
  const total = receipt?.total_fee ? `${parseFloat(receipt.total_fee).toLocaleString()} ${receipt.currency || 'د.ج'}` : '';
  const paid = receipt?.amount_paid ? `${parseFloat(receipt.amount_paid).toLocaleString()} ${receipt.currency || 'د.ج'}` : '';
  const rem = receipt?.remaining_balance ? `${parseFloat(receipt.remaining_balance).toLocaleString()} ${receipt.currency || 'د.ج'}` : '0 د.ج (خالص)';
  const recNo = receipt?.receipt_number || '';

  return `معهد هارينغتون هاوس للغات — Harrington House
━━━━━━━━━━━━━━━━━━━━━━
أهلاً بك الطالب(ة): ${name}
تم تأكيد تسجيلكم في الدورة بنجاح. فيما يلي تفاصيل وصل القبض وبيانات حسابكم التعليمي:

📄 تفاصيل الدفع:
${recNo ? `• رقم وصل القبض: ${recNo}\n` : ''}${course ? `• الدورة / المجموعة: ${course}\n` : ''}${total ? `• إجمالي الرسوم: ${total}\n` : ''}${paid ? `• المبلغ المدفوع: ${paid}\n` : ''}• الرصيد المتبقي: ${rem}

🔑 بيانات الدخول للبوابة الأكاديمية:
🔗 رابط تسجيل الدخول: ${loginUrl}
🏷️ رمز الطالب (اسم المستخدم): ${code}
🔑 كلمة المرور المؤقتة: ${pass}

📌 يتيح لكم الحساب:
• حضور الحصص والغرف الافتراضية والتفاعل المباشر
• تحميل المواد التعليمية والمذكرات والكتب الخاصة بدورتكم
• متابعة جدول الدروس، الحضور، ونتائج التقييمات
• التواصل وطرح الأسئلة على الأستاذ

يرجى الحفاظ على سرية بيانات الدخول الخاصة بكم.
━━━━━━━━━━━━━━━━━━━━━━
إدارة معهد هارينغتون هاوس`;
}

/**
 * Standalone student WhatsApp credentials message
 */
export function getStudentWhatsAppMessage({ studentName, studentCode, loginEmail, password, courseName }) {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://harrington.org';
  const loginUrl = `${origin}/portal/login`;

  return `معهد هارينغتون هاوس للغات — Harrington House
━━━━━━━━━━━━━━━━━━━━━━
أهلاً بك الطالب(ة): ${studentName || ''}
يسرنا تزويدكم ببيانات حسابكم للدخول إلى المنظومة التعليمية ومتابعة دوراتكم:

🔗 رابط تسجيل الدخول: ${loginUrl}
🏷️ رمز الطالب (اسم المستخدم): ${studentCode || 'STU-1001'}
${loginEmail ? `📧 البريد المعتمد: ${loginEmail}\n` : ''}🔑 كلمة المرور المؤقتة: ${password || 'مسجلة مسبقاً'}
${courseName ? `📚 الدورة المسجل بها: ${courseName}\n` : ''}
📌 يتيح لكم الحساب:
• حضور الحصص والغرف الافتراضية والتفاعل المباشر
• تحميل المواد التعليمية والكتب والملفات الخاصة بكل حصة
• متابعة جدول الدروس، الحضور، ونتائج التقييمات
• التواصل وطرح الأسئلة على الأستاذ

يرجى الحفاظ على سرية بيانات الدخول الخاصة بكم.
━━━━━━━━━━━━━━━━━━━━━━
إدارة معهد هارينغتون هاوس`;
}

/**
 * Prints high-resolution Student Portal Access Slip on iframe
 */
export function printStudentAccessSlip({ studentName, studentCode, loginEmail, password, courseName, phone }) {
  if (typeof window === 'undefined') return;

  const origin = window.location.origin;
  const loginUrl = `${origin}/portal/login`;
  const name = studentName || 'الطالب';
  const code = studentCode || 'STU-1001';
  const email = loginEmail || `${code.toLowerCase()}@student.harrington.dz`;
  const pass = password || 'مسجلة مسبقاً';
  const dateStr = new Date().toLocaleDateString('ar-DZ', { year: 'numeric', month: 'long', day: 'numeric' });

  let iframe = document.getElementById('print-student-slip-iframe');
  if (!iframe) {
    iframe = document.createElement('iframe');
    iframe.id = 'print-student-slip-iframe';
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
  <title>بطاقة بيانات دخول الطالب - ${name}</title>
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
      max-width: 510px;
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
    .code-pill {
      background: #002147;
      color: #ffffff;
      padding: 4px 14px;
      border-radius: 6px;
      font-family: monospace;
      font-size: 15px;
      font-weight: 900;
      letter-spacing: 0.5px;
      direction: ltr;
      display: inline-block;
    }
    .pass-value {
      background: #fffbeb;
      border: 1.5px solid #c4952a;
      color: #b45309;
      padding: 4px 14px;
      border-radius: 6px;
      font-family: monospace;
      font-size: 14.5px;
      font-weight: 900;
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
        <p class="slip-subtitle">Harrington House Language Institute — Student Portal</p>
      </div>
      <div class="logo-badge">H</div>
    </div>

    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
      <span class="doc-badge">بطاقة بيانات دخول الطالب للغرف الافتراضية</span>
      <span style="font-size: 11.5px; color: #64748b; font-weight: 600;">تاريخ الإصدار: ${dateStr}</span>
    </div>

    <div class="credentials-box">
      <div class="cred-row">
        <span class="cred-label">اسم الطالب:</span>
        <span class="cred-value">${name}</span>
      </div>
      ${courseName ? `
      <div class="cred-row">
        <span class="cred-label">الدورة / الفوج:</span>
        <span class="cred-value">${courseName}</span>
      </div>` : ''}
      <div class="cred-row">
        <span class="cred-label">رمز الطالب للدخول (Username):</span>
        <span class="code-pill">${code}</span>
      </div>
      <div class="cred-row">
        <span class="cred-label">كلمة المرور المؤقتة:</span>
        <span class="pass-value">${pass}</span>
      </div>
      <div class="cred-row">
        <span class="cred-label">البريد الإلكتروني المعتمد:</span>
        <span style="font-family: monospace; font-size: 12.5px; color: #475569; direction: ltr;">${email}</span>
      </div>
      <div class="cred-row">
        <span class="cred-label">رابط المنصة التعليمية:</span>
        <span style="font-family: monospace; font-size: 11.5px; color: #0284c7; direction: ltr;">${loginUrl}</span>
      </div>
    </div>

    <div class="notes-box">
      <strong>إرشادات تسجيل الدخول للغرف الافتراضية:</strong>
      <br />• أدخل رمز الطالب <strong>(${code})</strong> في خانة تسجيل الدخول وكلمة المرور أعلاه.
      <br />• يتيح لك الحساب حضور الحصص المباشرة، تحميل الملفات، والتواصل مع أستاذك.
      <br />• يرجى الاحتفاظ بهذه البطاقة وعدم مشاركة كلمة المرور.
    </div>

    <div class="footer-signatures">
      <div class="sig-block">
        <div>توقيع واستلام الطالب / الولي</div>
        <div class="sig-line">${name}</div>
      </div>
      <div class="sig-block">
        <div>إدارة معهد هارينغتون هاوس</div>
        <div class="sig-line">الختم والتأشيرة الرسمية</div>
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

/**
 * High-resolution official payment receipt printer using isolated iframe.
 * Seamlessly embeds student portal access credentials when present.
 */
export function printReceiptIframe(receipt, lang = 'ar') {
  if (typeof window === 'undefined') return;
  const old = document.getElementById('receipt-print-iframe');
  if (old) old.remove();

  const isRtl = lang === 'ar';
  const currency = receipt.currency || (lang === 'ar' ? 'د.ج' : 'DZD');
  const paymentMethodLabel =
    receipt.payment_method === 'cash' ? (lang === 'ar' ? 'نقداً' : lang === 'fr' ? 'Espèces' : 'Cash') :
      receipt.payment_method === 'ccp' ? (lang === 'ar' ? 'CCP بريد جزائر' : 'Algérie Poste — CCP') :
        receipt.payment_method === 'bank' ? (lang === 'ar' ? 'تحويل بنكي' : lang === 'fr' ? 'Virement bancaire' : 'Bank Transfer') :
          (receipt.payment_method || (lang === 'ar' ? 'نقداً' : 'Cash'));

  const locale = lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-FR' : 'en-US';
  const issueDate = new Date(receipt.created_at || Date.now()).toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' });
  const issueTime = new Date(receipt.created_at || Date.now()).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  const remainingColor = parseFloat(receipt.remaining_balance) > 0 ? '#dc2626' : '#16a34a';
  const remainingLabel = parseFloat(receipt.remaining_balance) > 0
    ? `${parseFloat(receipt.remaining_balance).toLocaleString()} ${currency}`
    : (lang === 'ar' ? `خالص (0 ${currency})` : lang === 'fr' ? `Soldé (0 ${currency})` : `Paid in full (0 ${currency})`);

  const t = {
    title: lang === 'ar' ? 'إيصال الدفع' : lang === 'fr' ? 'Reçu de paiement' : 'Payment Receipt',
    instituteAr: 'معهد هارينغتون هاوس للغات',
    instituteEn: 'Harrington House Language Institute',
    receiptNo: lang === 'ar' ? 'وصل قبض رسمي:' : lang === 'fr' ? 'Reçu officiel N° :' : 'Official Receipt No:',
    date: lang === 'ar' ? 'التاريخ:' : 'Date:',
    studentInfo: lang === 'ar' ? 'معلومات الطالب' : lang === 'fr' ? 'Informations de l\'étudiant' : 'Student Information',
    receivedFrom: lang === 'ar' ? 'استلمنا من السيد/ة:' : lang === 'fr' ? 'Reçu de :' : 'Received From:',
    phone: lang === 'ar' ? 'رقم الهاتف:' : lang === 'fr' ? 'Téléphone :' : 'Phone Number:',
    course: lang === 'ar' ? 'مقابل الدورة / المجموعة:' : lang === 'fr' ? 'Pour le cours / groupe :' : 'For Course / Group:',
    paymentDetails: lang === 'ar' ? 'تفاصيل الدفع' : lang === 'fr' ? 'Détails du règlement' : 'Payment Details',
    totalFee: lang === 'ar' ? 'المبلغ الإجمالي للدورة:' : lang === 'fr' ? 'Montant total :' : 'Total Course Fee:',
    amountPaid: lang === 'ar' ? 'المبلغ المدفوع حالياً:' : lang === 'fr' ? 'Montant réglé :' : 'Amount Paid Now:',
    remainingBal: lang === 'ar' ? 'الرصيد المتبقي:' : lang === 'fr' ? 'Solde restant :' : 'Remaining Balance:',
    method: lang === 'ar' ? 'طريقة الدفع:' : lang === 'fr' ? 'Mode de paiement :' : 'Payment Method:',
    receivedBy: lang === 'ar' ? 'استُلم بواسطة:' : lang === 'fr' ? 'Reçu par :' : 'Received By:',
    recipientSig: lang === 'ar' ? 'توقيع المستلم' : lang === 'fr' ? 'Signature autorisée' : 'Authorized Signature',
    officialSeal: lang === 'ar' ? 'ختم المعهد الرسمي' : lang === 'fr' ? 'Cachet officiel' : 'Official Institute Seal',
  };

  const html = `<!DOCTYPE html>
<html lang="${lang}" dir="${isRtl ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8" />
  <title>${t.title} — ${receipt.receipt_number}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>
    @page { size: A4 portrait; margin: 10mm 15mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body { margin: 0; padding: 0; background: #ffffff; }
    body {
      font-family: ${isRtl ? "'Cairo', 'Segoe UI', Arial, sans-serif" : "'Inter', -apple-system, BlinkMacSystemFont, Arial, sans-serif"};
      color: #0a2540;
      font-size: 12.5px;
      line-height: 1.5;
      direction: ${isRtl ? 'rtl' : 'ltr'};
    }
    .page {
      max-width: 680px;
      margin: 0 auto;
      padding: 0;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .header {
      border: 2.5px double #0a2540;
      border-radius: 8px;
      padding: 12px 20px 10px;
      text-align: center;
      margin-bottom: 12px;
    }
    .institute-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 40px; height: 40px;
      background: #0a2540;
      color: #c4952a;
      border-radius: 50%;
      font-size: 1.2rem;
      font-weight: 900;
      margin-bottom: 4px;
    }
    .institute-name-ar { font-size: 1.15rem; font-weight: 900; color: #0a2540; margin: 0; line-height: 1.2; }
    .institute-name-en { font-size: 0.62rem; font-weight: 700; color: #c4952a; letter-spacing: 0.12em; text-transform: uppercase; margin: 2px 0 8px; }
    .receipt-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #f8f9fb;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 6px 12px;
      font-size: 0.8rem;
      margin-top: 4px;
    }
    .receipt-no { font-weight: 800; color: #0a2540; }
    .receipt-no span { color: #c4952a; font-family: 'Courier New', monospace; font-size: 0.88rem; }
    .receipt-date { color: #64748b; font-size: 0.78rem; }
    .section-title {
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #c4952a;
      border-bottom: 1px solid #c4952a;
      padding-bottom: 3px;
      margin: 10px 0 6px;
    }
    .row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      padding: 4px 0;
      border-bottom: 1px dashed #e8ecf0;
      font-size: 0.85rem;
    }
    .row:last-child { border-bottom: none; }
    .row-label { color: #64748b; font-weight: 500; }
    .row-value { font-weight: 700; color: #0a2540; text-align: ${isRtl ? 'left' : 'right'}; }
    .fin-box {
      background: #f8f9fb;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 8px 14px;
      margin: 8px 0;
    }
    .fin-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 4px 0;
      font-size: 0.85rem;
    }
    .fin-row + .fin-row { border-top: 1px solid #e8ecf0; }
    .fin-label { color: #64748b; }
    .fin-total-label { font-weight: 600; color: #0a2540; }
    .fin-paid { font-size: 1rem; font-weight: 800; color: #16a34a; }
    .fin-remaining { font-weight: 700; }
    .footer-strip {
      border-top: 2px solid #0a2540;
      margin-top: 14px;
      padding-top: 12px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      text-align: center;
      font-size: 0.75rem;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .sig-label { font-weight: 700; color: #64748b; display: block; margin-bottom: 22px; }
    .sig-line {
      border-top: 1px dotted #64748b;
      padding-top: 4px;
      display: block;
      width: 85%;
      margin: 0 auto;
      color: #0a2540;
      font-weight: 600;
    }
    .stamp-circle {
      width: 66px; height: 66px;
      border: 2px dashed #c4952a;
      border-radius: 50%;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #c4952a;
      font-weight: 800;
      font-size: 0.58rem;
      line-height: 1.3;
      text-align: center;
      transform: rotate(-8deg);
    }
  </style>
</head>
<body>
<div class="page">
  <div class="header">
    <div class="institute-badge">H</div>
    <h1 class="institute-name-ar">${t.instituteAr}</h1>
    <p class="institute-name-en">${t.instituteEn}</p>
    <div class="receipt-meta">
      <span class="receipt-no">${t.receiptNo} <span>${receipt.receipt_number}</span></span>
      <span class="receipt-date">${t.date} ${issueDate} — ${issueTime}</span>
    </div>
  </div>

  <div class="section-title">${t.studentInfo}</div>
  <div class="row"><span class="row-label">${t.receivedFrom}</span><span class="row-value">${receipt.student_name || '—'}</span></div>
  <div class="row"><span class="row-label">${t.phone}</span><span class="row-value" style="direction:ltr">${receipt.student_phone || '—'}</span></div>
  <div class="row"><span class="row-label">${t.course}</span><span class="row-value">${receipt.course_name || '—'}</span></div>

  <div class="section-title">${t.paymentDetails}</div>
  <div class="fin-box">
    <div class="fin-row">
      <span class="fin-label">${t.totalFee}</span>
      <span class="fin-total-label">${parseFloat(receipt.total_fee || 0).toLocaleString()} ${currency}</span>
    </div>
    <div class="fin-row">
      <span class="fin-label">${t.amountPaid}</span>
      <span class="fin-paid">${parseFloat(receipt.amount_paid || 0).toLocaleString()} ${currency}</span>
    </div>
    <div class="fin-row">
      <span class="fin-label">${t.remainingBal}</span>
      <span class="fin-remaining" style="color:${remainingColor}">${remainingLabel}</span>
    </div>
  </div>
  <div class="row"><span class="row-label">${t.method}</span><span class="row-value">${paymentMethodLabel}</span></div>
  <div class="row"><span class="row-label">${t.receivedBy}</span><span class="row-value">${receipt.received_by || (lang === 'ar' ? 'إدارة المعهد' : 'Harrington House Staff')}</span></div>

  ${receipt.student_code ? `
  <div class="section-title" style="margin-top: 10px; border-bottom: 1.5px solid #0a2540; padding-bottom: 3px; display: flex; justify-content: space-between; align-items: center;">
    <span>${isRtl ? 'بيانات الدخول للبوابة التعليمية (STUDENT PORTAL LOGIN)' : 'STUDENT PORTAL LOGIN CREDENTIALS'}</span>
    <span style="font-size: 9.5px; font-weight: 800; background: #0a2540; color: #c4952a; padding: 2px 7px; border-radius: 4px;">حساب مفعل ✓</span>
  </div>
  <div style="background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 8px; padding: 8px 12px; margin: 8px 0 10px;">
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 4px 0; border-bottom: 1px dashed #e2e8f0; font-size: 12px;">
      <span style="color: #475569; font-weight: 700;">${isRtl ? 'رمز الطالب للدخول (Username):' : 'Student Code (Username):'}</span>
      <span style="background: #0a2540; color: #ffffff; padding: 2px 10px; border-radius: 5px; font-family: monospace; font-weight: 800; font-size: 13px; letter-spacing: 0.5px;">${receipt.student_code}</span>
    </div>
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 4px 0; border-bottom: 1px dashed #e2e8f0; font-size: 12px;">
      <span style="color: #475569; font-weight: 700;">${isRtl ? 'كلمة المرور المؤقتة (Password):' : 'Initial Password:'}</span>
      <span style="background: #fffbeb; border: 1px solid #c4952a; color: #b45309; padding: 2px 10px; border-radius: 5px; font-family: monospace; font-weight: 800; font-size: 13px;">${receipt.password || 'مسجلة مسبقاً'}</span>
    </div>
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 4px 0; font-size: 11px;">
      <span style="color: #475569; font-weight: 700;">${isRtl ? 'رابط المنصة التعليمية:' : 'Portal Login URL:'}</span>
      <span style="font-family: monospace; color: #0284c7; direction: ltr; font-weight: 700;">${receipt.portal_url || window.location.origin + '/portal/login'}</span>
    </div>
    <div style="margin-top: 5px; font-size: 10px; color: #713f12; background: #fef9c3; border: 1px solid #facc15; border-radius: 6px; padding: 5px 8px; line-height: 1.4;">
      ${isRtl
        ? '💡 <strong>إرشادات:</strong> استخدم رمز الطالب وكلمة المرور أعلاه لتسجيل الدخول وحضور الحصص الافتراضية، تحميل مذكرات الدروس، والتواصل مع أستاذك مباشرة.'
        : '💡 <strong>Notice:</strong> Use your Student Code and Password to access your virtual classes, course materials, and communicate with your instructor.'}
    </div>
  </div>
  ` : ''}

  <div class="footer-strip">
    <div>
      <span class="sig-label">${t.recipientSig}</span>
      <span class="sig-line">${receipt.received_by || (lang === 'ar' ? 'إدارة المعهد' : 'Staff')}</span>
    </div>
    <div>
      <span class="sig-label">${t.officialSeal}</span>
      <div class="stamp-circle">HARRINGTON<br>HOUSE<br>SEAL</div>
    </div>
  </div>
</div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.id = 'receipt-print-iframe';
  Object.assign(iframe.style, {
    position: 'fixed', right: '0', bottom: '0',
    width: '0', height: '0', border: '0',
    visibility: 'hidden', zIndex: '-9999',
  });
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
  iframeDoc.open();
  iframeDoc.write(html);
  iframeDoc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch (err) {
      console.warn('Iframe print failed, fallback to window.print():', err);
      window.print();
    } finally {
      setTimeout(() => { try { iframe.remove(); } catch (_) { } }, 3000);
    }
  }, 400);
}

