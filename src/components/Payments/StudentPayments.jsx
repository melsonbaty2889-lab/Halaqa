import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { UI } from '@/theme/styles';
import Card from '@/components/UI/Card';
import Input from '@/components/UI/Input';
import Modal from '@/components/UI/Modal';
import { Table, THead, TBody, TR, TH, TD } from '@/components/UI/Table';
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
  DollarSign
} from 'lucide-react';

const RTL_LANGUAGES = new Set(['ar', 'ur']);

export default function StudentPayments({
  students = [],
  academyId,
  academyCurrency,
  academyCountry,
  academyName = '',
  academyPaymentMethods = []
}) {
  const { t, i18n } = useTranslation();
  const currentLang = (i18n.language || DEFAULT_LANGUAGE).split('-')[0].toLowerCase();
  const langDir = LANGUAGES_MAP[currentLang]?.dir;
  const isRtl = langDir ? langDir === 'rtl' : RTL_LANGUAGES.has(currentLang);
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
          .select('id, student_id, academy_id, amount, currency, status, notes, payment_method')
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
    const studentCountryCode = resolveCountryCode(student, academyCountry);
    const methods = getPaymentMethodsForContext({
      countryCode: studentCountryCode,
      academyMethods: academyPaymentMethods,
      t
    });
    const defaultMethod =
      record?.payment_method || student?.preferred_payment_method || methods[0]?.id || 'cash';

    setCollectStudent({
      id: student.id,
      name: getStudentName(student),
      expectedAmount: expected,
      countryCode: studentCountryCode,
      currency: resolveCurrencyCode(student, academyCurrency, t),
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
        currency: collectStudent.currency || currencySymbol,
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
      const studentCurrency = resolveCurrencyCode(student, academyCurrency, t);
      const feeFormatted = formatPaymentAmount(
        getExpectedFee(student),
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
    [academyCurrency, t, currentLang, formatMonthDisplay, selectedMonth, academyName, isRtl]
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
      <div dir={activeDir} className="p-6 text-center text-sm text-semantic-textSecondary">
        {t('payments.missingAcademy', 'يرجى تحديد الأكاديمية لعرض سجل الاشتراكات والمدفوعات.')}
      </div>
    );
  }

  const collectMethodsList = collectStudent?.paymentMethods?.length
    ? collectStudent.paymentMethods
    : getPaymentMethodsForContext({
        countryCode: resolveCountryCode(null, academyCountry),
        academyMethods: academyPaymentMethods,
        t
      });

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
    <div dir={activeDir} className="p-3 sm:p-4 text-semantic-textPrimary space-y-5">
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
        <Card className="border-semantic-successBorder/50">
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
        </Card>

        <Card className="border-semantic-actionPrimary/40">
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
        </Card>
      </div>

      <Card className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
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
          <div className="flex-1 min-w-[170px]">
            <Input
              type="text"
              placeholder={t('payments.searchPlaceholder', 'بحث باسم الطالب...')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              startIcon={<Search size={15} />}
              style={{ marginBottom: 0 }}
            />
          </div>

          <div className="flex items-center justify-between bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl px-1.5 h-[44px] shrink-0">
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
      </Card>

      <Card className="p-0 overflow-hidden">
        {loading ? (
          <div className="p-9 text-center text-sm text-semantic-textSecondary">
            {t('payments.loading', 'جاري تحميل السجلات...')}
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="p-12 text-center text-sm text-semantic-textMuted">
            {t('payments.empty', 'لا توجد سجلات مطابقة لمعايير البحث أو التصفية.')}
          </div>
        ) : (
          <Table className="min-w-[560px]">
            <THead>
              <TR className="bg-semantic-surfaceInput">
                <TH>{t('payments.table.student', 'الطالب')}</TH>
                <TH>{t('payments.table.fee', 'قيمة الاشتراك')}</TH>
                <TH>{t('payments.table.status', 'حالة الدفع')}</TH>
                <TH className="text-center">{t('payments.table.actions', 'الإجراءات والتواصل')}</TH>
              </TR>
            </THead>
            <TBody>
              {filteredStudents.map((s) => {
                const rec = paymentsData[s.id];
                const isPaid = checkIsPaid(rec?.status);
                const isPartial = checkIsPartial(rec?.status);
                const expected = getExpectedFee(s);
                const rowCurrency = resolveCurrencyCode(s, academyCurrency, t);

                return (
                  <TR
                    key={s.id}
                    className="hover:bg-semantic-surfaceSecondary/40 transition-colors"
                  >
                    <TD className="font-bold">{getStudentName(s)}</TD>
                    <TD className="text-semantic-textSecondary font-semibold">
                      {formatMoney(expected, rowCurrency)} {rowCurrency}
                    </TD>
                    <TD>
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
                    </TD>
                    <TD className="text-center">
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
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>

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
    </div>
  );
}
