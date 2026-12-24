// src/components/Sidebar/AcademySelector.jsx
import React, { useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Check, Building2, Plus, X, Clock } from 'lucide-react';
import SmartHalaqaProLogo from '@/components/UI/SmartHalaqaProLogo.jsx';
import { formatDigits } from '@/utils/formatters';
import { formatGregorianDate } from '@/utils/dateUtils';

export default function AcademySelector({
  academiesList = [],
  currentAcademy = null,
  currentAcademyId = null,
  currentAcademyName = '',
  academyLogo = null,
  dropdownOpen = false,
  setDropdownOpen = () => {},
  dropdownRef = null,
  statusBadge = null,
  effectiveDaysLeft = 0,
  subscription = null,
  canViewSubscriptionInfo = false,
  onSwitchAcademy = () => {},
  onOpenCreateAcademy = null,
  onClose = null,
  getText = () => '',
  dropDirection = 'down'
}) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const isRtl = i18n?.dir ? i18n.dir() === 'rtl' : true;

  const resolveText = useCallback((textObj) => {
    if (!textObj) return '';
    if (typeof getText === 'function') {
      const res = getText(textObj);
      if (res) return res;
    }
    if (typeof textObj === 'string') return textObj;
    if (textObj && typeof textObj === 'object') {
      return textObj[currentLang] || textObj.ar || textObj.en || '';
    }
    return '';
  }, [getText, currentLang]);

  const activeName = useMemo(() => {
    if (currentAcademyName) return currentAcademyName;
    if (currentAcademy?.name) return resolveText(currentAcademy.name);
    return '';
  }, [currentAcademyName, currentAcademy?.name, resolveText]);

  const activeLogo = academyLogo || currentAcademy?.logo_url || null;

  const safeAcademiesList = Array.isArray(academiesList) ? academiesList : [];
  const hasMultipleAcademies = safeAcademiesList.length > 1;
  const canOpenDropdown = hasMultipleAcademies || Boolean(onOpenCreateAcademy);

  const expiryDate = useMemo(() => {
    if (!canViewSubscriptionInfo) return null;
    const safeSub = subscription || currentAcademy?.saas_subscription || {};
    if (safeSub && safeSub.status === 'active') {
      return safeSub.expires_at || null;
    }
    return safeSub?.trial_ends_at || currentAcademy?.trial_ends_at || null;
  }, [canViewSubscriptionInfo, subscription, currentAcademy]);

  const formattedExpiryDate = useMemo(() => {
    if (!expiryDate) return null;
    try {
      return formatGregorianDate(expiryDate, currentLang);
    } catch (e) {
      return null;
    }
  }, [expiryDate, currentLang]);

  const dropdownPositionClasses = dropDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2';

  return (
    <div ref={dropdownRef} className="relative w-full flex items-center gap-2" dir={isRtl ? 'rtl' : 'ltr'}>
      <button
        type="button"
        disabled={!canOpenDropdown}
        onClick={() => canOpenDropdown && setDropdownOpen(!dropdownOpen)}
        aria-label={activeName || t('sidebar.academyLogo', 'شعار الأكاديمية')}
        className={`w-full flex items-center justify-between p-3 min-h-[72px] rounded-2xl bg-semantic-surfaceCard border transition-all duration-200 select-none group focus:outline-none ${
          dropdownOpen
            ? 'border-semantic-success ring-1 ring-semantic-success/20 shadow-main'
            : 'border-semantic-borderCard hover:border-semantic-borderHover'
        } ${canOpenDropdown ? 'cursor-pointer' : 'cursor-default'}`}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-12 h-12 rounded-xl shrink-0 flex items-center justify-center overflow-hidden p-1 bg-semantic-surfaceInput border border-semantic-borderCard transition-transform duration-200 group-hover:scale-105 shadow-main">
            {activeLogo ? (
              <img
                src={activeLogo}
                alt={activeName || ''}
                loading="eager"
                decoding="sync"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                className="w-full h-full object-contain rounded-lg"
              />
            ) : (
              <SmartHalaqaProLogo size={30} />
            )}
          </div>

          <div className="flex flex-col text-start min-w-0 flex-1 justify-center gap-1">
            <h2 className="text-base font-bold truncate leading-tight text-semantic-textPrimary transition-colors">
              {activeName || t('sidebar.unnamedAcademy', 'أكاديمية بدون اسم')}
            </h2>

            {canViewSubscriptionInfo && (statusBadge || (typeof effectiveDaysLeft === 'number' && effectiveDaysLeft > 0)) && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {statusBadge && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wide"
                    style={statusBadge.style}
                  >
                    {statusBadge.text}
                  </span>
                )}

                {typeof effectiveDaysLeft === 'number' && effectiveDaysLeft > 0 && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-semantic-warning bg-semantic-warningBg px-1.5 py-0.5 rounded-md border border-semantic-warning/30">
                    <Clock size={10} />
                    <span>
                      {t('sidebar.daysLeft', 'متبقي {{days}} يوم', {
                        days: formatDigits(effectiveDaysLeft)
                      })}
                    </span>
                  </span>
                )}
              </div>
            )}

            {canViewSubscriptionInfo && formattedExpiryDate && (
              <span className="text-[10px] text-semantic-textMuted leading-none mt-0.5">
                {t('sidebar.expiresOn', 'ينتهي في:')} {formattedExpiryDate}
              </span>
            )}
          </div>
        </div>

        {canOpenDropdown && (
          <ChevronDown
            size={18}
            className={`shrink-0 ms-2 transition-transform duration-200 ${
              dropdownOpen ? 'rotate-180 text-semantic-success' : 'text-semantic-textMuted'
            }`}
          />
        )}
      </button>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label={t('common.close', 'إغلاق')}
          className="md:hidden flex items-center justify-center w-12 h-12 min-h-[48px] rounded-2xl border border-semantic-borderCard bg-semantic-surfaceCard text-semantic-textSecondary hover:text-semantic-textPrimary shrink-0 transition-colors cursor-pointer"
        >
          <X size={22} />
        </button>
      )}

      {dropdownOpen && canOpenDropdown && (
        <div className={`absolute ${dropdownPositionClasses} inset-x-0 p-1.5 rounded-xl bg-semantic-surfaceCard border border-semantic-borderCard shadow-main backdrop-blur-2xl z-50 overflow-hidden`}>
          {hasMultipleAcademies && (
            <div className="max-h-56 overflow-y-auto space-y-1 custom-scrollbar">
              {safeAcademiesList.map((acc) => {
                if (!acc) return null;
                const isSelected = acc.id === currentAcademyId;
                const accName = resolveText(acc.name);
                const accLogo = acc.logo_url;

                return (
                  <button
                    key={acc.id || Math.random()}
                    type="button"
                    onClick={() => {
                      if (onSwitchAcademy && acc.id) onSwitchAcademy(acc.id);
                      setDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 min-h-[44px] rounded-lg text-xs cursor-pointer transition-all duration-150 group ${
                      isSelected
                        ? 'bg-semantic-successBg text-semantic-success font-bold'
                        : 'text-semantic-textSecondary hover:bg-semantic-surfaceHover hover:text-semantic-textPrimary'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="w-8 h-8 rounded-md shrink-0 flex items-center justify-center overflow-hidden p-0.5 bg-semantic-surfaceInput border border-semantic-borderCard">
                        {accLogo ? (
                          <img src={accLogo} alt={accName} className="w-full h-full object-contain rounded" />
                        ) : (
                          <Building2 size={16} className="text-semantic-success" />
                        )}
                      </div>

                      <span className="truncate text-start font-medium">
                        {accName}
                      </span>
                    </div>

                    {isSelected && (
                      <Check size={14} className="shrink-0 ms-1 text-semantic-success" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {onOpenCreateAcademy && (
            <div className={`${hasMultipleAcademies ? 'pt-1 mt-1 border-t border-semantic-borderCard' : ''}`}>
              <button
                type="button"
                onClick={() => {
                  setDropdownOpen(false);
                  onOpenCreateAcademy();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 min-h-[44px] rounded-lg text-xs font-medium text-semantic-success hover:bg-semantic-successBg/50 transition-colors cursor-pointer"
              >
                <Plus size={14} />
                <span>{t('sidebar.createNewAcademy', 'إنشاء أكاديمية جديدة')}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
