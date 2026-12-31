import React, { useEffect, useRef, useId } from 'react';
import Input from '@/components/UI/Input';
import CountrySelect from '@/components/UI/CountrySelect';
import { detectUserCountryCode } from '@/utils/formatters';

export default function PhoneInput({
  countryCode = '',
  phone = '',
  onCountryChange = () => {},
  onPhoneChange = () => {},
  error = '',
  label = '',
  placeholder,
  inputName = 'phone',
  lang = 'ar',
  activeRtl,
  isArabic,
  isRtl,
  t = (k, d) => d,
}) {
  const initializedRef = useRef(false);
  const inputId = useId();

  const effectiveRtl =
    isRtl !== undefined
      ? isRtl
      : activeRtl !== undefined
        ? activeRtl
        : isArabic !== undefined
          ? isArabic
          : lang === 'ar' || lang === 'ur';

  const resolvedPlaceholder =
    placeholder || t('common.phone_placeholder', 'xxxxxxxxxx');

  useEffect(() => {
    if (countryCode) {
      initializedRef.current = true;
      return;
    }
    if (initializedRef.current) return;

    initializedRef.current = true;
    const defaultCode = detectUserCountryCode();
    if (defaultCode) {
      onCountryChange(defaultCode);
    }
  }, [countryCode]);

  return (
    <div className="flex flex-col gap-1 relative min-w-0">
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-semibold text-semantic-textSecondary"
        >
          {label}
        </label>
      )}

      {/* ضمان اتجاه LTR للحاوية لمنع انعكاس الترتيب في اللغات RTL */}
      <div className="flex items-start gap-2 min-w-0" dir="ltr">
        <div className="w-[104px] sm:w-32 shrink-0 relative z-30">
          <CountrySelect
            value={countryCode}
            onChange={onCountryChange}
            showDialCode={true}
            lang={lang}
            isRtl={effectiveRtl}
            isArabic={effectiveRtl}
            t={t}
          />
        </div>

        <div className="flex-1 min-w-0" dir="ltr">
          <Input
            id={inputId}
            type="tel"
            name={inputName}
            value={phone}
            onChange={onPhoneChange}
            error={error}
            errorText={error}
            placeholder={resolvedPlaceholder}
            activeRtl={false}
            className="text-left font-mono [&>div]:mb-0"
            dir="ltr"
          />
        </div>
      </div>
    </div>
  );
}
