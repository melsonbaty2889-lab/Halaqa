import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { UI } from '@/theme/styles';
import {
  CreditCard,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  Search,
  Sparkles,
  Building2,
  Target,
  CheckCircle2,
  AlertCircle,
  Send,
  X,
  DollarSign
} from 'lucide-react';

const RTL_LANGUAGES = new Set(['ar', 'ur']);

const checkIsPaid = (status) => status === 'paid' || status === 'مدفوع';
const checkIsPartial = (status) => status === 'partially_paid' || status === 'مدفوع جزئياً';

const getExpectedFee = (student) => {
  if (!student) return 0;
  const rawFee =
    student.monthly_fee ??
    student.fee ??
    student.subscription_fee ??
    student.plan_price ??
    0;
  const num = Number(rawFee);
  return Number.isFinite(num) && num > 0 ? num : 0;
};

export default function StudentPayments({ students = [], academyId, academyCurrency }) {
  const { t, i18n } = useTranslation();
  const currentLang = (i18n.language || 'ar').split('-')[0].toLowerCase();
  const isRtl = RTL_LANGUAGES.has(currentLang);

  const currencySymbol = academyCurrency || 'USD';

  const getCurrentMonth = () => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  };

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [paymentsData, setPaymentsData] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const [isCollectOpen, setIsCollectOpen] = useState(false);
  const [collectStudent, setCollectStudent] = useState(null);
  const [collectAmount, setCollectAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentNotes, setPaymentNotes] = useState('');

  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState(false);
  const [selectedStudentForWA, setSelectedStudentForWA] = useState(null);
  const [waMessage, setWaMessage] = useState('');
  const [waTone, setWaTone] = useState('encouraging');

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
    (student) => {
      if (!student || !student.name) return '';
      if (typeof student.name === 'object') {
        return student.name[currentLang] || student.name.en || student.name.ar || '';
      }
      return String(student.name);
    },
    [currentLang]
  );

  const formatMoney = useCallback((amount) => {
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(
      Number(amount) || 0
    );
  }, []);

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

  useEffect(() => {
    let active = true;
    const fetchPayments = async () => {
      if (!academyId) {
        if (active) {
          setPaymentsData({});
          setLoading(false);
        }
        return;
      }
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('payments')
          .select('id, student_id, academy_id, amount, status, notes, payment_method')
          .eq('month', selectedMonth)
          .eq('academy_id', academyId);

        if (!error && data && active) {
          const mapped = {};
          data.forEach((r) => {
            if (r.academy_id === academyId) {
              mapped[r.student_id] = r;
            }
          });
          setPaymentsData(mapped);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchPayments();
    return () => {
      active = false;
    };
  }, [selectedMonth, academyId]);

  const openCollect = (student, record, expected) => {
    if (!academyId) return;
    setSaveError('');
    setCollectStudent({
      id: student.id,
      name: getStudentName(student),
      expectedAmount: expected,
      record
    });
    setCollectAmount(record ? String(record.amount ?? '') : String(expected ?? ''));
    setPaymentNotes(record?.notes || '');
    setPaymentMethod(record?.payment_method || 'cash');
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
      let status = 'pending';
      if (amountNum >= collectStudent.expectedAmount && collectStudent.expectedAmount > 0) {
        status = 'paid';
      } else if (amountNum > 0) {
        status = 'partially_paid';
      }

      const payload = {
        ...(collectStudent.record?.id ? { id: collectStudent.record.id } : {}),
        student_id: collectStudent.id,
        academy_id: academyId,
        month: selectedMonth,
        amount: amountNum,
        status,
        payment_method: paymentMethod,
        notes: paymentNotes
      };

      const { data, error } = await supabase.from('payments').upsert(payload).select();
      if (error) throw error;

      if (data && data[0] && data[0].academy_id === academyId) {
        setPaymentsData((prev) => ({ ...prev, [collectStudent.id]: data[0] }));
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
      const name = getStudentName(student);
      const month = formatMonthDisplay(selectedMonth);
      const fee = formatMoney(getExpectedFee(student));

      if (toneType === 'official') {
        return t('payments.whatsapp.officialTemplate', {
          defaultValue:
            'إشعار اشتراك رسمي\n\nالسادة أولياء الأمور،\nنحيطكم علماً بأن اشتراك الطالب/ة ({{name}}) للفترة ({{month}}) مستحق بقيمة ({{amount}} {{currency}}).\nيرجى استكمال التسوية في الموعد المناسب لضمان استمرار المتابعة.\n\n— إدارة الأكاديمية',
          name,
          month,
          amount: fee,
          currency: currencySymbol
        });
      }
      if (toneType === 'direct') {
        return t('payments.whatsapp.directTemplate', {
          defaultValue:
            'تذكير بالاشتراك\n\nاشتراك الفترة ({{month}}) الخاص بالطالب/ة ({{name}}) بقيمة ({{amount}} {{currency}}).\nيرجى السداد لمتابعة الحصص والمواعيد.\n\n— إدارة الأكاديمية',
          name,
          month,
          amount: fee,
          currency: currencySymbol
        });
      }
      return t('payments.whatsapp.encouragingTemplate', {
        defaultValue:
          'السلام عليكم ورحمة الله وبركاته،\n\nنذكركم باستحقاق اشتراك الطالب/ة ({{name}}) للفترة ({{month}}) بقيمة ({{amount}} {{currency}}).\nنسعد دائماً بمتابعتكم وتعاونكم.\n\n— إدارة الأكاديمية',
        name,
        month,
        amount: fee,
        currency: currencySymbol
      });
    },
    [t, getStudentName, formatMonthDisplay, selectedMonth, formatMoney, currencySymbol]
  );

  const openWhatsApp = (student) => {
    setSelectedStudentForWA(student);
    setWaTone('encouraging');
    setWaMessage(generateWAMsg(student, 'encouraging'));
    setIsWhatsAppOpen(true);
  };

  const handleToneChange = (newTone) => {
    setWaTone(newTone);
    if (selectedStudentForWA) setWaMessage(generateWAMsg(selectedStudentForWA, newTone));
  };

  const handleSendWA = () => {
    const phone = String(selectedStudentForWA?.parent_phone || '')
      .trim()
      .replace(/[^\d]/g, '');
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(waMessage)}`, '_blank');
    setIsWhatsAppOpen(false);
  };

  let totalCollected = 0;
  let totalPending = 0;

  academyStudents.forEach((s) => {
    const rec = paymentsData[s.id];
    const expected = getExpectedFee(s);
    if (checkIsPaid(rec?.status)) {
      totalCollected += Number(rec.amount) || expected;
    } else if (checkIsPartial(rec?.status)) {
      const paidPart = Number(rec.amount) || 0;
      totalCollected += paidPart;
      totalPending += Math.max(0, expected - paidPart);
    } else {
      totalPending += expected;
    }
  });

  const filteredStudents = academyStudents.filter((s) => {
    const rec = paymentsData[s.id];
    const name = getStudentName(s);
    const matches = name.toLowerCase().includes(searchTerm.toLowerCase());
    const isPaid = checkIsPaid(rec?.status);
    if (activeTab === 'paid') return matches && isPaid;
    if (activeTab === 'pending') return matches && !isPaid;
    return matches;
  });

  if (!academyId) {
    return (
      <div dir={isRtl ? 'rtl' : 'ltr'} className="p-6 text-center text-sm text-semantic-textSecondary">
        {t('payments.missingAcademy', 'يرجى تحديد الأكاديمية لعرض سجل الاشتراكات والمدفوعات.')}
      </div>
    );
  }

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="p-3 sm:p-4 text-semantic-textPrimary space-y-5">
      <div className="border-b border-semantic-borderCard pb-4">
        <h2 className="text-xl md:text-2xl font-extrabold text-semantic-actionPrimary flex items-center gap-2 m-0">
          <DollarSign size={22} className="text-semantic-actionPrimary shrink-0" />
          <span>{t('payments.title', 'اشتراكات الطلاب والمدفوعات')}</span>
        </h2>
        <p className="text-sm text-semantic-textSecondary mt-1 mb-0">
          {t(
            'payments.subtitle',
            'متابعة المدفوعات والمستحقات الشهرية وإدارة السجلات المالية للأكاديمية'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className={`${UI.card} border-semantic-successBorder/50`}>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-bold text-semantic-success">
              {t('payments.stats.collected', 'إجمالي المدفوع')}
            </span>
            <CheckCircle2 size={18} className="text-semantic-success shrink-0" />
          </div>
          <div className="text-2xl font-extrabold text-semantic-success whitespace-nowrap">
            {formatMoney(totalCollected)}{' '}
            <span className="text-xs font-bold text-semantic-textSecondary">{currencySymbol}</span>
          </div>
        </div>

        <div className={`${UI.card} border-semantic-actionPrimary/40`}>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-bold text-semantic-actionPrimary">
              {t('payments.stats.pending', 'المبالغ المستحقة')}
            </span>
            <AlertCircle size={18} className="text-semantic-actionPrimary shrink-0" />
          </div>
          <div className="text-2xl font-extrabold text-semantic-actionPrimary whitespace-nowrap">
            {formatMoney(totalPending)}{' '}
            <span className="text-xs font-bold text-semantic-textSecondary">{currencySymbol}</span>
          </div>
        </div>
      </div>

      <div className={`${UI.card} flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between`}>
        <div className="flex items-center gap-1.5 bg-semantic-surfaceInput p-1 rounded-xl border border-semantic-borderInput w-fit">
          {[
            {
              id: 'all',
              label: t('payments.tabs.allWithCount', {
                defaultValue: 'الكل ({{count}})',
                count: academyStudents.length
              })
            },
            { id: 'paid', label: t('payments.tabs.paid', 'مدفوع') },
            { id: 'pending', label: t('payments.tabs.pending', 'مستحق') }
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer border-0 ${
                  isActive
                    ? 'bg-semantic-actionPrimary text-semantic-textPrimary'
                    : 'bg-transparent text-semantic-textSecondary hover:text-semantic-textPrimary'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto lg:min-w-[440px]">
          <div className="relative flex-1 min-w-[170px]">
            <Search
              size={15}
              className={`absolute top-1/2 -translate-y-1/2 text-semantic-textMuted ${
                isRtl ? 'end-3' : 'start-3'
              }`}
            />
            <input
              type="text"
              placeholder={t('payments.searchPlaceholder', 'بحث باسم الطالب...')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`${UI.input} ${isRtl ? 'pe-9' : 'ps-9'}`}
            />
          </div>

          <div className="flex items-center justify-between bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl px-1.5 h-[2.375rem] shrink-0">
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
        </div>
      </div>

      <div className={`${UI.card} p-0 overflow-hidden`}>
        {loading ? (
          <div className="p-9 text-center text-sm text-semantic-textSecondary">
            {t('payments.loading', 'جاري تحميل السجلات...')}
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="p-12 text-center text-sm text-semantic-textMuted">
            {t('payments.empty', 'لا توجد سجلات مطابقة لمعايير البحث أو التصفية.')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-start">
              <thead>
                <tr className="border-b border-semantic-borderCard bg-semantic-surfaceInput text-semantic-textSecondary text-xs">
                  <th className="py-3.5 px-4 font-bold whitespace-nowrap text-start">
                    {t('payments.table.student', 'الطالب')}
                  </th>
                  <th className="py-3.5 px-4 font-bold whitespace-nowrap text-start">
                    {t('payments.table.fee', 'قيمة الاشتراك')}
                  </th>
                  <th className="py-3.5 px-4 font-bold whitespace-nowrap text-start">
                    {t('payments.table.status', 'حالة الدفع')}
                  </th>
                  <th className="py-3.5 px-4 font-bold whitespace-nowrap text-center">
                    {t('payments.table.actions', 'الإجراءات والتواصل')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((s) => {
                  const rec = paymentsData[s.id];
                  const isPaid = checkIsPaid(rec?.status);
                  const isPartial = checkIsPartial(rec?.status);
                  const expected = getExpectedFee(s);

                  return (
                    <tr
                      key={s.id}
                      className="border-b border-semantic-borderCard last:border-b-0 text-sm hover:bg-semantic-surfaceSecondary/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 text-semantic-textPrimary font-bold">
                        {getStudentName(s)}
                      </td>
                      <td className="py-3.5 px-4 text-semantic-textSecondary font-semibold whitespace-nowrap">
                        {formatMoney(expected)} {currencySymbol}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-extrabold inline-block border ${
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
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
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
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isCollectOpen && (
        <div className="fixed inset-0 z-50 bg-dark-bg/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`${UI.card} w-full max-w-md space-y-4`}>
            <div className="flex items-center justify-between gap-2 border-b border-semantic-borderCard pb-3">
              <h3 className="m-0 text-lg font-extrabold text-semantic-actionPrimary">
                {t('payments.collectModal.title', 'تسجيل دفعة اشتراك')}
              </h3>
              <button
                type="button"
                onClick={() => setIsCollectOpen(false)}
                className="p-1 text-semantic-textSecondary hover:text-semantic-textPrimary bg-transparent border-0 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-semantic-textSecondary mb-1.5">
                {t('payments.collectModal.studentLabel', 'الطالب')}
              </label>
              <input
                type="text"
                disabled
                value={collectStudent?.name || ''}
                className={`${UI.input} font-bold`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-semantic-textSecondary mb-1.5">
                {t('payments.collectModal.amountLabel', {
                  defaultValue: 'المبلغ المدفوع ({{currency}})',
                  currency: currencySymbol
                })}
              </label>
              <input
                type="number"
                value={collectAmount}
                onChange={(e) => setCollectAmount(e.target.value)}
                className={`${UI.input} text-base font-extrabold text-semantic-success`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-semantic-textSecondary mb-1.5">
                {t('payments.collectModal.notesLabel', 'ملاحظات')}
              </label>
              <textarea
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                rows={2}
                className={`${UI.input} h-auto py-2 resize-none`}
              />
            </div>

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
        </div>
      )}

      {isWhatsAppOpen && (
        <div className="fixed inset-0 z-50 bg-dark-bg/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`${UI.card} w-full max-w-md space-y-4`}>
            <div className="flex items-center justify-between gap-2 border-b border-semantic-borderCard pb-3">
              <h3 className="m-0 text-lg font-extrabold text-semantic-success flex items-center gap-2">
                <MessageSquare size={20} />
                <span>{t('payments.whatsapp.title', 'مراجعة نص الإشعار')}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsWhatsAppOpen(false)}
                className="p-1 text-semantic-textSecondary hover:text-semantic-textPrimary bg-transparent border-0 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'encouraging', label: t('payments.whatsapp.tones.friendly', 'ودية'), icon: Sparkles },
                { id: 'official', label: t('payments.whatsapp.tones.official', 'رسمية'), icon: Building2 },
                { id: 'direct', label: t('payments.whatsapp.tones.direct', 'مباشرة'), icon: Target }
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
              <textarea
                value={waMessage}
                onChange={(e) => setWaMessage(e.target.value)}
                rows={6}
                className={`${UI.input} h-auto py-3 leading-relaxed resize-none`}
              />
            </div>

            <div className="flex items-center gap-2.5">
              <button type="button" onClick={handleSendWA} className={`${UI.btnEmerald} flex-1`}>
                <Send size={16} />
                <span>{t('payments.whatsapp.send', 'إرسال عبر واتساب')}</span>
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
        </div>
      )}
    </div>
  );
}
