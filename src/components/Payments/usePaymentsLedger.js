import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import {
  checkIsPaid,
  checkIsPartial,
  getExpectedFee,
  isMonthBeforeEnrollment,
  resolveStudentName,
  resolveCurrencyCode
} from '@/utils/paymentsHelpers';
import { checkAcademyHasActiveYearlySubscription } from '@/utils/subscriptionUtils';

const ALLOWED_DB_PAYMENT_METHODS = new Set([
  'cash',
  'bank_transfer',
  'credit_card',
  'paypal',
  'stripe',
  'other'
]);

export function usePaymentsLedger({
  students,
  academyId,
  academyCurrency,
  selectedMonth,
  searchTerm,
  statusFilter,
  currencySymbol,
  currenciesMap,
  currentLang,
  onRefresh,
  t
}) {
  const [paymentsData, setPaymentsData] = useState({});
  const [dbPaymentMethods, setDbPaymentMethods] = useState([]);
  const [plansData, setPlansData] = useState({});
  const [hasYearlySubscription, setHasYearlySubscription] = useState(false);
  const [loading, setLoading] = useState(false);

  const academyStudents = useMemo(() => {
    if (!Array.isArray(students) || !academyId) return [];
    const seen = new Set();
    return students.filter((s) => {
      if (!s || !s.id) return false;
      if (s.academy_id && s.academy_id !== academyId) return false;
      if (seen.has(s.id)) return false;
      seen.add(s.id);
      return true;
    });
  }, [students, academyId]);

  const getStudentName = useCallback(
    (student) => resolveStudentName(student, currentLang, ''),
    [currentLang]
  );

  const formatMoney = useCallback(
    (amount, currencyCode = currencySymbol) => {
      const code = currencyCode || currencySymbol || 'USD';
      const decimals = currenciesMap[code]?.decimals ?? 2;
      const num = Number(amount);
      const safeAmount = Number.isFinite(num) ? num : 0;
      return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: decimals
      }).format(safeAmount);
    },
    [currencySymbol, currenciesMap]
  );

  const fetchPayments = useCallback(async () => {
    if (!academyId) {
      setPaymentsData({});
      setDbPaymentMethods([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('payments')
        .select('id, student_id, academy_id, amount, currency, status, notes, payment_method')
        .eq('month', selectedMonth)
        .eq('academy_id', academyId);

      if (!error && data) {
        const mapped = {};
        const seenMethods = new Set();
        data.forEach((r) => {
          if (r.academy_id === academyId) {
            mapped[r.student_id] = r;
            if (r.payment_method && ALLOWED_DB_PAYMENT_METHODS.has(r.payment_method)) {
              seenMethods.add(r.payment_method);
            }
          }
        });
        setPaymentsData(mapped);
        setDbPaymentMethods(Array.from(seenMethods));
      }
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, academyId]);

  const fetchPlans = useCallback(async () => {
    if (!academyId) {
      setPlansData({});
      return;
    }
    try {
      const { data, error } = await supabase
        .from('payment_plans')
        .select('id, academy_id, price, currency, is_active, is_archived')
        .eq('academy_id', academyId);

      if (!error && Array.isArray(data)) {
        const mapped = {};
        data.forEach((p) => {
          if (p.academy_id === academyId && !p.is_archived) {
            mapped[p.id] = p;
          }
        });
        setPlansData(mapped);
      }
    } catch (err) {
      console.error('Error fetching plans map:', err);
    }
  }, [academyId]);

  const fetchYearlySubscriptionStatus = useCallback(async () => {
    if (!academyId) {
      setHasYearlySubscription(false);
      return false;
    }
    const isYearlyActive = await checkAcademyHasActiveYearlySubscription(supabase, academyId);
    setHasYearlySubscription(isYearlyActive);
    return isYearlyActive;
  }, [academyId]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!active) return;
      await Promise.all([fetchPayments(), fetchPlans(), fetchYearlySubscriptionStatus()]);
    };
    run();
    return () => {
      active = false;
    };
  }, [fetchPayments, fetchPlans, fetchYearlySubscriptionStatus]);

  const refreshAll = useCallback(async () => {
    if (onRefresh) {
      await onRefresh();
    }
    await Promise.all([fetchPayments(), fetchPlans(), fetchYearlySubscriptionStatus()]);
  }, [onRefresh, fetchPayments, fetchPlans, fetchYearlySubscriptionStatus]);

  const studentRows = useMemo(() => {
    return academyStudents.map((student) => {
      const rec = paymentsData[student.id];
      const expected = getExpectedFee(student, plansData);
      const isBeforeEnrollment = !rec && isMonthBeforeEnrollment(student, selectedMonth);
      const effectiveDueTarget = isBeforeEnrollment ? 0 : expected;
      const isPaid = checkIsPaid(rec?.status, rec?.amount, effectiveDueTarget);
      const isPartial = !isBeforeEnrollment && checkIsPartial(rec?.status, rec?.amount, expected);
      const rowCurrency = resolveCurrencyCode(student, academyCurrency, t, plansData);
      const paidAmount = rec ? Number(rec.amount) || 0 : 0;
      const remainingAmount = isBeforeEnrollment ? 0 : Math.max(0, expected - paidAmount);
      const notesText = (rec?.notes || '').trim();

      return {
        student,
        name: getStudentName(student),
        rec,
        expected,
        isBeforeEnrollment,
        isPaid,
        isPartial,
        rowCurrency,
        recordedMethod: rec?.payment_method,
        paidAmount,
        remainingAmount,
        notesText
      };
    });
  }, [academyStudents, paymentsData, plansData, selectedMonth, academyCurrency, t, getStudentName]);

  const summary = useMemo(() => {
    let totalCollected = 0;
    let totalPending = 0;
    let paidCount = 0;
    let partialCount = 0;
    let pendingCount = 0;

    studentRows.forEach((row) => {
      if (row.isBeforeEnrollment) return;
      if (row.isPaid) {
        paidCount += 1;
        totalCollected += row.rec ? row.paidAmount || row.expected : row.expected;
      } else if (row.isPartial) {
        partialCount += 1;
        totalCollected += row.paidAmount;
        totalPending += row.remainingAmount;
      } else {
        pendingCount += 1;
        totalPending += row.expected;
      }
    });

    return {
      total: studentRows.length,
      paidCount,
      partialCount,
      pendingCount,
      totalCollected,
      totalPending
    };
  }, [studentRows]);

  const filteredRows = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    const rawPhoneQuery = searchTerm.trim();

    return studentRows.filter((row) => {
      const matchesSearch =
        !q ||
        row.name.toLowerCase().includes(q) ||
        (row.student.phone || '').includes(rawPhoneQuery);

      if (statusFilter === 'paid') return matchesSearch && row.isPaid;
      if (statusFilter === 'partial') return matchesSearch && row.isPartial;
      if (statusFilter === 'pending') {
        return matchesSearch && !row.isBeforeEnrollment && !row.isPaid && !row.isPartial;
      }
      return matchesSearch;
    });
  }, [studentRows, searchTerm, statusFilter]);

  return {
    paymentsData,
    setPaymentsData,
    dbPaymentMethods,
    setDbPaymentMethods,
    plansData,
    hasYearlySubscription,
    loading,
    fetchPlans,
    fetchYearlySubscriptionStatus,
    refreshAll,
    getStudentName,
    formatMoney,
    studentRows,
    summary,
    filteredRows
  };
        }
