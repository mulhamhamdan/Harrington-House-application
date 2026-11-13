/**
 * useFinance.js — Controller Layer
 * Manages state and operations for the Finance Overview page.
 */
import { useState, useEffect, useCallback } from 'react';
import {
  fetchPaymentReceipts,
  fetchExpenses,
  createPaymentReceipt,
  createExpense,
} from '../repositories/financeRepository';

export function useFinance() {
  const [receipts, setReceipts] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [receiptsData, expensesData] = await Promise.all([
        fetchPaymentReceipts(),
        fetchExpenses(),
      ]);
      setReceipts(receiptsData);
      setExpenses(expensesData);
    } catch (err) {
      setError(err.message || 'Failed to load financial data');
      console.error('useFinance loadData error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  /** Computed KPIs derived from loaded data */
  const kpis = {
    totalRevenue: receipts.reduce((sum, r) => sum + (parseFloat(r.amount_paid) || 0), 0),
    totalExpenses: expenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0),
    totalPending: receipts.reduce((sum, r) => sum + (parseFloat(r.remaining_balance) || 0), 0),
    get netProfit() { return this.totalRevenue - this.totalExpenses; },
  };

  async function recordPayment(payload) {
    setSubmitting(true);
    try {
      const result = await createPaymentReceipt(payload);
      await loadData();
      return { success: true, data: result };
    } catch (err) {
      return { success: false, error: err.message };
    } finally {
      setSubmitting(false);
    }
  }

  async function recordExpense(payload) {
    setSubmitting(true);
    try {
      const result = await createExpense(payload);
      await loadData();
      return { success: true, data: result };
    } catch (err) {
      return { success: false, error: err.message };
    } finally {
      setSubmitting(false);
    }
  }

  return {
    receipts,
    expenses,
    kpis,
    loading,
    submitting,
    error,
    reload: loadData,
    recordPayment,
    recordExpense,
  };
}

