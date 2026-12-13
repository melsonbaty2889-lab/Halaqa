/* src/components/Settings/ContactRegionalTab.jsx */
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Select from '@/components/UI/Select';
import PhoneInput from '@/components/UI/PhoneInput';
import { COUNTRIES_LIST } from '@/constants/countries';
import { getCurrencies } from '@/constants/currencies';
import { getDaysOptions, normalizeDayValue } from '@/constants/days';
import { getTimezoneOptions } from '@/constants/timezones';

const PHONE_COUNTRY_STORAGE_KEY = 'smart_halaqa_contact_phone_country';

export default function ContactRegionalTab({ formData = {}, updateField }) {
  const { t, i18n } = useTranslation();
  const [showAdvanced, setShowAdvanced] = useState(false);

  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isRtl =
    (typeof i18n?.dir === 'function' && i18n.dir() === 'rtl') ||
    currentLang.startsWith('ar') ||
    currentLang.startsWith('ur');
  const isAr = currentLang.startsWith('ar');

  const initialAcademyCountry = formData?.country_code
    ? String(formData.country_code).toUpperCase()
    : 'EG';

  const getSavedPhoneCountry = () => {
    if (typeof window === 'undefined') return null;
    try {
      return localStorage.getItem(PHONE_COUNTRY_STORAGE_KEY) || null;
    } catch {
      return null;
    }
  };

  const dbPhoneCountry = formData?.phone_country_code
    ? String(formData.phone_country_code).toUpperCase()
    : '';
  const savedPhoneCountry = getSavedPhoneCountry();

  const [phoneCountryCode, setPhoneCountryCode] = useState(
    dbPhoneCountry || savedPhoneCountry || initialAcademyCountry
  );
  const [isPhoneCountryManuallySet, setIsPhoneCountryManuallySet] = useState(
    Boolean(dbPhoneCountry || savedPhoneCountry)
  );

  useEffect(() => {
    const rawPhone = String(formData?.contact_phone ?? '').trim();
    const nextDbCode = formData?.phone_country_code
      ? String(formData.phone_country_code).toUpperCase()
      : '';
    const nextAcademyCountry = formData?.country_code
      ? String(formData.country_code).toUpperCase()
      : '';

    if (nextDbCode) {
      setPhoneCountryCode(nextDbCode);
      setIsPhoneCountryManuallySet(true);
      try {
        localStorage.setItem(PHONE_COUNTRY_STORAGE_KEY, nextDbCode);
      } catch {
        // تجاهل أخطاء التخزين المحلي
      }
      return;
    }

    const persisted = getSavedPhoneCountry();
    if (persisted) {
      setPhoneCountryCode(persisted);
      setIsPhoneCountryManuallySet(true);
      return;
    }

    if (!isPhoneCountryManuallySet && !rawPhone.startsWith('+') && nextAcademyCountry) {
      setPhoneCountryCode(nextAcademyCountry);
    }
  }, [
    formData?.phone_country_code,
    formData?.country_code,
    formData?.contact_phone,
    isPhoneCountryManuallySet
  ]);

  const countryOptions = useMemo(() => {
    return (COUNTRIES_LIST || []).map((country) => ({
      label: `${country.flag} ${isAr ? country.nameAr : country.nameEn}`,
      value: country.code
    }));
  }, [isAr]);

  const currenciesList = useMemo(() => {
    return getCurrencies(t);
  }, [t]);

  const currencyOptions = useMemo(() => {
    return (currenciesList || []).map((currency) => ({
      label: `${currency.name} (${currency.code}) - ${currency.symbol}`,
      value: currency.code
    }));
  }, [currenciesList]);

  const timezoneOptions = useMemo(() => {
    return getTimezoneOptions(t);
  }, [t]);

  const calendarOptions = useMemo(
    () => [
      { label: t('calendar.gregorian', 'ميلادي'), value: 'gregorian' },
      { label: t('calendar.hijri', 'هجري'), value: 'hijri' },
      { label: t('calendar.both', 'ميلادي وهجري معاً'), value: 'both' }
    ],
    [t]
  );

  const billingCycleOptions = useMemo(
    () => [
      { label: t('settings.billingCycle.firstOfMonth', 'أول كل شهر'), value: 'first_of_month' },
      { label: t('settings.billingCycle.fixedDay', 'يوم ثابت من الشهر (1 - 28)'), value: 'fixed_day' },
      { label: t('settings.billingCycle.enrollmentDay', 'حسب يوم التحاق الطالب'), value: 'enrollment_day' },
      { label: t('settings.billingCycle.cycleDays', 'دورة بعدد أيام محدد'), value: 'cycle_days' }
    ],
    [t]
  );

  const timeFormatOptions = useMemo(
    () => [
      { label: t('settings.timeFormat12h', '12 ساعة (ص / م)'), value: '12h' },
      { label: t('settings.timeFormat24h', '24 ساعة'), value: '24h' }
    ],
    [t]
  );

  const daysList = useMemo(() => {
    return getDaysOptions(t).map((day) => ({
      key: normalizeDayValue(day.value).toLowerCase(),
      label: day.label
    }));
  }, [t]);

  const selectedWeekendDays = useMemo(() => {
    let rawDays = [];
    if (Array.isArray(formData?.weekend_days)) {
      rawDays = formData.weekend_days;
    } else if (typeof formData?.weekend_days === 'string') {
      try {
        rawDays = JSON.parse(formData.weekend_days);
      } catch {
        rawDays = [];
      }
    }

    return Array.from(
      new Set(
        (Array.isArray(rawDays) ? rawDays : [])
          .map((d) => normalizeDayValue(d).toLowerCase())
          .filter(Boolean)
      )
    );
  }, [formData?.weekend_days]);

  const handleCountryChange = useCallback(
    (countryCode) => {
      if (typeof updateField !== 'function') return;

      updateField('country_code', countryCode);

      const matchedCountry = (COUNTRIES_LIST || []).find((c) => c.code === countryCode);
      if (matchedCountry?.timezone) {
        updateField('timezone', matchedCountry.timezone);
      }

      const matchedCurrency = (currenciesList || []).find((c) => c.countryCode === countryCode);
      if (matchedCurrency?.code) {
        updateField('currency', matchedCurrency.code);
      }
    },
    [updateField, currenciesList]
  );

  const handlePhoneCountryChange = useCallback(
    (nextPhoneCountryCode) => {
      if (!nextPhoneCountryCode) return;
      const normalizedCode = String(nextPhoneCountryCode).toUpperCase();
      setIsPhoneCountryManuallySet(true);
      setPhoneCountryCode(normalizedCode);

      if (typeof updateField === 'function') {
        updateField('phone_country_code', normalizedCode);
      }

      try {
        localStorage.setItem(PHONE_COUNTRY_STORAGE_KEY, normalizedCode);
      } catch {
        // تجاهل أخطاء التخزين المحلي
      }
    },
    [updateField]
  );

  const handlePhoneValueChange = useCallback(
    (valOrEvent) => {
      if (typeof updateField !== 'function') return;
      const nextValue =
        valOrEvent && typeof valOrEvent === 'object' && 'target' in valOrEvent
          ? valOrEvent.target?.value ?? ''
          : valOrEvent ?? '';
      updateField('contact_phone', nextValue);
    },
    [updateField]
  );

  const handleCalendarChange = (val) => {
    if (typeof updateField === 'function') {
      updateField('calendar_type', val);
    }
  };

  const handleBillingCycleChange = (val) => {
    if (typeof updateField === 'function') {
      updateField('billing_cycle_type', val);
    }
  };

  const handleDueDayChange = (e) => {
    if (typeof updateField !== 'function') return;
    const raw = parseInt(e.target.value, 10);
    const clamped = Number.isFinite(raw) ? Math.min(28, Math.max(1, raw)) : 1;
    updateField('billing_due_day', clamped);
  };

  const handleCycleDaysChange = (e) => {
    if (typeof updateField !== 'function') return;
    const raw = parseInt(e.target.value, 10);
    const safeDays = Number.isFinite(raw) && raw > 0 ? raw : 30;
    updateField('billing_cycle_days', safeDays);
  };

  const handleTimeFormatChange = (val) => {
    if (typeof updateField === 'function') {
      updateField('time_format', val);
    }
  };

  const toggleWeekendDay = (dayKey) => {
    if (typeof updateField !== 'function') return;

    const normalizedKey = normalizeDayValue(dayKey).toLowerCase();
    const updated = selectedWeekendDays.includes(normalizedKey)
      ? selectedWeekendDays.filter((d) => d !== normalizedKey)
      : [...selectedWeekendDays, normalizedKey];

    updateField('weekend_days', updated);
  };

  const billingCycleType = formData?.billing_cycle_type ?? 'first_of_month';

  return (
    <div className="space-y-5 text-start w-full text-semantic-textPrimary" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="bg-semantic-surfaceCard space-y-4 !overflow-visible w-full border border-semantic-borderCard p-4 rounded-xl shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold mb-1.5 text-semantic-textPrimary">
              {t('settings.officialEmail', 'البريد الإلكتروني الرسمي')}
            </label>
            <input
              type="email"
              value={formData?.contact_email ?? ''}
              onChange={(e) => updateField && updateField('contact_email', e.target.value)}
              dir="ltr"
              className="w-full px-3 py-2 bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl text-semantic-textPrimary text-xs focus:outline-none focus:border-semantic-actionPrimary transition-colors"
            />
          </div>

          <div className="!overflow-visible">
            <label className="block text-xs font-bold mb-1.5 text-semantic-textPrimary">
              {t('settings.phoneWhatsapp', 'الهاتف / الواتساب')}
            </label>
            <PhoneInput
              countryCode={phoneCountryCode}
              phone={formData?.contact_phone ?? ''}
              onCountryChange={handlePhoneCountryChange}
              onPhoneChange={handlePhoneValueChange}
              lang={currentLang}
              isRtl={isRtl}
              isArabic={isAr}
              t={t}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 !overflow-visible">
          <Select
            label={t('settings.country', 'الدولة')}
            value={formData?.country_code ?? 'EG'}
            onChange={handleCountryChange}
            options={countryOptions}
            searchable={true}
          />

          <Select
            label={t('settings.currency', 'العملة الرسمية')}
            value={formData?.currency ?? 'EGP'}
            onChange={(val) => updateField && updateField('currency', val)}
            options={currencyOptions}
            searchable={true}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-semantic-borderCard !overflow-visible">
          <Select
            label={t('settings.billingCycleType', 'نظام مواعيد استحقاق المدفوعات')}
            value={billingCycleType}
            onChange={handleBillingCycleChange}
            options={billingCycleOptions}
          />

          {billingCycleType === 'fixed_day' && (
            <div>
              <label className="block text-xs font-bold mb-1.5 text-semantic-textPrimary">
                {t('settings.billingDueDay', 'يوم الاستحقاق الشهري (1 - 28)')}
              </label>
              <input
                type="number"
                min={1}
                max={28}
                value={formData?.billing_due_day ?? 1}
                onChange={handleDueDayChange}
                dir="ltr"
                className="w-full px-3 py-2 bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl text-semantic-textPrimary text-xs focus:outline-none focus:border-semantic-actionPrimary transition-colors"
              />
            </div>
          )}

          {billingCycleType === 'cycle_days' && (
            <div>
              <label className="block text-xs font-bold mb-1.5 text-semantic-textPrimary">
                {t('settings.billingCycleDays', 'مدة دورة الاستحقاق (بالأيام)')}
              </label>
              <input
                type="number"
                min={1}
                max={365}
                value={formData?.billing_cycle_days ?? 30}
                onChange={handleCycleDaysChange}
                dir="ltr"
                className="w-full px-3 py-2 bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl text-semantic-textPrimary text-xs focus:outline-none focus:border-semantic-actionPrimary transition-colors"
              />
            </div>
          )}
        </div>
      </div>

      <div className="bg-semantic-surfaceCard p-0 !overflow-visible border border-semantic-borderCard rounded-xl w-full shadow-sm">
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="w-full p-4 bg-transparent hover:bg-semantic-surfaceInput transition-colors flex items-center justify-between gap-2 text-xs font-bold text-semantic-textSecondary border-none cursor-pointer rounded-xl"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="truncate">{t('settings.advancedRegional', 'إعدادات إقليمية متقدمة')}</span>
            {selectedWeekendDays.length > 0 && (
              <span className="text-[10px] bg-semantic-actionPrimary/10 text-semantic-actionPrimary px-2 py-0.5 rounded-full font-bold shrink-0">
                {`${selectedWeekendDays.length} ${t('settings.weekendDaysShort', 'أيام عطلة')}`}
              </span>
            )}
          </div>
          {showAdvanced ? (
            <ChevronUp size={16} className="shrink-0" />
          ) : (
            <ChevronDown size={16} className="shrink-0" />
          )}
        </button>

        {showAdvanced && (
          <div className="p-4 border-t border-semantic-borderCard space-y-4 !overflow-visible w-full">
            <div>
              <label className="block text-xs font-bold mb-1.5 text-semantic-textPrimary">
                {t('settings.website', 'الموقع الإلكتروني')}
              </label>
              <input
                type="text"
                inputMode="url"
                placeholder="https://www.example.com"
                value={formData?.website ?? ''}
                onChange={(e) => updateField && updateField('website', e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl text-semantic-textPrimary text-xs focus:outline-none focus:border-semantic-actionPrimary transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 !overflow-visible">
              <Select
                label={t('settings.timezone', 'المنطقة الزمنية')}
                value={formData?.timezone ?? 'Africa/Cairo'}
                onChange={(val) => updateField && updateField('timezone', val)}
                options={timezoneOptions}
                searchable={true}
              />

              <Select
                label={t('settings.calendarType', 'نوع التقويم')}
                value={formData?.calendar_type ?? 'gregorian'}
                onChange={handleCalendarChange}
                options={calendarOptions}
              />

              <Select
                label={t('settings.timeFormat', 'صيغة الوقت')}
                value={formData?.time_format ?? '12h'}
                onChange={handleTimeFormatChange}
                options={timeFormatOptions}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-2 text-semantic-textPrimary">
                {t('settings.weekendDays', 'أيام العطلة الأسبوعية')}
              </label>
              <div className="flex flex-wrap gap-2">
                {daysList.map((day) => {
                  const active = selectedWeekendDays.includes(day.key);
                  return (
                    <button
                      key={day.key}
                      type="button"
                      onClick={() => toggleWeekendDay(day.key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                        active
                          ? 'bg-semantic-actionPrimary text-white border-semantic-actionPrimary shadow-md'
                          : 'bg-semantic-surfaceInput text-semantic-textSecondary border-semantic-borderInput hover:text-semantic-textPrimary'
                      }`}
                    >
                      {day.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
                                  }
