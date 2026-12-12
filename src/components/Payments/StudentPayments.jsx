import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CreditCard,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Building2,
  Target,
  Send,
  DollarSign,
  Layers
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { UI } from '@/theme/styles';
import PageLayout from '@/components/UI/PageLayout';
import Select from '@/components/UI/Select';
import Input from '@/components/UI/Input';
import Modal from '@/components/UI/Modal';
import { LANGUAGES_MAP, DEFAULT_LANGUAGE } from '@/constants/languages';
import { getCurrenciesMap } from '@/constants/currencies';
import {
  checkIsPaid,
  checkIsPartial,
  getExpectedFee,
  resolveStudentName,
  resolveCountryCode,
  resolveCurrencyCode,
  formatPaymentAmount,
  getPaymentMethodsForContext,
  buildPaymentReminderMessage,
  getAvailableChannelsForStudent,
  dispatchReminderChannel
} from '@/utils/paymentsHelpers';
import { checkAcademyHasActiveYearlySubscription } from '@/utils/subscriptionUtils';
import PaymentPlansManager from './PaymentPlansManager';

const RTL_LANGUAGES = new Set(['ar', 'ur']);

const ALLOWED_DB_PAYMENT_METHODS = new Set([
  'cash',
  'bank_transfer',
  'credit_card',
  'paypal',
  'stripe',
  'other'
]);

const getPaymentMethodLabel = (methodId, t) => {
  const labels = {
    cash: t('payments.methods.cash', 'نقدي'),
    bank_transfer: t('payments.methods.bankTransfer', 'تحويل بنكي'),
    credit_card: t('payments.methods.card', 'بطاقة ائتمان'),
    paypal: t('payments.methods.paypal', 'باي بال'),
    stripe: t('payments.methods.stripe', 'سترايب'),
    other: t('payments.methods.other', 'أخرى')
  };
  return labels[methodId] || methodId;
};

export default function StudentPayments({
  students = [],
  academyId,
  academyCurrency,
  academyCountry,
  academyName = '',
  academyPaymentMethods = [],
  onRefresh,
  isRtl: propIsRtl
}) {
  const { t, i18n } = useTranslation();
  const currentLang = (i18n.language || DEFAULT_LANGUAGE).split('-')[0].toLowerCase();
  const langDir = LANGUAGES_MAP[currentLang]?.dir;
  const isRtl =
    typeof propIsRtl === 'boolean'
      ? propIsRtl
      : langDir
      ? langDir === 'rtl'
      : RTL_LANGUAGES.has(currentLang);
  const activeDir = isRtl ? 'rtl' : 'ltr';

  const currencySymbol = useMemo(
    () => resolveCurrencyCode(null, academyCurrency, t),
    [academyCurrency, t]
  );

  const currenciesMap = useMemo(() => getCurrenciesMap(t), [t]);

  const getCurrentMonth = () => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  };

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [paymentsData, setPaymentsData] = useState({});
  const [dbPaymentMethods, setDbPaymentMethods] = useState([]);
  const [plansData, setPlansData] = useState({});
  const [hasYearlySubscription, setHasYearlySubscription] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showPlansView, setShowPlansView] = useState(false);

  const [isCollectOpen, setIsCollectOpen] = useState(false);
  const [collectStudent, setCollectStudent] = useState(null);
  const [collectAmount, setCollectAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentNotes, setPaymentNotes] = useState('');

  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState(false);
  const [selectedStudentForWA, setSelectedStudentForWA] = useState(null);
  const [waMessage, setWaMessage] = useState('');
  const [waTone, setWaTone] = useState('encouraging');
  const [waChannel, setWaChannel] = useState('whatsapp');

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

  const changeMonth = (delta) => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const date = new Date(year, month - 1 + delta, 1);
    setSelectedMonth(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`);
  };

  const formatMonthDisplay = useCallback(
    (monthStr) => {
      const [year, month] = monthStr.split('-');
      try {
        return new Date(Number(year), Number(month) - 1, 1).toLocaleDateString(currentLang, {
          month: 'long',
          year: 'numeric'
        });
      } catch {
        return `${year}-${month}`;
      }
    },
    [currentLang]
  );

  const fetchPayments = useCallback(async () => {
    if (!academyId) {
      setPaymentsData({});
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
      setShowPlansView(false);
      return;
    }
    const isYearlyActive = await checkAcademyHasActiveYearlySubscription(supabase, academyId);
    setHasYearlySubscription(isYearlyActive);
    if (!isYearlyActive) {
      setShowPlansView(false);
    }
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

  const plansMap = useMemo(() => plansData, [plansData]);

  const handleRefreshAll = useCallback(async () => {
    if (onRefresh) {
      await onRefresh();
    }
    await Promise.all([fetchPayments(), fetchPlans(), fetchYearlySubscriptionStatus()]);
  }, [onRefresh, fetchPayments, fetchPlans, fetchYearlySubscriptionStatus]);

  const handleOpenPlans = useCallback(() => {
    if (!hasYearlySubscription) return;
    setShowPlansView(true);
  }, [hasYearlySubscription]);

  const resolveMethodsList = useCallback(
    (studentCountryCode) => {
      const baseMethods = getPaymentMethodsForContext({
        countryCode: studentCountryCode,
        academyMethods: academyPaymentMethods,
        t
      });

      const mergedMap = new Map();
      baseMethods.forEach((m) => {
        if (ALLOWED_DB_PAYMENT_METHODS.has(m.id)) {
          mergedMap.set(m.id, m);
        }
      });

      dbPaymentMethods.forEach((id) => {
        if (ALLOWED_DB_PAYMENT_METHODS.has(id) && !mergedMap.has(id)) {
          mergedMap.set(id, { id, label: getPaymentMethodLabel(id, t) });
        }
      });

      return Array.from(mergedMap.values());
    },
    [academyPaymentMethods, dbPaymentMethods, t]
  );

  const openCollect = (student, record, expected) => {
    if (!academyId) return;
    setSaveError('');
    const studentCountryCode = resolveCountryCode(student, academyCountry);
    const methods = resolveMethodsList(studentCountryCode);
    const preferredMethod =
      record?.payment_method || student?.preferred_payment_method || methods[0]?.id || 'cash';
    const defaultMethod = ALLOWED_DB_PAYMENT_METHODS.has(preferredMethod)
      ? preferredMethod
      : methods[0]?.id || 'cash';

    setCollectStudent({
      id: student.id,
      name: getStudentName(student),
      expectedAmount: expected,
      countryCode: studentCountryCode,
      currency: resolveCurrencyCode(student, academyCurrency, t, plansMap),
      paymentMethods: methods,
      record
    });
    setCollectAmount(record ? String(record.amount ?? '') : String(expected ?? ''));
    setPaymentNotes(record?.notes || '');
    setPaymentMethod(defaultMethod);
    setIsCollectOpen(true);
  };

  const handleConfirmCollect = async () => {
    if (!collectStudent || !academyId) {
      setSaveError(
        t('payments.errors.missingContext', 'تعذر التحقق من بيانات الطالب أو الأكاديمية')
      );
      return;
    }

    setSaving(true);
    setSaveError('');

    try {
      const amountNum = parseFloat(collectAmount) || 0;
      const isCompletedPayment =
        amountNum >= collectStudent.expectedAmount && collectStudent.expectedAmount > 0;
      const status = isCompletedPayment ? 'completed' : 'pending';
      const safeMethod = ALLOWED_DB_PAYMENT_METHODS.has(paymentMethod) ? paymentMethod : 'cash';

      const payload = {
        ...(collectStudent.record?.id ? { id: collectStudent.record.id } : {}),
        student_id: collectStudent.id,
        academy_id: academyId,
        month: selectedMonth,
        amount: amountNum,
        currency: collectStudent.currency || currencySymbol,
        status,
        payment_method: safeMethod,
        notes: paymentNotes
      };

      const { data, error } = await supabase.from('payments').upsert(payload).select();
      if (error) throw error;

      if (data && data[0] && data[0].academy_id === academyId) {
        setPaymentsData((prev) => ({ ...prev, [collectStudent.id]: data[0] }));
        if (data[0].payment_method && ALLOWED_DB_PAYMENT_METHODS.has(data[0].payment_method)) {
          setDbPaymentMethods((prev) =>
            prev.includes(data[0].payment_method) ? prev : [...prev, data[0].payment_method]
          );
        }
        setIsCollectOpen(false);
      }
    } catch (err) {
      setSaveError(
        err?.message || t('payments.errors.saveFailed', 'حدث خطأ أثناء حفظ سجل الدفع')
      );
    } finally {
      setSaving(false);
    }
  };

  const generateWAMsg = useCallback(
    (student, toneType) => {
      const studentCurrency = resolveCurrencyCode(student, academyCurrency, t, plansMap);
      const feeFormatted = formatPaymentAmount(
        getExpectedFee(student, plansMap),
        studentCurrency,
        currentLang
      );
      const monthLabel = formatMonthDisplay(selectedMonth);

      return buildPaymentReminderMessage({
        student,
        amountText: feeFormatted,
        periodText: monthLabel,
        tone: toneType,
        academyName,
        isRtl,
        t
      });
    },
    [
      academyCurrency,
      t,
      plansMap,
      currentLang,
      formatMonthDisplay,
      selectedMonth,
      academyName,
      isRtl
    ]
  );

  const openWhatsApp = (student) => {
    const channels = getAvailableChannelsForStudent(student, t);
    const defaultChannel = channels[0]?.id || 'copy';
    setSelectedStudentForWA(student);
    setWaTone('encouraging');
    setWaChannel(defaultChannel);
    setWaMessage(generateWAMsg(student, 'encouraging'));
    setIsWhatsAppOpen(true);
  };

  const handleToneChange = (newTone) => {
    setWaTone(newTone);
    if (selectedStudentForWA) {
      setWaMessage(generateWAMsg(selectedStudentForWA, newTone));
    }
  };

  const handleSendWA = async () => {
    if (!selectedStudentForWA) return;
    const studentCountryCode = resolveCountryCode(selectedStudentForWA, academyCountry);
    await dispatchReminderChannel({
      channel: waChannel,
      student: selectedStudentForWA,
      countryCode: studentCountryCode,
      messageText: waMessage,
      subjectText: t('payments.reminder.subject', 'تذكير باشتراك')
    });
    setIsWhatsAppOpen(false);
  };

  const summary = useMemo(() => {
    let totalCollected = 0;
    let totalPending = 0;
    let paidCount = 0;
    let partialCount = 0;
    let pendingCount = 0;

    academyStudents.forEach((s) => {
      const rec = paymentsData[s.id];
      const expected = getExpectedFee(s, plansMap);
      if (checkIsPaid(rec?.status, rec?.amount, expected)) {
        paidCount += 1;
        totalCollected += Number(rec.amount) || expected;
      } else if (checkIsPartial(rec?.status, rec?.amount, expected)) {
        partialCount += 1;
        const paidPart = Number(rec.amount) || 0;
        totalCollected += paidPart;
        totalPending += Math.max(0, expected - paidPart);
      } else {
        pendingCount += 1;
        totalPending += expected;
      }
    });

    return {
      total: academyStudents.length,
      paidCount,
      partialCount,
      pendingCount,
      totalCollected,
      totalPending
    };
  }, [academyStudents, paymentsData, plansMap]);

  const filteredStudents = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return academyStudents.filter((s) => {
      const rec = paymentsData[s.id];
      const expected = getExpectedFee(s, plansMap);
      const name = getStudentName(s);
      const matchesSearch =
        !q ||
        name.toLowerCase().includes(q) ||
        (s.phone || '').includes(searchTerm.trim());

      const isPaid = checkIsPaid(rec?.status, rec?.amount, expected);
      const isPartial = checkIsPartial(rec?.status, rec?.amount, expected);

      if (statusFilter === 'paid') return matchesSearch && isPaid;
      if (statusFilter === 'partial') return matchesSearch && isPartial;
      if (statusFilter === 'pending') return matchesSearch && !isPaid && !isPartial;
      return matchesSearch;
    });
  }, [academyStudents, paymentsData, plansMap, searchTerm, statusFilter, getStudentName]);

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
  };

  const hasActiveFilters = searchTerm.trim() !== '' || statusFilter !== 'all';

  const statusOptions = useMemo(
    () => [
      { label: t('payments.filter_all', 'جميع الحالات'), value: 'all' },
      { label: t('payments.status.paid', 'مدفوع'), value: 'paid' },
      { label: t('payments.status.partial', 'مدفوع جزئياً'), value: 'partial' },
      { label: t('payments.status.pending', 'مستحق'), value: 'pending' }
    ],
    [t]
  );

  if (!academyId) {
    return (
      <div dir={activeDir} className="p-6 text-center text-sm text-semantic-textSecondary">
        {t('payments.missingAcademy', 'يرجى تحديد الأكاديمية لعرض سجل الاشتراكات والمدفوعات.')}
      </div>
    );
  }

  if (showPlansView && hasYearlySubscription) {
    return (
      <div dir={activeDir} className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setShowPlansView(false);
              fetchPlans();
            }}
            className={`${UI.btnSecondary} w-auto px-4`}
          >
            {isRtl ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            <span>{t('payments.backToPayments', 'العودة إلى اشتراكات الطلاب')}</span>
          </button>
        </div>

        <PaymentPlansManager
          dir={activeDir}
          academyId={academyId}
          academyCurrency={currencySymbol}
        />
      </div>
    );
  }

  const collectMethodsList = collectStudent?.paymentMethods?.length
    ? collectStudent.paymentMethods
    : resolveMethodsList(resolveCountryCode(null, academyCountry));

  const waChannelsList = getAvailableChannelsForStudent(selectedStudentForWA, t);

  const getWaSendLabel = () => {
    if (waChannel === 'telegram') {
      return t('payments.channels.sendTelegram', 'إرسال عبر تليجرام');
    }
    if (waChannel === 'email') {
      return t('payments.channels.sendEmail', 'إرسال عبر البريد الإلكتروني');
    }
    if (waChannel === 'copy') {
      return t('payments.channels.copyMessage', 'نسخ الرسالة');
    }
    return t('payments.whatsapp.send', 'إرسال عبر واتساب');
  };

  return (
    <>
      <PageLayout
        title={t('payments.title', 'اشتراكات الطلاب والمدفوعات')}
        subtitle={t(
          'payments.subtitle',
          'متابعة المدفوعات والمستحقات الشهرية وإدارة السجلات المالية للأكاديمية'
        )}
        icon={DollarSign}
        actionButtonText={hasYearlySubscription ? t('payments.managePlans', 'خطط الأسعار') : undefined}
        onActionButtonClick={hasYearlySubscription ? handleOpenPlans : undefined}
        statsGrid={
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            <div
              onClick={() => setStatusFilter('all')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                statusFilter === 'all'
                  ? 'border-semantic-actionPrimary ring-1 ring-semantic-actionPrimary'
                  : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
              }`}
            >
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-actionPrimary" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('payments.stats.totalStudents', 'إجمالي الطلاب')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-textPrimary mt-1">
                {summary.total}
              </p>
            </div>

            <div
              onClick={() => setStatusFilter('paid')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                statusFilter === 'paid'
                  ? 'border-semantic-success ring-1 ring-semantic-success'
                  : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
              }`}
            >
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-success" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('payments.stats.collected', 'إجمالي المدفوع')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-success mt-1 whitespace-nowrap">
                {formatMoney(summary.totalCollected)} {currencySymbol}
              </p>
            </div>

            <div
              onClick={() => setStatusFilter('pending')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                statusFilter === 'pending'
                  ? 'border-semantic-error ring-1 ring-semantic-error'
                  : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
              }`}
            >
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-error" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('payments.stats.pending', 'المبالغ المستحقة')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-error mt-1 whitespace-nowrap">
                {formatMoney(summary.totalPending)} {currencySymbol}
              </p>
            </div>

            <div
              onClick={() => setStatusFilter('partial')}
              className={`bg-semantic-surfaceCard border rounded-xl p-2.5 sm:p-3 text-center relative overflow-hidden shadow-sm cursor-pointer transition-all ${
                statusFilter === 'partial'
                  ? 'border-semantic-warning ring-1 ring-semantic-warning'
                  : 'border-semantic-borderCard hover:border-semantic-borderCard/80'
              }`}
            >
              <div className="absolute top-0 start-0 end-0 h-1 bg-semantic-warning" />
              <p className="text-[10px] sm:text-xs text-semantic-textSecondary whitespace-nowrap font-medium">
                {t('payments.status.partial', 'مدفوع جزئياً')}
              </p>
              <p className="text-base sm:text-xl font-bold text-semantic-warning mt-1">
                {summary.partialCount}
              </p>
            </div>
          </div>
        }
        searchQuery={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder={t('payments.searchPlaceholder', 'بحث باسم الطالب...')}
        filtersChildren={
          <>
            <div className="relative z-40 col-span-1">
              <Select
                value={statusFilter}
                onChange={(val) => setStatusFilter(val)}
                options={statusOptions}
                placeholder={t('payments.filter_all', 'جميع الحالات')}
              />
            </div>

            <div className="relative z-30 col-span-1 flex items-center justify-between bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl px-2 h-[44px]">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                className="p-1.5 text-semantic-textSecondary hover:text-semantic-textPrimary bg-transparent border-0 cursor-pointer"
              >
                {isRtl ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
              </button>
              <span className="text-xs font-bold text-semantic-textPrimary px-2 whitespace-nowrap">
                {formatMonthDisplay(selectedMonth)}
              </span>
              <button
                type="button"
                onClick={() => changeMonth(1)}
                className="p-1.5 text-semantic-textSecondary hover:text-semantic-textPrimary bg-transparent border-0 cursor-pointer"
              >
                {isRtl ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
              </button>
            </div>

            {hasYearlySubscription && (
              <div className="relative z-20 col-span-2 md:col-span-1 flex items-center justify-center bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl px-3 h-[44px]">
                <button
                  type="button"
                  onClick={handleOpenPlans}
                  className="w-full text-xs font-bold text-semantic-actionPrimary hover:text-semantic-actionPrimaryHover inline-flex items-center justify-center gap-1.5 bg-transparent border-0 cursor-pointer whitespace-nowrap"
                >
                  <Layers size={14} />
                  <span>{t('payments.managePlans', 'خطط الأسعار')}</span>
                </button>
              </div>
            )}
          </>
        }
        totalCount={summary.total}
        filteredCount={filteredStudents.length}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
        onRefresh={handleRefreshAll}
        countUnitText={t('students.unit', 'طالب')}
        isLoading={loading}
        isRtl={isRtl}
        t={t}
      >
        {filteredStudents.length === 0 ? (
          <div className="text-center py-12 bg-semantic-surfaceCard rounded-2xl border border-semantic-borderCard space-y-2">
            <DollarSign className="w-10 h-10 text-semantic-textSecondary mx-auto" />
            <p className="text-semantic-textPrimary font-medium text-sm">
              {t('payments.empty', 'لا توجد سجلات مطابقة لمعايير البحث أو التصفية.')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 relative z-0">
            {filteredStudents.map((s) => {
              const rec = paymentsData[s.id];
              const expected = getExpectedFee(s, plansMap);
              const isPaid = checkIsPaid(rec?.status, rec?.amount, expected);
              const isPartial = checkIsPartial(rec?.status, rec?.amount, expected);
              const rowCurrency = resolveCurrencyCode(s, academyCurrency, t, plansMap);
              const recordedMethod = rec?.payment_method;

              return (
                <div
                  key={s.id}
                  className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 shadow-sm hover:border-semantic-actionPrimary/50 transition-all flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-semantic-textPrimary truncate m-0">
                        {getStudentName(s)}
                      </h3>
                      <p className="text-xs font-bold text-semantic-textSecondary mt-1 mb-0">
                        {t('payments.table.fee', 'قيمة الاشتراك')}:{' '}
                        <span className="text-semantic-actionPrimary">
                          {formatMoney(expected, rowCurrency)} {rowCurrency}
                        </span>
                      </p>
                      {recordedMethod && (
                        <p className="text-[11px] text-semantic-textSecondary mt-0.5 mb-0">
                          {t('payments.collectModal.paymentMethod', 'طريقة الدفع')}:{' '}
                          <span className="font-semibold text-semantic-textPrimary">
                            {getPaymentMethodLabel(recordedMethod, t)}
                          </span>
                        </p>
                      )}
                    </div>

                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold shrink-0 border ${
                        isPaid
                          ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder'
                          : isPartial
                            ? 'bg-semantic-actionPrimary/15 text-semantic-actionPrimary border-semantic-actionPrimary/40'
                            : 'bg-semantic-dangerBg text-semantic-danger border-semantic-danger/30'
                      }`}
                    >
                      {isPaid
                        ? t('payments.status.paid', 'مدفوع')
                        : isPartial
                          ? t('payments.status.partial', 'مدفوع جزئياً')
                          : t('payments.status.pending', 'مستحق')}
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-semantic-borderCard">
                    <button
                      type="button"
                      onClick={() => openCollect(s, rec, expected)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                        isPaid
                          ? 'bg-semantic-surfaceSecondary text-semantic-textPrimary border border-semantic-borderInput hover:border-semantic-borderHover'
                          : 'bg-semantic-actionPrimary hover:bg-semantic-actionPrimaryHover text-semantic-textPrimary border-0'
                      }`}
                    >
                      <CreditCard size={14} />
                      <span>
                        {isPaid
                          ? t('payments.actions.edit', 'تعديل')
                          : t('payments.actions.collect', 'تحصيل')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openWhatsApp(s)}
                      className="px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap bg-semantic-successBg text-semantic-success border border-semantic-successBorder hover:bg-semantic-success/20 transition-all cursor-pointer"
                    >
                      <MessageSquare size={14} />
                      <span>{t('payments.actions.notify', 'إشعار')}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </PageLayout>

      <Modal
        open={isCollectOpen}
        onClose={() => setIsCollectOpen(false)}
        title={t('payments.collectModal.title', 'تسجيل دفعة اشتراك')}
      >
        <div dir={activeDir} className="space-y-3">
          <Input
            label={t('payments.collectModal.studentLabel', 'الطالب')}
            type="text"
            disabled
            value={collectStudent?.name || ''}
          />

          <Input
            label={t('payments.collectModal.amountLabel', {
              defaultValue: 'المبلغ المدفوع ({{currency}})',
              currency: collectStudent?.currency || currencySymbol
            })}
            type="number"
            value={collectAmount}
            onChange={(e) => setCollectAmount(e.target.value)}
            style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--color-success)' }}
          />

          <div>
            <label className="block text-xs font-semibold text-semantic-actionPrimary mb-1.5">
              {t('payments.collectModal.paymentMethod', 'طريقة الدفع')}
            </label>
            <div className="flex gap-2 flex-wrap">
              {collectMethodsList.map((m) => {
                const isSelected = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`flex-1 min-w-[90px] py-2 px-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-semantic-actionPrimary text-semantic-textPrimary border-semantic-actionPrimary'
                        : 'bg-semantic-surfaceInput text-semantic-textSecondary border-semantic-borderInput hover:border-semantic-borderHover'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <Input
            label={t('payments.collectModal.notesLabel', 'ملاحظات')}
            as="textarea"
            value={paymentNotes}
            onChange={(e) => setPaymentNotes(e.target.value)}
            rows={2}
          />

          {saveError && <p className={UI.errorText}>{saveError}</p>}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={handleConfirmCollect}
              className={`${UI.btnEmerald} flex-1`}
            >
              {saving
                ? t('payments.collectModal.saving', 'جاري الحفظ...')
                : t('payments.collectModal.save', 'حفظ الدفعة')}
            </button>
            <button
              type="button"
              onClick={() => setIsCollectOpen(false)}
              className={`${UI.btnSecondary} w-auto px-5`}
            >
              {t('common.cancel', 'إلغاء')}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={isWhatsAppOpen}
        onClose={() => setIsWhatsAppOpen(false)}
        title={t('payments.whatsapp.title', 'مراجعة نص الإشعار')}
      >
        <div dir={activeDir} className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {[
              {
                id: 'encouraging',
                label: t('payments.whatsapp.tones.friendly', 'ودية'),
                icon: Sparkles
              },
              {
                id: 'official',
                label: t('payments.whatsapp.tones.official', 'رسمية'),
                icon: Building2
              },
              {
                id: 'direct',
                label: t('payments.whatsapp.tones.direct', 'مباشرة'),
                icon: Target
              }
            ].map((tItem) => {
              const IconComponent = tItem.icon;
              const isSelected = waTone === tItem.id;
              return (
                <button
                  key={tItem.id}
                  type="button"
                  onClick={() => handleToneChange(tItem.id)}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder'
                      : 'bg-semantic-surfaceInput text-semantic-textSecondary border-semantic-borderInput hover:border-semantic-borderHover'
                  }`}
                >
                  <IconComponent size={16} />
                  <span>{tItem.label}</span>
                </button>
              );
            })}
          </div>

          <div>
            <label className="block text-xs font-semibold text-semantic-actionPrimary mb-1.5">
              {t('payments.channels.selectChannel', 'قناة التواصل')}
            </label>
            <div className="flex gap-2 flex-wrap">
              {waChannelsList.map((ch) => {
                const isSelected = waChannel === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setWaChannel(ch.id)}
                    className={`py-1.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-semantic-actionPrimary text-semantic-textPrimary border-semantic-actionPrimary'
                        : 'bg-semantic-surfaceInput text-semantic-textSecondary border-semantic-borderInput hover:border-semantic-borderHover'
                    }`}
                  >
                    {ch.label}
                  </button>
                );
              })}
            </div>
          </div>

          <Input
            as="textarea"
            value={waMessage}
            onChange={(e) => setWaMessage(e.target.value)}
            rows={6}
            style={{ lineHeight: 1.6 }}
          />

          <div className="flex items-center gap-2.5">
            <button type="button" onClick={handleSendWA} className={`${UI.btnEmerald} flex-1`}>
              <Send size={16} />
              <span>{getWaSendLabel()}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsWhatsAppOpen(false)}
              className={`${UI.btnSecondary} w-auto px-5`}
            >
              {t('common.cancel', 'إلغاء')}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
