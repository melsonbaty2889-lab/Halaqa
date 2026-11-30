/* src/components/Settings/ContactRegionalTab.jsx */

import React, { useState, useMemo } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Select from '@/components/UI/Select';
import { COUNTRIES_LIST } from '@/constants/countries';
import { getCurrencies } from '@/constants/currencies';
import { getDaysOptions, normalizeDayValue } from '@/constants/days';
import { getTimezoneOptions } from '@/constants/timezones';

export default function ContactRegionalTab({ formData = {}, updateField }) {
  const { t, i18n } = useTranslation();
  const [showAdvanced, setShowAdvanced] = useState(false);

  const isRtl = i18n.dir() === 'rtl' || i18n.language === 'ar';
  const isAr = i18n.language === 'ar';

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
      { label: t('calendar.gregorian', isRtl ? 'ميلادي' : 'Gregorian'), value: 'gregorian' },
      { label: t('calendar.hijri', isRtl ? 'هجري' : 'Hijri'), value: 'hijri' }
    ],
    [t, isRtl]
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

  const handleCountryChange = (countryCode) => {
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
  };

  const handleCalendarChange = (val) => {
    if (typeof updateField === 'function') {
      updateField('calendar_type', val);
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

  return (
    <div className="space-y-5 text-start w-full text-semantic-textPrimary" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* القسم الرئيسي: بيانات التواصل والدولة */}
      <div className="bg-semantic-surfaceCard space-y-4 !overflow-visible w-full border border-semantic-borderCard p-4 rounded-xl shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold mb-1.5 text-semantic-textPrimary">
              {t('settings.officialEmail', isRtl ? 'البريد الإلكتروني الرسمي' : 'Official Email')}
            </label>
            <input
              type="email"
              value={formData?.contact_email ?? ''}
              onChange={(e) => updateField && updateField('contact_email', e.target.value)}
              dir="ltr"
              className="w-full px-3 py-2 bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl text-semantic-textPrimary text-xs focus:outline-none focus:border-semantic-actionPrimary transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5 text-semantic-textPrimary">
              {t('settings.phoneWhatsapp', isRtl ? 'الهاتف / الواتساب' : 'Phone / WhatsApp')}
            </label>
            <input
              type="text"
              value={formData?.contact_phone ?? ''}
              onChange={(e) => updateField && updateField('contact_phone', e.target.value)}
              dir="ltr"
              className="w-full px-3 py-2 bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl text-semantic-textPrimary text-xs focus:outline-none focus:border-semantic-actionPrimary transition-colors"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 !overflow-visible">
          <Select
            label={t('settings.country', isRtl ? 'الدولة' : 'Country')}
            value={formData?.country_code ?? 'EG'}
            onChange={handleCountryChange}
            options={countryOptions}
            searchable={true}
          />

          <Select
            label={t('settings.currency', isRtl ? 'العملة الرسمية' : 'Official Currency')}
            value={formData?.currency ?? 'EGP'}
            onChange={(val) => updateField && updateField('currency', val)}
            options={currencyOptions}
            searchable={true}
          />
        </div>
      </div>

      {/* القسم المتقدم: الإعدادات الإقليمية */}
      <div className="bg-semantic-surfaceCard p-0 !overflow-visible border border-semantic-borderCard rounded-xl w-full shadow-sm">
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="w-full p-4 bg-transparent hover:bg-semantic-surfaceInput transition-colors flex items-center justify-between text-xs font-bold text-semantic-textSecondary border-none cursor-pointer rounded-xl"
        >
          <div className="flex items-center gap-2">
            <span>{t('settings.advancedRegional', isRtl ? 'إعدادات إقليمية متقدمة' : 'Advanced Regional Settings')}</span>
            {selectedWeekendDays.length > 0 && (
              <span className="text-[10px] bg-semantic-actionPrimary/10 text-semantic-actionPrimary px-2 py-0.5 rounded-full font-bold">
                {selectedWeekendDays.length} {isRtl ? 'أيام عطلة' : 'weekend days'}
              </span>
            )}
          </div>
          {showAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {showAdvanced && (
          <div className="p-4 border-t border-semantic-borderCard space-y-4 !overflow-visible w-full">
            <div>
              <label className="block text-xs font-bold mb-1.5 text-semantic-textPrimary">
                {t('settings.website', isRtl ? 'الموقع الإلكتروني' : 'Website')}
              </label>
              <input
                type="url"
                value={formData?.website ?? ''}
                onChange={(e) => updateField && updateField('website', e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl text-semantic-textPrimary text-xs focus:outline-none focus:border-semantic-actionPrimary transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 !overflow-visible">
              <Select
                label={t('settings.timezone', isRtl ? 'المنطقة الزمنية' : 'Timezone')}
                value={formData?.timezone ?? 'Africa/Cairo'}
                onChange={(val) => updateField && updateField('timezone', val)}
                options={timezoneOptions}
                searchable={true}
              />

              <Select
                label={t('settings.calendarType', isRtl ? 'نوع التقويم' : 'Calendar Type')}
                value={formData?.calendar_type ?? 'gregorian'}
                onChange={handleCalendarChange}
                options={calendarOptions}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-2 text-semantic-textPrimary">
                {t('settings.weekendDays', isRtl ? 'أيام العطلة الأسبوعية' : 'Weekend Days')}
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
