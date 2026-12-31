import React, { useState, useRef, useEffect, useMemo, useId, useCallback } from 'react';
import { ChevronDown, Check, Search } from 'lucide-react';
import { COUNTRIES_LIST, COUNTRIES_MAP, getCountryName } from '@/constants/countries';

const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g;

function normalizeSearchText(input) {
  return String(input ?? '')
    .normalize('NFKD')
    .replace(ARABIC_DIACRITICS_REGEX, '')
    .replace(/[إأآا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function normalizeCountryCode(code) {
  return String(code ?? '').trim().toUpperCase();
}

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
  const [activeIndex, setActiveIndex] = useState(-1);
  const [mobileViewportStyle, setMobileViewportStyle] = useState(null);

  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);
  const searchInputRef = useRef(null);
  const optionRefs = useRef([]);
  const shouldRestoreFocusRef = useRef(false);
  const listboxId = useId();

  const effectiveIsRtl =
    isRtl !== undefined
      ? isRtl
      : isArabic !== undefined
        ? isArabic
        : lang === 'ar' || lang === 'ur';

  const normalizedValue = normalizeCountryCode(value);

  const selectedCountry = useMemo(() => {
    if (!normalizedValue) return null;
    return (
      COUNTRIES_MAP?.[normalizedValue] ||
      COUNTRIES_LIST.find(
        (c) => normalizeCountryCode(c?.code) === normalizedValue
      ) ||
      null
    );
  }, [normalizedValue]);

  const selectedCodeNormalized = normalizeCountryCode(selectedCountry?.code);

  const filteredCountries = useMemo(() => {
    const rawQuery = String(searchQuery ?? '').trim();
    if (!rawQuery) return COUNTRIES_LIST;

    const query = normalizeSearchText(rawQuery);
    const digitsOnlyQuery = rawQuery.replace(/[^\d+]/g, '');

    return COUNTRIES_LIST.filter((country) => {
      const localizedName = normalizeSearchText(getCountryName(country, lang));
      const nameAr = normalizeSearchText(country?.nameAr);
      const nameEn = normalizeSearchText(country?.nameEn);
      const code = normalizeSearchText(country?.code);
      const dialCodeNormalized = normalizeSearchText(country?.dialCode);

      const matchesDialCode = digitsOnlyQuery
        ? dialCodeNormalized.includes(normalizeSearchText(digitsOnlyQuery))
        : dialCodeNormalized.includes(query);

      return (
        localizedName.includes(query) ||
        nameAr.includes(query) ||
        nameEn.includes(query) ||
        code.includes(query) ||
        matchesDialCode
      );
    });
  }, [searchQuery, lang]);

  const closeAndRestoreFocus = useCallback(() => {
    shouldRestoreFocusRef.current = true;
    setIsOpen(false);
  }, []);

  useEffect(() => {
    if (isOpen) {
      shouldRestoreFocusRef.current = false;
      return;
    }

    setActiveIndex(-1);
    setMobileViewportStyle(null);

    if (shouldRestoreFocusRef.current) {
      shouldRestoreFocusRef.current = false;
      const trigger = triggerRef.current;
      if (trigger && !disabled) {
        try {
          trigger.focus({ preventScroll: true });
        } catch {
          trigger.focus();
        }
      }
    }
  }, [isOpen, disabled]);

  useEffect(() => {
    if (!isOpen) return;

    const focusTimer = setTimeout(() => {
      const input = searchInputRef.current;
      if (input) {
        try {
          input.focus({ preventScroll: true });
        } catch {
          input.focus();
        }
      }
    }, 0);

    const updateMobileViewport = () => {
      if (typeof window === 'undefined' || window.innerWidth >= 640) {
        setMobileViewportStyle(null);
        return;
      }
      const vv = window.visualViewport;
      if (!vv) {
        setMobileViewportStyle(null);
        return;
      }
      const availableHeight = Math.max(0, vv.height - 16);
      const desiredHeight = Math.min(vv.height * 0.6, availableHeight);
      const top = vv.offsetTop + Math.max(8, (vv.height - desiredHeight) / 2);

      setMobileViewportStyle({
        top: `${Math.round(top)}px`,
        maxHeight: `${Math.round(desiredHeight)}px`,
        transform: 'none',
      });
    };

    updateMobileViewport();

    const handleOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        shouldRestoreFocusRef.current = false;
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeAndRestoreFocus();
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updateMobileViewport);
    window.visualViewport?.addEventListener('resize', updateMobileViewport);
    window.visualViewport?.addEventListener('scroll', updateMobileViewport);

    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updateMobileViewport);
      window.visualViewport?.removeEventListener('resize', updateMobileViewport);
      window.visualViewport?.removeEventListener('scroll', updateMobileViewport);
    };
  }, [isOpen, closeAndRestoreFocus]);

  useEffect(() => {
    if (!isOpen) return;
    if (filteredCountries.length === 0) {
      setActiveIndex(-1);
      return;
    }

    const selectedIdx = filteredCountries.findIndex(
      (c) => normalizeCountryCode(c?.code) === selectedCodeNormalized
    );
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);
  }, [filteredCountries, isOpen, selectedCodeNormalized]);

  useEffect(() => {
    if (!isOpen || activeIndex < 0) return;
    const el = optionRefs.current[activeIndex];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, isOpen]);

  const handleSelect = (code) => {
    onChange(code);
    setSearchQuery('');
    closeAndRestoreFocus();
  };

  const handleListKeyDown = (event) => {
    if (!isOpen) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (filteredCountries.length === 0) return;
      setActiveIndex((prev) => (prev + 1) % filteredCountries.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (filteredCountries.length === 0) return;
      setActiveIndex((prev) =>
        prev <= 0 ? filteredCountries.length - 1 : prev - 1
      );
    } else if (event.key === 'Home') {
      event.preventDefault();
      if (filteredCountries.length > 0) {
        setActiveIndex(0);
      }
    } else if (event.key === 'End') {
      event.preventDefault();
      if (filteredCountries.length > 0) {
        setActiveIndex(filteredCountries.length - 1);
      }
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (activeIndex >= 0 && filteredCountries[activeIndex]) {
        handleSelect(filteredCountries[activeIndex].code);
      }
    }
  };

  const selectedName = selectedCountry
    ? String(getCountryName(selectedCountry, lang) || '')
    : placeholder || t('common.selectCountry', 'اختر الدولة...');

  const dropdownPositionClass = showDialCode
    ? 'sm:left-0'
    : effectiveIsRtl
      ? 'sm:right-0'
      : 'sm:left-0';

  const activeOptionId =
    activeIndex >= 0 && filteredCountries[activeIndex]
      ? `${listboxId}-opt-${normalizeCountryCode(filteredCountries[activeIndex].code) || activeIndex}`
      : undefined;

  return (
    <div
      className={`relative w-full ${isOpen ? 'z-[70]' : 'z-10'}`}
      ref={dropdownRef}
      onKeyDown={handleListKeyDown}
    >
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={listboxId}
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
            onClick={() => {
              shouldRestoreFocusRef.current = false;
              setIsOpen(false);
            }}
          />
          <div
            dir={effectiveIsRtl ? 'rtl' : 'ltr'}
            style={mobileViewportStyle || undefined}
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
                  ref={searchInputRef}
                  type="text"
                  role="combobox"
                  aria-expanded={isOpen}
                  aria-haspopup="listbox"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('common.searchCountry', 'بحث عن دولة...')}
                  aria-label={t('common.searchCountry', 'بحث عن دولة...')}
                  aria-autocomplete="list"
                  aria-controls={listboxId}
                  aria-activedescendant={activeOptionId}
                  className={`w-full text-xs py-1.5 bg-semantic-surfaceBackground text-semantic-textPrimary rounded border border-semantic-borderCard focus:outline-none focus:border-semantic-actionPrimary ${
                    effectiveIsRtl ? 'pr-8 pl-2' : 'pl-8 pr-2'
                  }`}
                />
              </div>
              <button
                type="button"
                onClick={closeAndRestoreFocus}
                className="sm:hidden px-2 py-1 text-[11px] font-semibold rounded border border-semantic-borderCard text-semantic-textSecondary hover:text-semantic-textPrimary shrink-0"
              >
                {t('common.close', 'إغلاق')}
              </button>
            </div>

            <div
              id={listboxId}
              role="listbox"
              aria-label={t('common.selectCountry', 'اختر الدولة...')}
              className="overflow-y-auto flex-1 p-1 space-y-0.5 custom-scrollbar"
            >
              {filteredCountries.length > 0 ? (
                filteredCountries.map((country, index) => {
                  const normalizedCode = normalizeCountryCode(country?.code);
                  const isSelected =
                    Boolean(selectedCodeNormalized) &&
                    normalizedCode === selectedCodeNormalized;
                  const isActive = index === activeIndex;
                  const countryName = String(getCountryName(country, lang) || '');
                  const optionId = `${listboxId}-opt-${normalizedCode || index}`;

                  return (
                    <button
                      key={country?.code || `${country?.dialCode || 'c'}-${index}`}
                      ref={(el) => {
                        optionRefs.current[index] = el;
                      }}
                      id={optionId}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => handleSelect(country.code)}
                      className={`w-full flex items-center justify-between px-2.5 py-2 text-xs rounded transition-colors gap-2 ${
                        isSelected
                          ? 'bg-semantic-actionPrimary/10 text-semantic-actionPrimary font-bold'
                          : isActive
                            ? 'bg-semantic-surfaceBackground text-semantic-textPrimary'
                            : 'text-semantic-textPrimary hover:bg-semantic-surfaceBackground'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="shrink-0">{country?.flag}</span>
                        <span className="text-start leading-tight whitespace-normal">
                          {countryName}
                        </span>
                      </span>
                      <span
                        dir="ltr"
                        className="flex items-center gap-1 shrink-0 text-semantic-textSecondary"
                      >
                        {showDialCode && (
                          <span className="font-mono">({country?.dialCode})</span>
                        )}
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
