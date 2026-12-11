import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { UI } from '@/theme/styles';
import Card from '@/components/UI/Card';
import Input from '@/components/UI/Input';
import { LANGUAGES_MAP, DEFAULT_LANGUAGE } from '@/constants/languages';
import { getCurrencies } from '@/constants/currencies';
import { resolveCurrencyCode } from '@/utils/paymentsHelpers';
import { CreditCard, Plus, Save, CheckCircle2, AlertCircle } from 'lucide-react';

const RTL_LANGUAGES = new Set(['ar', 'ur']);

export default function PaymentPlansManager({ dir, academyId, academyCurrency }) {
  const { t, i18n } = useTranslation();
  const currentLang = (i18n.language || DEFAULT_LANGUAGE).split('-')[0].toLowerCase();
  const langDir = LANGUAGES_MAP[currentLang]?.dir;
  const isRtl = dir ? dir === 'rtl' : langDir ? langDir === 'rtl' : RTL_LANGUAGES.has(currentLang);
  const activeDir = isRtl ? 'rtl' : 'ltr';

  const currencies = useMemo(() => getCurrencies(t), [t]);
  const defaultCurrency = useMemo(
    () => resolveCurrencyCode(null, academyCurrency, t),
    [academyCurrency, t]
  );

  const [plans, setPlans] = useState([]);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [billingCycle, setBillingCycle] = useState('monthly');
  const [currency, setCurrency] = useState(defaultCurrency);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    setCurrency(defaultCurrency);
  }, [defaultCurrency]);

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
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (Array.isArray(data)) {
        setPlans(data.filter((item) => item.academy_id === academyId));
      }
    } catch (err) {
      console.error('Error fetching payment plans:', err?.message || err);
    }
  }, [academyId]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const handleSavePlan = async (e) => {
    e.preventDefault();
    if (!academyId) {
      setMessage({
        type: 'error',
        text: t('paymentPlans.errors.missingAcademy', 'يرجى تحديد الأكاديمية أولاً.')
      });
      return;
    }

    const numericPrice = parseFloat(price);
    if (!name.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      setMessage({
        type: 'error',
        text: t('paymentPlans.errors.invalidFields', 'يرجى إدخال اسم الخطة وسعر صحيح.')
      });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const payload = {
        academy_id: academyId,
        name: name.trim(),
        price: numericPrice,
        billing_cycle: billingCycle,
        currency: resolveCurrencyCode(null, currency || defaultCurrency, t),
        description: description.trim()
      };

      const { error } = await supabase.from('payment_plans').insert([payload]);
      if (error) throw error;

      setMessage({
        type: 'success',
        text: t('paymentPlans.createdSuccess', 'تم حفظ خطة الاشتراك بنجاح.')
      });
      setName('');
      setPrice('');
      setDescription('');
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

  if (!academyId) {
    return (
      <div dir={activeDir} className="p-6 text-center text-sm text-semantic-textSecondary">
        {t('paymentPlans.missingAcademy', 'يرجى تحديد الأكاديمية لإدارة خطط الأسعار والاشتراكات.')}
      </div>
    );
  }

  const getCycleLabel = (cycle) => {
    if (cycle === 'yearly') return t('paymentPlans.cycles.yearly', 'سنوي');
    if (cycle === 'per_session') return t('paymentPlans.cycles.perSession', 'بالحصة');
    return t('paymentPlans.cycles.monthly', 'شهري');
  };

  return (
    <Card dir={activeDir} className="w-full max-w-4xl space-y-6">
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
        className="bg-semantic-surfaceInput p-4 rounded-xl border border-semantic-borderInput space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-semantic-actionPrimary">
          <Plus className="w-4 h-4 shrink-0" />
          <span>{t('paymentPlans.addPlanTitle', 'إضافة خطة اشتراك جديدة')}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label={t('paymentPlans.fields.name', 'اسم الخطة')}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('paymentPlans.placeholders.name', 'الخطة الشهرية الأساسية')}
            required
            style={{ marginBottom: 0 }}
          />

          <Input
            label={t('paymentPlans.fields.price', 'السعر')}
            type="number"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.00"
            required
            style={{ marginBottom: 0 }}
          />

          <div className="w-full">
            <label className="block text-xs font-semibold text-semantic-actionPrimary mb-1.5">
              {t('paymentPlans.fields.billingCycle', 'دورية الدفع')}
            </label>
            <select
              value={billingCycle}
              onChange={(e) => setBillingCycle(e.target.value)}
              className={UI.input}
            >
              <option value="monthly">{t('paymentPlans.cycles.monthly', 'شهري')}</option>
              <option value="yearly">{t('paymentPlans.cycles.yearly', 'سنوي')}</option>
              <option value="per_session">{t('paymentPlans.cycles.perSession', 'بالحصة')}</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="w-full">
            <label className="block text-xs font-semibold text-semantic-actionPrimary mb-1.5">
              {t('paymentPlans.fields.currency', 'العملة')}
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className={UI.input}
            >
              {currencies.map((curr) => (
                <option key={curr.code} value={curr.code}>
                  {curr.code} - {curr.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <Input
              label={t('paymentPlans.fields.description', 'وصف الخطة / المزايا المشمولة')}
              as="textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('paymentPlans.placeholders.description', 'تفاصيل الحصص والمتابعة...')}
              rows={2}
              style={{ marginBottom: 0 }}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`${UI.btnEmerald} w-auto px-5`}
        >
          <Save className="w-4 h-4" />
          <span>
            {loading
              ? t('paymentPlans.actions.saving', 'جاري الحفظ...')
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
            plans.map((plan) => (
              <div
                key={plan.id}
                className="p-4 bg-semantic-surfaceInput border border-semantic-borderCard rounded-xl flex flex-col justify-between gap-3"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-sm font-bold text-semantic-textPrimary">{plan.name}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-semantic-successBg text-semantic-success font-bold border border-semantic-successBorder whitespace-nowrap">
                      {getCycleLabel(plan.billing_cycle)}
                    </span>
                  </div>
                  <p className="text-xs text-semantic-textSecondary mt-1 mb-0">
                    {plan.description || t('paymentPlans.noDescription', 'بدون وصف')}
                  </p>
                </div>

                <div className="flex items-baseline gap-1 border-t border-semantic-borderCard pt-3">
                  <span className="text-lg font-black text-semantic-actionPrimary">{plan.price}</span>
                  <span className="text-xs text-semantic-textSecondary">
                    {resolveCurrencyCode(null, plan.currency || defaultCurrency, t)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Card>
  );
}
