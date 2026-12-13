import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { UI } from '@/theme/styles';
import Card from '@/components/UI/Card';
import Input from '@/components/UI/Input';
import Select from '@/components/UI/Select';
import { LANGUAGES_MAP, DEFAULT_LANGUAGE } from '@/constants/languages';
import { getCurrencies } from '@/constants/currencies';
import { resolveCurrencyCode } from '@/utils/paymentsHelpers';
import { checkAcademyHasActiveYearlySubscription } from '@/utils/subscriptionUtils';
import {
  CreditCard,
  Plus,
  Save,
  CheckCircle2,
  AlertCircle,
  Archive,
  Edit3,
  X,
  Lock,
  SlidersHorizontal
} from 'lucide-react';

const RTL_LANGUAGES = new Set(['ar', 'ur']);
const SUPPORTED_LANG_CODES = ['ar', 'en', 'fr', 'tr', 'ur', 'id'];

const resolvePlanName = (rawName, currentLang, isRtl) => {
  if (!rawName) return '';
  if (typeof rawName === 'string') return rawName;
  if (typeof rawName === 'object') {
    return (
      rawName[currentLang] ||
      (isRtl ? rawName.ar || rawName.en : rawName.en || rawName.ar) ||
      rawName.fr ||
      rawName.tr ||
      rawName.ur ||
      rawName.id ||
      Object.values(rawName).find((v) => typeof v === 'string' && v.trim() !== '') ||
      ''
    );
  }
  return '';
};

const normalizeCurrencyCode = (rawCode, fallbackCode, t) => {
  const resolved = resolveCurrencyCode(null, rawCode || fallbackCode, t);
  const clean = String(resolved || fallbackCode || 'EGP')
    .trim()
    .toUpperCase();
  const match = clean.match(/\b[A-Z]{3}\b/);
  return match ? match[0] : 'EGP';
};

export default function PaymentPlansManager({ dir, academyId, academyCurrency }) {
  const { t, i18n } = useTranslation();
  const rawLang = (i18n.language || DEFAULT_LANGUAGE).split('-')[0].toLowerCase();
  const currentLang = SUPPORTED_LANG_CODES.includes(rawLang) ? rawLang : 'ar';
  const langDir = LANGUAGES_MAP[currentLang]?.dir;
  const isRtl = dir ? dir === 'rtl' : langDir ? langDir === 'rtl' : RTL_LANGUAGES.has(currentLang);
  const activeDir = isRtl ? 'rtl' : 'ltr';

  const currencies = useMemo(() => getCurrencies(t), [t]);
  const defaultCurrency = useMemo(
    () => normalizeCurrencyCode(academyCurrency, 'EGP', t),
    [academyCurrency, t]
  );

  const [plans, setPlans] = useState([]);
  const [hasYearlySubscription, setHasYearlySubscription] = useState(false);
  const [checkingSub, setCheckingSub] = useState(true);
  const [editingPlan, setEditingPlan] = useState(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [planLang, setPlanLang] = useState(currentLang);
  const [planName, setPlanName] = useState('');
  const [price, setPrice] = useState('');
  const [durationDays, setDurationDays] = useState('30');
  const [currency, setCurrency] = useState(defaultCurrency);
  const [customTrack, setCustomTrack] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [customSystem, setCustomSystem] = useState('');
  const [targetRegions, setTargetRegions] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (!editingPlan) {
      setCurrency(defaultCurrency);
    }
  }, [defaultCurrency, editingPlan]);

  useEffect(() => {
    if (!editingPlan) {
      setPlanLang(currentLang);
    }
  }, [currentLang, editingPlan]);

  useEffect(() => {
    let active = true;
    const verifySub = async () => {
      if (!academyId) {
        if (active) {
          setHasYearlySubscription(false);
          setCheckingSub(false);
        }
        return;
      }
      setCheckingSub(true);
      const allowed = await checkAcademyHasActiveYearlySubscription(supabase, academyId);
      if (active) {
        setHasYearlySubscription(allowed);
        setCheckingSub(false);
      }
    };
    verifySub();
    return () => {
      active = false;
    };
  }, [academyId]);

  const resetForm = useCallback(() => {
    setEditingPlan(null);
    setShowAdvanced(false);
    setPlanLang(currentLang);
    setPlanName('');
    setPrice('');
    setDurationDays('30');
    setCurrency(defaultCurrency);
    setCustomTrack('');
    setCustomCategory('');
    setCustomSystem('');
    setTargetRegions('');
    setDescription('');
    setIsActive(true);
  }, [currentLang, defaultCurrency]);

  const fetchPlans = useCallback(async () => {
    if (!academyId) {
      setPlans([]);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('payment_plans')
        .select('*')
        .eq('academy_id', academyId)
        .eq('is_archived', false)
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (Array.isArray(data)) {
        setPlans(data.filter((item) => item.academy_id === academyId && !item.is_archived));
      }
    } catch (err) {
      console.error('Error fetching payment plans:', err?.message || err);
    }
  }, [academyId]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const startEditPlan = (plan) => {
    if (!hasYearlySubscription || loading) return;
    const meta = typeof plan?.metadata === 'object' && plan.metadata !== null ? plan.metadata : {};
    const planNameObj = typeof plan?.name === 'object' && plan.name !== null ? plan.name : {};
    const detectedLang = SUPPORTED_LANG_CODES.includes(currentLang) && planNameObj[currentLang]
      ? currentLang
      : SUPPORTED_LANG_CODES.find((code) => Boolean(planNameObj[code])) || currentLang;

    const hasExtraDetails = Boolean(
      meta.track ||
        meta.category ||
        meta.age_group ||
        meta.system ||
        meta.billing_system ||
        meta.regions ||
        meta.description
    );

    setEditingPlan(plan);
    setShowAdvanced(hasExtraDetails);
    setPlanLang(detectedLang);
    setPlanName(
      planNameObj[detectedLang] ||
        resolvePlanName(plan?.name, currentLang, isRtl)
    );
    setPrice(plan?.price != null ? String(plan.price) : '');
    setDurationDays(plan?.duration_days != null ? String(plan.duration_days) : '30');
    setCurrency(normalizeCurrencyCode(plan?.currency, defaultCurrency, t));
    setCustomTrack(meta.track || '');
    setCustomCategory(meta.category || meta.age_group || '');
    setCustomSystem(meta.system || meta.billing_system || '');
    setTargetRegions(Array.isArray(meta.regions) ? meta.regions.join(', ') : meta.regions || '');
    setDescription(meta.description || '');
    setIsActive(plan?.is_active !== false);
    setMessage(null);
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    if (!academyId) {
      setMessage({
        type: 'error',
        text: t('paymentPlans.errors.missingAcademy', 'يرجى تحديد الأكاديمية أولاً.')
      });
      return;
    }

    if (!hasYearlySubscription) {
      setMessage({
        type: 'error',
        text: t(
          'paymentPlans.errors.yearlyOnly',
          'إدارة خطط الأسعار المخصصة متاحة فقط للأكاديميات ذات الاشتراك السنوي النشط.'
        )
      });
      return;
    }

    const numericPrice = parseFloat(price);
    const trimmedName = planName.trim();

    if (!trimmedName || !Number.isFinite(numericPrice) || numericPrice < 0) {
      setMessage({
        type: 'error',
        text: t('paymentPlans.errors.invalidFields', 'يرجى إدخال اسم الخطة وسعر صحيح.')
      });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const existingNameObj =
        typeof editingPlan?.name === 'object' && editingPlan.name !== null ? editingPlan.name : {};
      const targetLangKey = SUPPORTED_LANG_CODES.includes(planLang) ? planLang : currentLang;
      const namePayload = {
        ...existingNameObj,
        [targetLangKey]: trimmedName
      };

      const existingMeta =
        typeof editingPlan?.metadata === 'object' && editingPlan.metadata !== null
          ? editingPlan.metadata
          : {};

      const metadataPayload = {
        ...existingMeta,
        track: customTrack.trim(),
        category: customCategory.trim(),
        system: customSystem.trim(),
        regions: targetRegions.trim(),
        description: description.trim()
      };

      const parsedDuration = parseInt(durationDays, 10);
      const safeDuration = Number.isFinite(parsedDuration) && parsedDuration > 0 ? parsedDuration : 30;
      const safeCurrency = normalizeCurrencyCode(currency, defaultCurrency, t);
      const nowIso = new Date().toISOString();

      if (editingPlan?.id) {
        const { error } = await supabase
          .from('payment_plans')
          .update({
            name: namePayload,
            price: numericPrice,
            duration_days: safeDuration,
            currency: safeCurrency,
            is_active: Boolean(isActive),
            metadata: metadataPayload,
            updated_at: nowIso
          })
          .eq('id', editingPlan.id)
          .eq('academy_id', academyId);

        if (error) throw error;
        setMessage({
          type: 'success',
          text: t('paymentPlans.updatedSuccess', 'تم تحديث خطة الاشتراك بنجاح.')
        });
      } else {
        const { error } = await supabase.from('payment_plans').insert([
          {
            academy_id: academyId,
            name: namePayload,
            price: numericPrice,
            duration_days: safeDuration,
            currency: safeCurrency,
            is_active: Boolean(isActive),
            is_archived: false,
            metadata: metadataPayload
          }
        ]);

        if (error) throw error;
        setMessage({
          type: 'success',
          text: t('paymentPlans.createdSuccess', 'تم حفظ خطة الاشتراك بنجاح.')
        });
      }

      resetForm();
      await fetchPlans();
    } catch (err) {
      setMessage({
        type: 'error',
        text: `${t('paymentPlans.errors.saveFailed', 'تعذر حفظ خطة الاشتراك')}: ${err?.message || ''}`
      });
    } finally {
      setLoading(false);
    }
  };

  const handleArchivePlan = async (planId) => {
    if (!academyId || !planId || !hasYearlySubscription || loading) return;
    setLoading(true);
    setMessage(null);
    try {
      const { error } = await supabase
        .from('payment_plans')
        .update({
          is_archived: true,
          is_active: false,
          updated_at: new Date().toISOString()
        })
        .eq('id', planId)
        .eq('academy_id', academyId);
      if (error) throw error;
      if (editingPlan?.id === planId) resetForm();
      await fetchPlans();
    } catch (err) {
      setMessage({
        type: 'error',
        text: `${t('paymentPlans.errors.archiveFailed', 'تعذر أرشفة الخطة')}: ${err?.message || ''}`
      });
    } finally {
      setLoading(false);
    }
  };

  const currencyOptions = useMemo(
    () =>
      currencies.map((curr) => ({
        value: curr.code,
        label: `${curr.code} - ${curr.name}`
      })),
    [currencies]
  );

  const languageOptions = useMemo(
    () =>
      SUPPORTED_LANG_CODES.map((code) => ({
        value: code,
        label: LANGUAGES_MAP[code]?.nativeName || LANGUAGES_MAP[code]?.name || code.toUpperCase()
      })),
    []
  );

  if (!academyId) {
    return (
      <div dir={activeDir} className="p-6 text-center text-sm text-semantic-textSecondary">
        {t('paymentPlans.missingAcademy', 'يرجى تحديد الأكاديمية لإدارة خطط الأسعار والاشتراكات.')}
      </div>
    );
  }

  if (!checkingSub && !hasYearlySubscription) {
    return (
      <Card dir={activeDir} className="w-full p-6 text-center space-y-2">
        <Lock className="w-8 h-8 text-semantic-textSecondary mx-auto" />
        <h3 className="text-sm font-bold text-semantic-textPrimary m-0">
          {t('paymentPlans.yearlyRestrictedTitle', 'ميزة خطط الأسعار المخصصة للاشتراك السنوي')}
        </h3>
        <p className="text-xs text-semantic-textSecondary m-0">
          {t(
            'paymentPlans.yearlyRestrictedDesc',
            'هذه الميزة متاحة فقط للأكاديميات المشتركة في الباقة السنوية النشطة مع المنصة.'
          )}
        </p>
      </Card>
    );
  }

  return (
    <Card dir={activeDir} className="w-full space-y-6">
      <div className="flex items-center justify-between border-b border-semantic-borderCard pb-4">
        <div className="flex items-center gap-2.5">
          <CreditCard className="w-6 h-6 text-semantic-actionPrimary shrink-0" />
          <h2 className="text-lg font-extrabold text-semantic-textPrimary m-0">
            {t('paymentPlans.title', 'إدارة خطط الأسعار والاشتراكات')}
          </h2>
        </div>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl flex items-center gap-2 text-xs font-bold border ${
            message.type === 'success'
              ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder'
              : 'bg-semantic-dangerBg text-semantic-danger border-semantic-danger/30'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <form
        onSubmit={handleSavePlan}
        className="bg-semantic-surfaceInput p-3.5 sm:p-4 rounded-xl border border-semantic-borderInput space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-semantic-actionPrimary">
            <Plus className="w-4 h-4 shrink-0" />
            <span>
              {editingPlan
                ? t('paymentPlans.editPlanTitle', 'تعديل خطة الاشتراك')
                : t('paymentPlans.addPlanTitle', 'إضافة خطة اشتراك جديدة')}
            </span>
          </div>

          {editingPlan && (
            <button
              type="button"
              disabled={loading}
              onClick={resetForm}
              className="text-xs font-bold text-semantic-textSecondary hover:text-semantic-textPrimary disabled:opacity-50 inline-flex items-center gap-1 bg-transparent border-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t('common.cancel', 'إلغاء')}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
          <div className="md:col-span-2">
            <Input
              label={t('paymentPlans.fields.planName', 'اسم الخطة')}
              type="text"
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              placeholder={t('paymentPlans.placeholders.planName', 'مثال: خطة شهرية - حفظ القرآن')}
              required
              style={{ marginBottom: 0 }}
            />
          </div>

          <div className="relative z-30">
            <Select
              label={t('paymentPlans.fields.nameLanguage', 'لغة الاسم')}
              value={planLang}
              onChange={(val) => setPlanLang(val)}
              options={languageOptions}
              placeholder={t('paymentPlans.fields.nameLanguage', 'لغة الاسم')}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
          <Input
            label={t('paymentPlans.fields.price', 'السعر')}
            type="number"
            step="0.01"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.00"
            required
            style={{ marginBottom: 0 }}
          />

          <div className="relative z-20">
            <Select
              label={t('paymentPlans.fields.currency', 'العملة')}
              value={currency}
              onChange={(val) => setCurrency(val)}
              options={currencyOptions}
              placeholder={t('paymentPlans.fields.currency', 'العملة')}
            />
          </div>

          <Input
            label={t('paymentPlans.fields.durationDays', 'مدة الخطة (أيام)')}
            type="number"
            min="1"
            value={durationDays}
            onChange={(e) => setDurationDays(e.target.value)}
            placeholder="30"
            style={{ marginBottom: 0 }}
          />
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded border-semantic-borderInput"
            />
            <span className="text-xs font-bold text-semantic-textPrimary">
              {t('paymentPlans.fields.isActive', 'خطة متاحة للطلاب')}
            </span>
          </label>

          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-semantic-textSecondary hover:text-semantic-textPrimary bg-semantic-surfaceCard px-3 py-1.5 rounded-lg border border-semantic-borderCard cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-semantic-actionPrimary" />
            <span>
              {showAdvanced
                ? t('paymentPlans.hideAdvanced', 'إخفاء الخيارات الإضافية')
                : t('paymentPlans.showAdvanced', 'خيارات إضافية (اختياري)')}
            </span>
          </button>
        </div>

        {showAdvanced && (
          <div className="space-y-3.5 pt-3 border-t border-semantic-borderCard">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
              <Input
                label={t('paymentPlans.fields.customTrack', 'المسار / البرنامج')}
                type="text"
                value={customTrack}
                onChange={(e) => setCustomTrack(e.target.value)}
                placeholder={t('paymentPlans.placeholders.customTrack', 'اختياري')}
                style={{ marginBottom: 0 }}
              />

              <Input
                label={t('paymentPlans.fields.customCategory', 'الفئة / المستوى')}
                type="text"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder={t('paymentPlans.placeholders.customCategory', 'اختياري')}
                style={{ marginBottom: 0 }}
              />

              <Input
                label={t('paymentPlans.fields.customSystem', 'نظام السداد')}
                type="text"
                value={customSystem}
                onChange={(e) => setCustomSystem(e.target.value)}
                placeholder={t('paymentPlans.placeholders.customSystem', 'اختياري')}
                style={{ marginBottom: 0 }}
              />

              <Input
                label={t('paymentPlans.fields.regions', 'المناطق المستهدفة')}
                type="text"
                value={targetRegions}
                onChange={(e) => setTargetRegions(e.target.value)}
                placeholder={t('paymentPlans.placeholders.regions', 'عالمي أو دولة محددة')}
                style={{ marginBottom: 0 }}
              />
            </div>

            <Input
              label={t('paymentPlans.fields.description', 'وصف الخطة / المزايا')}
              as="textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('paymentPlans.placeholders.description', 'تفاصيل إضافية مختصرة للخطة...')}
              rows={2}
              style={{ marginBottom: 0 }}
            />
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className={`${UI.btnEmerald} w-full sm:w-auto px-5`}
        >
          <Save className="w-4 h-4" />
          <span>
            {loading
              ? t('paymentPlans.actions.saving', 'جاري الحفظ...')
              : editingPlan
              ? t('paymentPlans.actions.update', 'تحديث الخطة')
              : t('paymentPlans.actions.save', 'حفظ الخطة')}
          </span>
        </button>
      </form>

      <div className="flex flex-col gap-3">
        <h3 className="text-xs font-bold text-semantic-textSecondary m-0">
          {t('paymentPlans.availablePlansCount', {
            defaultValue: 'خطط الأسعار المتاحة ({{count}})',
            count: plans.length
          })}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {plans.length === 0 ? (
            <p className="text-xs text-semantic-textMuted py-4 col-span-3 text-center m-0">
              {t('paymentPlans.empty', 'لا توجد خطط اشتراك مسجلة حالياً.')}
            </p>
          ) : (
            plans.map((plan) => {
              const meta =
                typeof plan?.metadata === 'object' && plan.metadata !== null ? plan.metadata : {};
              const planTrack = meta.track || '';
              const planCategory = meta.category || meta.age_group || '';
              const planSystem = meta.system || meta.billing_system || '';

              return (
                <div
                  key={plan.id}
                  className="p-4 bg-semantic-surfaceInput border border-semantic-borderCard rounded-xl flex flex-col justify-between gap-3"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-sm font-bold text-semantic-textPrimary">
                        {resolvePlanName(plan.name, currentLang, isRtl)}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-bold border whitespace-nowrap ${
                          plan.is_active !== false
                            ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder'
                            : 'bg-semantic-surfaceCard text-semantic-textSecondary border-semantic-borderCard'
                        }`}
                      >
                        {plan.is_active !== false
                          ? t('status_active', 'نشط')
                          : t('status_inactive', 'غير نشط')}
                      </span>
                    </div>

                    {(planTrack || planCategory || planSystem || meta.regions) && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {planTrack && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-semantic-surfaceCard text-semantic-actionPrimary font-semibold border border-semantic-borderCard">
                            {planTrack}
                          </span>
                        )}
                        {planCategory && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-semantic-surfaceCard text-semantic-textSecondary font-semibold border border-semantic-borderCard">
                            {planCategory}
                          </span>
                        )}
                        {planSystem && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-semantic-surfaceCard text-semantic-textSecondary font-semibold border border-semantic-borderCard">
                            {planSystem}
                          </span>
                        )}
                        {meta.regions && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-semantic-surfaceCard text-semantic-textSecondary font-semibold border border-semantic-borderCard">
                            {meta.regions}
                          </span>
                        )}
                      </div>
                    )}

                    <p className="text-xs text-semantic-textSecondary mt-1 mb-0">
                      {meta.description || t('paymentPlans.noDescription', 'بدون وصف')}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-semantic-borderCard pt-3">
                    <div className="flex items-baseline gap-1">
                      <span className="text-lg font-black text-semantic-actionPrimary">
                        {plan.price}
                      </span>
                      <span className="text-xs text-semantic-textSecondary">
                        {normalizeCurrencyCode(plan.currency, defaultCurrency, t)}
                      </span>
                      <span className="text-[11px] text-semantic-textMuted">
                        / {plan.duration_days || 30} {t('common.days', 'يوم')}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => startEditPlan(plan)}
                        className="p-1.5 rounded-lg bg-semantic-surfaceCard text-semantic-textPrimary border border-semantic-borderCard hover:border-semantic-actionPrimary disabled:opacity-50 cursor-pointer"
                        title={t('common.edit', 'تعديل')}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleArchivePlan(plan.id)}
                        className="p-1.5 rounded-lg bg-semantic-dangerBg text-semantic-danger border border-semantic-danger/30 hover:opacity-90 disabled:opacity-50 cursor-pointer"
                        title={t('common.archive', 'أرشفة')}
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </Card>
  );
}
