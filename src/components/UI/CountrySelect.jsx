import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Search } from 'lucide-react';
import { COUNTRIES_LIST, COUNTRIES_MAP, getCountryName } from '@/constants/countries';

export default function CountrySelect({
  value = '',
  onChange = () => {},
  disabled = false,
  showDialCode = false,
  placeholder = '',
  lang = 'ar',
  isArabic,
  isRtl,
  t = (k, d) => d,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef(null);

  const effectiveIsRtl =
    isRtl !== undefined
      ? isRtl
      : isArabic !== undefined
        ? isArabic
        : lang === 'ar' || lang === 'ur';

  const selectedCountry = value
    ? COUNTRIES_MAP[value.toUpperCase()] ||
      COUNTRIES_LIST.find((c) => c.code?.toLowerCase() === value.toLowerCase()) ||
      null
    : null;

  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const filteredCountries = COUNTRIES_LIST.filter((country) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    const localizedName = getCountryName(country, lang).toLowerCase();
    const nameAr = (country.nameAr || '').toLowerCase();
    const nameEn = (country.nameEn || '').toLowerCase();
    const dialCode = (country.dialCode || '').toLowerCase();
    const code = (country.code || '').toLowerCase();
    return (
      localizedName.includes(query) ||
      nameAr.includes(query) ||
      nameEn.includes(query) ||
      dialCode.includes(query) ||
      code.includes(query)
    );
  });

  const handleSelect = (code) => {
    onChange(code);
    setIsOpen(false);
    setSearchQuery('');
  };

  const selectedName = selectedCountry
    ? getCountryName(selectedCountry, lang)
    : placeholder || t('common.selectCountry', 'اختر الدولة...');

  const dropdownPositionClass = showDialCode
    ? 'sm:left-0'
    : effectiveIsRtl
      ? 'sm:right-0'
      : 'sm:left-0';

  return (
    <div className={`relative w-full ${isOpen ? 'z-[70]' : 'z-10'}`} ref={dropdownRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        dir={showDialCode ? 'ltr' : undefined}
        className="w-full flex items-center justify-between px-2.5 py-2 text-xs font-semibold rounded-lg border border-semantic-borderCard bg-semantic-surfaceCard text-semantic-textPrimary hover:bg-semantic-surfaceCard/80 transition-colors disabled:opacity-50 h-10"
      >
        <span className="flex items-center gap-1.5 truncate" dir="ltr">
          {selectedCountry?.flag && <span>{selectedCountry.flag}</span>}
          {showDialCode ? (
            <span className="text-semantic-textSecondary font-mono">
              {selectedCountry?.dialCode ? `(${selectedCountry.dialCode})` : selectedName}
            </span>
          ) : (
            <span
              className={`truncate ${
                selectedCountry ? 'text-semantic-textPrimary' : 'text-semantic-textSecondary'
              }`}
            >
              {selectedName}
            </span>
          )}
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 transition-transform text-semantic-textSecondary ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/40 z-[75] sm:hidden"
            onClick={() => setIsOpen(false)}
          />
          <div
            dir={effectiveIsRtl ? 'rtl' : 'ltr'}
            className={`fixed sm:absolute inset-x-4 sm:inset-x-auto top-1/2 sm:top-full -translate-y-1/2 sm:translate-y-0 z-[80] sm:mt-1 w-auto sm:w-72 max-w-[calc(100vw-2rem)] max-h-[60vh] sm:max-h-60 rounded-xl border border-semantic-borderCard bg-semantic-surfaceCard shadow-2xl flex flex-col overflow-hidden ${dropdownPositionClass}`}
          >
            <div className="p-2 border-b border-semantic-borderCard sticky top-0 bg-semantic-surfaceCard z-10 flex items-center gap-2">
              <div className="relative flex items-center flex-1 min-w-0">
                <Search
                  size={14}
                  className={`absolute ${
                    effectiveIsRtl ? 'right-2.5' : 'left-2.5'
                  } text-semantic-textSecondary`}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('common.searchCountry', 'بحث عن دولة...')}
                  className={`w-full text-xs py-1.5 bg-semantic-surfaceBackground text-semantic-textPrimary rounded border border-semantic-borderCard focus:outline-none focus:border-semantic-actionPrimary ${
                    effectiveIsRtl ? 'pr-8 pl-2' : 'pl-8 pr-2'
                  }`}
                  autoFocus
                />
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="sm:hidden px-2 py-1 text-[11px] font-semibold rounded border border-semantic-borderCard text-semantic-textSecondary hover:text-semantic-textPrimary shrink-0"
              >
                {t('common.close', 'إغلاق')}
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-1 space-y-0.5 custom-scrollbar">
              {filteredCountries.length > 0 ? (
                filteredCountries.map((country) => {
                  const isSelected = country.code === selectedCountry?.code;
                  const countryName = getCountryName(country, lang);
                  return (
                    <button
                      key={country.code}
                      type="button"
                      onClick={() => handleSelect(country.code)}
                      className={`w-full flex items-center justify-between px-2.5 py-2 text-xs rounded transition-colors gap-2 ${
                        isSelected
                          ? 'bg-semantic-actionPrimary/10 text-semantic-actionPrimary font-bold'
                          : 'text-semantic-textPrimary hover:bg-semantic-surfaceBackground'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="shrink-0">{country.flag}</span>
                        <span className="text-start leading-tight whitespace-normal">
                          {countryName}
                        </span>
                      </span>
                      <span
                        dir="ltr"
                        className="flex items-center gap-1 shrink-0 text-semantic-textSecondary"
                      >
                        {showDialCode && <span className="font-mono">({country.dialCode})</span>}
                        {isSelected && (
                          <Check size={14} className="text-semantic-actionPrimary shrink-0" />
                        )}
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="py-4 text-center text-xs text-semantic-textSecondary">
                  {t('common.noResults', 'لا توجد نتائج')}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
