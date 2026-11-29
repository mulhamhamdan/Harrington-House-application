/**
 * financeRepository.js — Data Layer
 * All database queries related to payments, receipts, and expenses.
 */
import { portalClient } from '../../lib/portalClient';

/** Fetch all payment receipts */
export async function fetchPaymentReceipts() {
  const { data, error } = await portalClient.database
    .from('payment_receipts')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Fetch all expenses */
export async function fetchExpenses() {
  const { data, error } = await portalClient.database
    .from('expenses')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Create a new payment receipt */
export async function createPaymentReceipt(payload) {
  const { data, error } = await portalClient.database
    .from('payment_receipts')
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Create a new expense record */
export async function createExpense(payload) {
  const { data, error } = await portalClient.database
    .from('expenses')
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Fetch all academy_payments receipts */
export async function fetchAcademyPayments() {
  const { data, error } = await portalClient.database
    .from('academy_payments')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Fetch all academy_expenses */
export async function fetchAcademyExpenses() {
  const { data, error } = await portalClient.database
    .from('academy_expenses')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

/** Create a new academy_payments record */
export async function createAcademyPayment(payload) {
  const { data, error } = await portalClient.database
    .from('academy_payments')
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Create a new academy_expenses record */
export async function createAcademyExpense(payload) {
  const { data, error } = await portalClient.database
    .from('academy_expenses')
    .insert([payload]);

  if (error) throw error;
}

/** Update an enrollment's payment status after recording payment */
export async function updateEnrollmentPayment(enrollmentId, updates) {
  const { data, error } = await portalClient.database
    .from('course_enrollments')
    .update(updates)
    .eq('id', enrollmentId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Update an existing academy_payments record by receipt number (e.g. on course/group transfer) */
export async function updateAcademyPaymentByReceipt(receiptNumber, updates) {
  if (!receiptNumber) return;
  const { error } = await portalClient.database
    .from('academy_payments')
    .update(updates)
    .eq('receipt_number', receiptNumber);

  if (error) throw error;
}

