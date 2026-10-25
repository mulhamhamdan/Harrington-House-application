import React, { useEffect, useState } from 'react';
import { portalClient } from '../../../lib/portalClient';
import { useAuth } from '../../context/AuthContext';
import { DollarSign, TrendingUp, TrendingDown, CreditCard, Plus, Receipt, Download, Search, CheckCircle, FileText, X, Printer, Filter } from 'lucide-react';

export default function FinanceOverview() {
  const { profile, isAdmin, isAccountant } = useAuth();
  const canViewInstitutionalFinances = isAdmin || isAccountant;

  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('payments'); // 'payments' | 'expenses'

  // Modals
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  // Forms
  const [paymentForm, setPaymentForm] = useState({
    student_name: '', student_phone: '', course_name: 'اللغة الإنجليزية',
    total_fee: 15000, amount_paid: 15000, payment_method: 'cash', notes: ''
  });

  const [expenseForm, setExpenseForm] = useState({
    category: 'رواتب', title: '', amount: '', paid_to: '', notes: ''
  });

  async function loadFinancials() {
    setLoading(true);
    try {
      const { data: pData } = await portalClient.database
        .from('academy_payments')
        .select('*')
        .order('created_at', { ascending: false });

      let eData = [];
      if (canViewInstitutionalFinances) {
        const { data } = await portalClient.database
          .from('academy_expenses')
          .select('*')
          .order('created_at', { ascending: false });
        eData = data || [];
      }

      setPayments(pData || []);
      setExpenses(eData);
    } catch (err) {
      console.warn('Finance load error:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFinancials();
  }, [canViewInstitutionalFinances]);

  // Calculate KPIs
  const totalRevenue = payments.reduce((acc, p) => acc + (parseFloat(p.amount_paid) || 0), 0);
  const totalExpenses = expenses.reduce((acc, e) => acc + (parseFloat(e.amount) || 0), 0);
  const netProfit = totalRevenue - totalExpenses;
  const pendingBalance = payments.reduce((acc, p) => acc + (parseFloat(p.remaining_balance) || 0), 0);

  async function handleAddPayment(e) {
    e.preventDefault();
    try {
      const receiptNo = `REC-${Date.now().toString().slice(-6)}`;
      const total = parseFloat(paymentForm.total_fee) || 0;
      const paid = parseFloat(paymentForm.amount_paid) || 0;
      const remaining = Math.max(0, total - paid);

      const payload = {
        receipt_number: receiptNo,
        student_name: paymentForm.student_name,
        student_phone: paymentForm.student_phone,
        course_name: paymentForm.course_name,
        total_fee: total,
        amount_paid: paid,
        remaining_balance: remaining,
        payment_method: paymentForm.payment_method,
        notes: paymentForm.notes,
        received_by: profile?.full_name || 'موظف الاستقبال'
      };

      const { data, error } = await portalClient.database
        .from('academy_payments')
        .insert([payload])
        .select()
        .single();

      if (error) throw error;

      setShowAddPayment(false);
      loadFinancials();
      setSelectedReceipt(data || payload);
    } catch (err) {
      alert(err.message || 'خطأ أثناء إضافة سند القبض');
    }
  }

  async function handleAddExpense(e) {
    e.preventDefault();
    try {
      const payload = {
        category: expenseForm.category,
        title: expenseForm.title,
        amount: parseFloat(expenseForm.amount) || 0,
        paid_to: expenseForm.paid_to,
        notes: expenseForm.notes,
        recorded_by: profile?.full_name || 'المدير'
      };

      const { error } = await portalClient.database
        .from('academy_expenses')
        .insert([payload]);

      if (error) throw error;

      setShowAddExpense(false);
      loadFinancials();
    } catch (err) {
      alert(err.message || 'خطأ أثناء تسجيل المصروف');
    }
  }

  return (
    <div style={{ padding: '2rem', direction: 'rtl', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
            إدارة الماليات والإيرادات
          </h1>
          <p style={{ color: 'var(--ink-muted)', margin: '4px 0 0', fontSize: '0.88rem' }}>
            {canViewInstitutionalFinances
              ? 'سندات القبض، المصاريف التشغيلية، وصافي الأرباح'
              : 'سندات القبض، مستحقات الطلاب، وإيرادات التسجيل'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => setShowAddPayment(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--gold)', border: 'none', borderRadius: 10,
              color: 'var(--white)', fontWeight: 700, fontSize: '0.875rem',
              padding: '0.65rem 1.25rem', cursor: 'pointer', fontFamily: 'inherit', boxShadow: 'var(--shadow-sm)'
            }}
          >
            <Plus size={16} /> تسجيل مستحقات / سند قبض
          </button>
          {canViewInstitutionalFinances && (
            <button
              onClick={() => setShowAddExpense(true)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: 'var(--navy)', border: 'none', borderRadius: 10,
                color: 'var(--white)', fontWeight: 700, fontSize: '0.875rem',
                padding: '0.65rem 1.25rem', cursor: 'pointer', fontFamily: 'inherit', boxShadow: 'var(--shadow-sm)'
              }}
            >
              <Plus size={16} /> تسجيل مصروف
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ color: 'var(--ink-muted)', fontSize: '0.82rem', fontWeight: 600 }}>إجمالي المقبوضات</span>
            <div style={{ background: 'rgba(34,197,94,0.1)', color: '#16a34a', padding: 6, borderRadius: 8 }}><TrendingUp size={18} /></div>
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#16a34a' }}>
            {totalRevenue.toLocaleString('ar-DZ')} <span style={{ fontSize: '0.85rem' }}>د.ج</span>
          </div>
        </div>

        {canViewInstitutionalFinances && (
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ color: 'var(--ink-muted)', fontSize: '0.82rem', fontWeight: 600 }}>إجمالي المصاريف</span>
              <div style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: 6, borderRadius: 8 }}><TrendingDown size={18} /></div>
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#ef4444' }}>
              {totalExpenses.toLocaleString('ar-DZ')} <span style={{ fontSize: '0.85rem' }}>د.ج</span>
            </div>
          </div>
        )}

        {canViewInstitutionalFinances && (
          <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ color: 'var(--ink-muted)', fontSize: '0.82rem', fontWeight: 600 }}>صافي الأرباح</span>
              <div style={{ background: 'rgba(196,149,42,0.1)', color: 'var(--gold)', padding: 6, borderRadius: 8 }}><DollarSign size={18} /></div>
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--navy)' }}>
              {netProfit.toLocaleString('ar-DZ')} <span style={{ fontSize: '0.85rem' }}>د.ج</span>
            </div>
          </div>
        )}

        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, padding: '1.25rem', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ color: 'var(--ink-muted)', fontSize: '0.82rem', fontWeight: 600 }}>المتبقي (أقساط غير مدفوعة)</span>
            <div style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b', padding: 6, borderRadius: 8 }}><CreditCard size={18} /></div>
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#f59e0b' }}>
            {pendingBalance.toLocaleString('ar-DZ')} <span style={{ fontSize: '0.85rem' }}>د.ج</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      {canViewInstitutionalFinances && (
        <div style={{ display: 'flex', gap: 10, marginBottom: '1.25rem' }}>
          <button
            onClick={() => setActiveTab('payments')}
            style={{
              padding: '0.65rem 1.5rem', borderRadius: 10, border: '1px solid var(--border)',
              background: activeTab === 'payments' ? 'var(--navy)' : 'var(--white)',
              color: activeTab === 'payments' ? 'var(--white)' : 'var(--navy)',
              fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem'
            }}
          >
            سندات المقبوضات ({payments.length})
          </button>

          <button
            onClick={() => setActiveTab('expenses')}
            style={{
              padding: '0.65rem 1.5rem', borderRadius: 10, border: '1px solid var(--border)',
              background: activeTab === 'expenses' ? 'var(--navy)' : 'var(--white)',
              color: activeTab === 'expenses' ? 'var(--white)' : 'var(--navy)',
              fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem'
            }}
          >
            سجل المصاريف ({expenses.length})
          </button>
        </div>
      )}

      {/* Tab 1: Payments Table */}
      {activeTab === 'payments' && (
        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>جاري التحميل...</div>
          ) : payments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>لا توجد سندات قبض بعد</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--cream)' }}>
                    {['رقم السند', 'اسم الطالب', 'الهاتف', 'الدورة / المستوى', 'المبلغ المدفوع', 'المتبقي', 'طريقة الدفع', 'المستلم', 'التاريخ', 'إجراءات'].map(h => (
                      <th key={h} style={{ padding: '0.9rem 1rem', textAlign: 'right', color: 'var(--ink-muted)', fontWeight: 600, fontSize: '0.78rem' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {payments.map(p => (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.9rem 1rem', fontFamily: 'monospace', fontWeight: 700, color: 'var(--gold)' }}>{p.receipt_number}</td>
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 700, color: 'var(--navy)' }}>{p.student_name}</td>
                      <td style={{ padding: '0.9rem 1rem', direction: 'ltr', textAlign: 'right', color: 'var(--ink-muted)' }}>{p.student_phone || '—'}</td>
                      <td style={{ padding: '0.9rem 1rem' }}>{p.course_name}</td>
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 800, color: '#16a34a' }}>{parseFloat(p.amount_paid).toLocaleString()} د.ج</td>
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 700, color: parseFloat(p.remaining_balance) > 0 ? '#ef4444' : 'var(--ink-light)' }}>
                        {parseFloat(p.remaining_balance) > 0 ? `${parseFloat(p.remaining_balance).toLocaleString()} د.ج` : 'خالص'}
                      </td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <span style={{ background: 'var(--cream)', border: '1px solid var(--border)', padding: '2px 8px', borderRadius: 6, fontSize: '0.75rem' }}>
                          {p.payment_method === 'cash' ? 'نقداً' : 'تحويل بانكي'}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{p.received_by || '—'}</td>
                      <td style={{ padding: '0.9rem 1rem', fontSize: '0.78rem', color: 'var(--ink-light)' }}>{new Date(p.created_at).toLocaleDateString('ar-DZ')}</td>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <button
                          onClick={() => setSelectedReceipt(p)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '0.35rem 0.75rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--navy)', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700 }}
                        >
                          <Receipt size={13} /> عرض الوصل
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Expenses Table */}
      {canViewInstitutionalFinances && activeTab === 'expenses' && (
        <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>جاري التحميل...</div>
          ) : expenses.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--ink-light)' }}>لا توجد مصاريف مسجلة بعد</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--cream)' }}>
                    {['الفئة', 'بيان المصروف', 'المبلغ', 'مدفوع إلى', 'المسجّل', 'التاريخ'].map(h => (
                      <th key={h} style={{ padding: '0.9rem 1rem', textAlign: 'right', color: 'var(--ink-muted)', fontWeight: 600, fontSize: '0.78rem' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {expenses.map(e => (
                    <tr key={e.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '0.9rem 1rem' }}>
                        <span style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)', padding: '2px 10px', borderRadius: 100, fontSize: '0.78rem', fontWeight: 700 }}>
                          {e.category}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 700, color: 'var(--navy)' }}>{e.title}</td>
                      <td style={{ padding: '0.9rem 1rem', fontWeight: 800, color: '#ef4444' }}>{parseFloat(e.amount).toLocaleString()} د.ج</td>
                      <td style={{ padding: '0.9rem 1rem', color: 'var(--ink-muted)' }}>{e.paid_to || '—'}</td>
                      <td style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{e.recorded_by || '—'}</td>
                      <td style={{ padding: '0.9rem 1rem', fontSize: '0.78rem', color: 'var(--ink-light)' }}>{new Date(e.created_at).toLocaleDateString('ar-DZ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL: ADD PAYMENT */}
      {showAddPayment && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,19,38,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 500, padding: '1.5rem', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.1rem', fontWeight: 800 }}>تسجيل مستحقات / سند قبض جديد</h3>
              <button onClick={() => setShowAddPayment(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleAddPayment} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>اسم الطالب *</label>
                <input type="text" required value={paymentForm.student_name} onChange={e => setPaymentForm({ ...paymentForm, student_name: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>رقم الهاتف</label>
                <input type="tel" value={paymentForm.student_phone} onChange={e => setPaymentForm({ ...paymentForm, student_phone: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>المبلغ الكلي للدورة (د.ج)</label>
                  <input type="number" required value={paymentForm.total_fee} onChange={e => setPaymentForm({ ...paymentForm, total_fee: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>المبلغ المدفوع حالياً (د.ج)</label>
                  <input type="number" required value={paymentForm.amount_paid} onChange={e => setPaymentForm({ ...paymentForm, amount_paid: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box' }} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: '1rem' }}>
                <button type="submit" style={{ flex: 1, padding: '0.75rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>اصدار سند القبض</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD EXPENSE */}
      {canViewInstitutionalFinances && showAddExpense && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,19,38,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ background: 'var(--white)', borderRadius: 16, width: '100%', maxWidth: 500, padding: '1.5rem', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.1rem', fontWeight: 800 }}>تسجيل مصروف جديد</h3>
              <button onClick={() => setShowAddExpense(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleAddExpense} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>فئة المصروف</label>
                <select value={expenseForm.category} onChange={e => setExpenseForm({ ...expenseForm, category: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)' }}>
                  <option value="رواتب">رواتب وأجور</option>
                  <option value="إيجار">إيجار المقر</option>
                  <option value="فواتير">فواتير (كهرباء / إنترنت)</option>
                  <option value="تسويق">تسويق وإعلانات</option>
                  <option value="تجهيزات">تجهيزات ومستلزمات</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>بيان المصروف *</label>
                <input type="text" required placeholder="مثال: دفع راتب أستاذ الفرنسية" value={expenseForm.title} onChange={e => setExpenseForm({ ...expenseForm, title: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 600 }}>المبلغ (د.ج) *</label>
                <input type="number" required value={expenseForm.amount} onChange={e => setExpenseForm({ ...expenseForm, amount: e.target.value })} style={{ width: '100%', padding: '0.6rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--cream)', boxSizing: 'border-box' }} />
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: '1rem' }}>
                <button type="submit" style={{ flex: 1, padding: '0.75rem', background: 'var(--navy)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>حفظ المصروف</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINTABLE RECEIPT MODAL */}
      {selectedReceipt && (
        <div className="no-print-bg" style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(0,19,38,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div className="printable-receipt-container" style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth: 540, padding: '2rem', boxShadow: 'var(--shadow-md)', border: '2px solid var(--navy)', fontFamily: "'Cairo','Segoe UI',sans-serif", color: 'var(--ink)' }}>
            
            {/* Header */}
            <div style={{ textAlign: 'center', borderBottom: '2px solid var(--gold)', paddingBottom: '1.25rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 4 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--navy)', color: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '1.1rem' }}>H</div>
                <h2 style={{ margin: 0, color: 'var(--navy)', fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800 }}>معهد هارينغتون هاوس للغات</h2>
              </div>
              <p style={{ margin: '0', color: 'var(--gold)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.1em' }}>HARRINGTON HOUSE LANGUAGE INSTITUTE</p>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', background: 'var(--cream)', padding: '0.5rem 1rem', borderRadius: 8, fontSize: '0.82rem' }}>
                <span style={{ fontWeight: 800, color: 'var(--navy)' }}>وصل قبض رسمي: <span style={{ color: 'var(--gold)', fontFamily: 'monospace' }}>{selectedReceipt.receipt_number}</span></span>
                <span style={{ color: 'var(--ink-muted)' }}>التاريخ: {new Date(selectedReceipt.created_at || Date.now()).toLocaleDateString('ar-DZ')}</span>
              </div>
            </div>

            {/* Receipt Content Body */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.88rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: 6 }}>
                <span style={{ color: 'var(--ink-muted)' }}>استلمنا من السيد(ة):</span>
                <strong style={{ color: 'var(--navy)', fontSize: '0.95rem' }}>{selectedReceipt.student_name}</strong>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: 6 }}>
                <span style={{ color: 'var(--ink-muted)' }}>رقم الهاتف:</span>
                <strong style={{ direction: 'ltr' }}>{selectedReceipt.student_phone || '—'}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: 6 }}>
                <span style={{ color: 'var(--ink-muted)' }}>مابل الدورة / المادة:</span>
                <strong>{selectedReceipt.course_name}</strong>
              </div>

              <div style={{ background: 'var(--cream)', padding: '0.85rem', borderRadius: 10, border: '1px solid var(--border)', marginTop: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: 'var(--ink-muted)' }}>المبلغ الإجمالي للدورة:</span>
                  <span style={{ fontWeight: 700 }}>{parseFloat(selectedReceipt.total_fee || selectedReceipt.amount_paid).toLocaleString()} د.ج</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: 'var(--ink-muted)' }}>المبلغ المدفوع حالياً:</span>
                  <strong style={{ color: '#16a34a', fontSize: '1.05rem' }}>{parseFloat(selectedReceipt.amount_paid).toLocaleString()} د.ج</strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 6 }}>
                  <span style={{ color: 'var(--ink-muted)' }}>المبلغ المتبقي:</span>
                  <strong style={{ color: parseFloat(selectedReceipt.remaining_balance) > 0 ? '#ef4444' : '#16a34a' }}>
                    {parseFloat(selectedReceipt.remaining_balance) > 0 ? `${parseFloat(selectedReceipt.remaining_balance).toLocaleString()} د.ج` : 'خالص (0 د.ج)'}
                  </strong>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                <span>طريقة الدفع: <strong>{selectedReceipt.payment_method === 'cash' ? 'نقداً' : 'تحويل بانكي'}</strong></span>
                <span>المستلم: <strong>{selectedReceipt.received_by || 'إدارة المعهد'}</strong></span>
              </div>
            </div>

            {/* Official Stamps and Signatures (Printed document ONLY - Hidden on screen interface) */}
            <div className="print-only" style={{ gridTemplateColumns: '1fr 1fr', gap: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1.25rem', marginTop: '1rem', textAlign: 'center', fontSize: '0.78rem' }}>
              <div>
                <span style={{ display: 'block', color: 'var(--ink-muted)', fontWeight: 700, marginBottom: '2.5rem' }}>توقيع المستلم</span>
                <span style={{ borderTop: '1px dotted var(--ink-light)', paddingTop: 4, width: '80%', margin: '0 auto', display: 'block' }}>{selectedReceipt.received_by || 'إدارة المعهد'}</span>
              </div>

              <div>
                <span style={{ display: 'block', color: 'var(--ink-muted)', fontWeight: 700, marginBottom: '0.5rem' }}>ختم المعهد الرسمي</span>
                <div style={{ width: 70, height: 70, border: '2px dashed var(--gold)', borderRadius: '50%', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gold)', fontWeight: 800, fontSize: '0.65rem', transform: 'rotate(-10deg)' }}>
                  HARRINGTON<br />SEAL
                </div>
              </div>
            </div>

            {/* Print Action Buttons (Hidden when printing) */}
            <div className="no-print" style={{ display: 'flex', gap: 10, justifyContent: 'center', borderTop: '1px solid var(--border)', paddingTop: '1.25rem', marginTop: '1.5rem' }}>
              <button
                onClick={() => window.print()}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0.7rem 1.75rem', background: 'var(--gold)', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem' }}
              >
                <Printer size={16} /> طباعة الوصل الرسمية
              </button>
              <button
                onClick={() => setSelectedReceipt(null)}
                style={{ padding: '0.7rem 1.25rem', background: 'var(--cream)', border: '1px solid var(--border)', borderRadius: 9, color: 'var(--ink-muted)', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.88rem' }}
              >
                إغلاق
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
