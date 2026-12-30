import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Calendar as CalendarIcon, Globe } from 'lucide-react';
import moment from 'moment-hijri';
import { calculateAge, formatGregorianDate, formatHijriDate } from '@/utils/dateUtils';
import DatePickerHeader from './DatePickerHeader';
import DatePickerDaysGrid from './DatePickerDaysGrid';

const HIJRI_MIN_YEAR = 1356;
const HIJRI_MAX_YEAR = 1530;
const DEFAULT_FUTURE_YEARS = 25;
const SUPPORTED_LANGUAGES = new Set(['ar', 'en', 'fr', 'tr', 'ur', 'id']);

const normalizeCalendarMode = (value) =>
  String(value || '').toLowerCase() === 'hijri' ? 'hijri' : 'gregorian';

const getTodayNoon = () => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return d;
};

export default function CustomDatePicker({
  value,
  selectedDate,
  onChange = () => {},
  calendarType,
  onCalendarTypeChange = () => {},
  showAge = false,
  disableFuture = false,
  futureYearsOffset = DEFAULT_FUTURE_YEARS,
  lang = 'ar',
  label,
  t = (key, fallback) => fallback,
}) {
  const activeDateValue = value ?? selectedDate;

  const rawLang = (lang || 'ar').toLowerCase().split('-')[0];
  const cleanLang = SUPPORTED_LANGUAGES.has(rawLang) ? rawLang : 'ar';
  const isRtl = ['ar', 'ur'].includes(cleanLang);

  const [calendarMode, setCalendarMode] = useState(() =>
    normalizeCalendarMode(calendarType)
  );
  const [isOpen, setIsOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);

  const pickerRef = useRef(null);

  useEffect(() => {
    if (calendarType !== undefined) {
      setCalendarMode(normalizeCalendarMode(calendarType));
    }
  }, [calendarType]);

  // 1. Parsing التاريخ الخارجي بضمان الجودة
  const parsedDate = useMemo(() => {
    if (!activeDateValue) return null;
    let d = null;
    if (typeof activeDateValue === 'string') {
      const cleanStr = activeDateValue.split('T')[0];
      const parts = cleanStr.split('-');
      if (parts.length === 3) {
        const y = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        d = new Date(y, m, day, 12, 0, 0);
      } else {
        d = new Date(activeDateValue);
      }
    } else if (activeDateValue instanceof Date) {
      d = new Date(activeDateValue.getTime());
    }

    return d && !isNaN(d.getTime()) ? d : null;
  }, [activeDateValue]);

  // 2. إعداد حالات العرض والمزامنة
  const [gregorianView, setGregorianView] = useState(() => {
    const base = parsedDate || getTodayNoon();
    return { year: base.getFullYear(), month: base.getMonth() };
  });

  const [hijriView, setHijriView] = useState(() => {
    const base = parsedDate || getTodayNoon();
    const m = moment(base);
    const validYear = m.isValid() ? m.iYear() : 1445;
    const validMonth = m.isValid() ? m.iMonth() : 0;
    const hYear = Math.max(HIJRI_MIN_YEAR, Math.min(HIJRI_MAX_YEAR, validYear));
    return { year: hYear, month: validMonth };
  });

  useEffect(() => {
    if (!parsedDate) return;
    setGregorianView({ year: parsedDate.getFullYear(), month: parsedDate.getMonth() });

    const m = moment(parsedDate);
    if (m.isValid()) {
      const calculatedHYear = m.iYear();
      const hYear = Math.max(HIJRI_MIN_YEAR, Math.min(HIJRI_MAX_YEAR, calculatedHYear));
      setHijriView({ year: hYear, month: m.iMonth() });
    }
  }, [parsedDate]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) {
        setIsOpen(false);
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 3. حساب العمر باستخدام dateUtils
  const computedAge = useMemo(() => calculateAge(parsedDate), [parsedDate]);

  // 4. تنسيق التاريخ المعروض باستخدام dateUtils
  const formattedDisplayDate = useMemo(() => {
    if (!parsedDate) return null;
    return calendarMode === 'hijri'
      ? formatHijriDate(parsedDate, cleanLang)
      : formatGregorianDate(parsedDate, cleanLang);
  }, [parsedDate, calendarMode, cleanLang]);

  // 5. حدود التنقل للـ Future
  const todayNoon = useMemo(() => getTodayNoon(), []);

  const isNextGregorianDisabled = useMemo(() => {
    if (!disableFuture) return false;
    const currentViewDate = new Date(gregorianView.year, gregorianView.month, 1, 12, 0, 0);
    const todayViewDate = new Date(todayNoon.getFullYear(), todayNoon.getMonth(), 1, 12, 0, 0);
    return currentViewDate >= todayViewDate;
  }, [disableFuture, gregorianView, todayNoon]);

  const isNextHijriDisabled = useMemo(() => {
    if (!disableFuture) return false;
    const todayM = moment(todayNoon);
    if (!todayM.isValid()) return false;
    const todayHYear = todayM.iYear();
    const todayHMonth = todayM.iMonth();

    if (hijriView.year > todayHYear) return true;
    if (hijriView.year === todayHYear && hijriView.month >= todayHMonth) return true;
    return false;
  }, [disableFuture, hijriView, todayNoon]);

  // 6. التنقل والانتخاب
  const handleMonthOffset = (offset) => {
    if (calendarMode === 'gregorian') {
      if (offset > 0 && isNextGregorianDisabled) return;
      setGregorianView((prev) => {
        let newMonth = prev.month + offset;
        let newYear = prev.year;
        if (newMonth > 11) {
          newMonth = 0;
          newYear += 1;
        } else if (newMonth < 0) {
          newMonth = 11;
          newYear -= 1;
        }
        return { year: newYear, month: newMonth };
      });
    } else {
      if (offset > 0 && isNextHijriDisabled) return;
      setHijriView((prev) => {
        let newMonth = prev.month + offset;
        let newYear = prev.year;
        if (newMonth > 11) {
          newMonth = 0;
          newYear = Math.min(HIJRI_MAX_YEAR, newYear + 1);
        } else if (newMonth < 0) {
          newMonth = 11;
          newYear = Math.max(HIJRI_MIN_YEAR, newYear - 1);
        }
        return { year: newYear, month: newMonth };
      });
    }
  };

  const handleGregorianDaySelect = (day) => {
    const selected = new Date(gregorianView.year, gregorianView.month, day, 12, 0, 0);
    if (disableFuture && selected > todayNoon) return;
    onChange(selected, { calendarMode: 'gregorian' });
    setIsOpen(false);
    setOpenDropdown(null);
  };

  const handleHijriDaySelect = (hDay) => {
    try {
      const m = moment(`${hijriView.year}/${hijriView.month + 1}/${hDay}`, 'iYYYY/iM/iD');
      if (m.isValid()) {
        const gDate = m.toDate();
        const safeGregorianDate = new Date(
          gDate.getFullYear(),
          gDate.getMonth(),
          gDate.getDate(),
          12,
          0,
          0
        );
        if (disableFuture && safeGregorianDate > todayNoon) return;
        onChange(safeGregorianDate, { calendarMode: 'hijri' });
      }
    } catch (e) {
      console.error('Error parsing hijri date:', e);
    }
    setIsOpen(false);
    setOpenDropdown(null);
  };

  // 7. شبكة الأيام
  const gregorianGrid = useMemo(() => {
    const daysInMonth = new Date(gregorianView.year, gregorianView.month + 1, 0).getDate();
    const firstDayOfWeek = new Date(gregorianView.year, gregorianView.month, 1).getDay();
    return { daysInMonth, firstDayOfWeek };
  }, [gregorianView]);

  const hijriGrid = useMemo(() => {
    try {
      const safeYear = Math.max(HIJRI_MIN_YEAR, Math.min(HIJRI_MAX_YEAR, hijriView.year));
      const startOfMonth = moment(`${safeYear}/${hijriView.month + 1}/1`, 'iYYYY/iM/iD');
      if (startOfMonth.isValid() && !isNaN(startOfMonth.iDaysInMonth())) {
        return {
          daysInMonth: startOfMonth.iDaysInMonth(),
          firstDayOfWeek: startOfMonth.day(),
        };
      }
    } catch (e) {
      console.error('Error generating hijri grid:', e);
    }
    return { daysInMonth: 29, firstDayOfWeek: 0 };
  }, [hijriView]);

  // 8. خيارات السنوات والشهور
  const gregorianYearsOptions = useMemo(() => {
    const currentY = todayNoon.getFullYear();
    const safeOffset = Math.max(5, Number(futureYearsOffset) || DEFAULT_FUTURE_YEARS);
    const startYear = disableFuture ? currentY : currentY + safeOffset;
    const endYear = disableFuture ? currentY - 100 : currentY - 30;
    const years = [];
    for (let y = startYear; y >= endYear; y--) {
      years.push(y);
    }
    return years;
  }, [disableFuture, futureYearsOffset, todayNoon]);

  const hijriYearsOptions = useMemo(() => {
    const todayM = moment(todayNoon);
    const currentHY = todayM.isValid() ? todayM.iYear() : 1448;
    const safeOffset = Math.max(5, Number(futureYearsOffset) || DEFAULT_FUTURE_YEARS);
    const maxHY = disableFuture
      ? Math.min(HIJRI_MAX_YEAR, currentHY)
      : Math.min(HIJRI_MAX_YEAR, currentHY + safeOffset);
    const minHY = HIJRI_MIN_YEAR;
    const years = [];
    for (let y = maxHY; y >= minHY; y--) {
      years.push(y);
    }
    return years;
  }, [disableFuture, futureYearsOffset, todayNoon]);

  const isGregorianMonthDisabled = (monthIdx) => {
    if (!disableFuture) return false;
    const checkDate = new Date(gregorianView.year, monthIdx, 1, 12, 0, 0);
    const todayFirstDay = new Date(todayNoon.getFullYear(), todayNoon.getMonth(), 1, 12, 0, 0);
    return checkDate > todayFirstDay;
  };

  const isHijriMonthDisabled = (monthIdx) => {
    if (!disableFuture) return false;
    const todayM = moment(todayNoon);
    if (!todayM.isValid()) return false;
    const todayHYear = todayM.iYear();
    const todayHMonth = todayM.iMonth();

    if (hijriView.year > todayHYear) return true;
    if (hijriView.year === todayHYear && monthIdx > todayHMonth) return true;
    return false;
  };

  const handleSelectToday = () => {
    onChange(getTodayNoon(), { calendarMode });
    setIsOpen(false);
    setOpenDropdown(null);
  };

  const weekDaysHeaders = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(cleanLang, {
      weekday: 'narrow',
      numberingSystem: 'latn',
    });
    const days = [];
    const baseDate = new Date(2023, 0, 1);
    for (let i = 0; i < 7; i++) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + i);
      days.push(formatter.format(d));
    }
    return days;
  }, [cleanLang]);

  return (
    <div className="relative w-full text-start" dir={isRtl ? 'rtl' : 'ltr'} ref={pickerRef}>
      {/* Label and Age */}
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs font-semibold text-semantic-textSecondary">
          {label || t('datePicker.date', 'التاريخ')}
        </label>
        {showAge && (
          <span className="text-[11px] font-bold text-semantic-actionPrimary bg-semantic-surfaceInput px-2 py-0.5 rounded-md border border-semantic-borderInput">
            {t('datePicker.age', 'العمر')}:{' '}
            {computedAge !== null ? `${computedAge} ${t('datePicker.years', 'سنة')}` : '—'}
          </span>
        )}
      </div>

      {/* Main Input Display */}
      <div
        onClick={() => {
          setIsOpen(!isOpen);
          setOpenDropdown(null);
        }}
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={label || t('datePicker.date', 'التاريخ')}
        className="flex items-center justify-between p-2.5 rounded-xl border border-semantic-borderInput bg-semantic-surfaceInput cursor-pointer hover:border-semantic-actionPrimary transition-all"
      >
        <div className="flex items-center gap-2">
          <CalendarIcon size={18} className="text-semantic-actionPrimary" />
          <span
            className={`text-xs font-bold ${
              formattedDisplayDate
                ? 'dir-ltr text-semantic-textPrimary'
                : 'text-semantic-textSecondary'
            }`}
          >
            {formattedDisplayDate || t('datePicker.placeholder', 'اختر التاريخ')}
          </span>
        </div>

        <button
          type="button"
          aria-label={
            calendarMode === 'gregorian'
              ? t('datePicker.switchToHijri', 'التحويل للهجري')
              : t('datePicker.switchToGregorian', 'التحويل للميلادي')
          }
          onClick={(e) => {
            e.stopPropagation();
            const nextMode = calendarMode === 'gregorian' ? 'hijri' : 'gregorian';
            setCalendarMode(nextMode);
            onCalendarTypeChange(nextMode);
            setOpenDropdown(null);
          }}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-semantic-surfaceCard border border-semantic-borderCard text-[11px] font-bold text-semantic-textSecondary hover:text-semantic-actionPrimary transition-colors"
        >
          <Globe size={13} />
          <span>
            {calendarMode === 'gregorian'
              ? t('datePicker.gregorian', 'ميلادي')
              : t('datePicker.hijri', 'هجري')}
          </span>
        </button>
      </div>

      {/* Popover Card */}
      {isOpen && (
        <div className="absolute z-50 mt-2 w-full max-w-sm rounded-2xl border border-semantic-borderCard bg-semantic-surfaceCard p-4 shadow-xl backdrop-blur-md">
          {/* Sub-component: Header */}
          <DatePickerHeader
            calendarMode={calendarMode}
            gregorianView={gregorianView}
            hijriView={hijriView}
            openDropdown={openDropdown}
            setOpenDropdown={setOpenDropdown}
            handleMonthOffset={handleMonthOffset}
            isNextDisabled={
              calendarMode === 'gregorian' ? isNextGregorianDisabled : isNextHijriDisabled
            }
            isRtl={isRtl}
            cleanLang={cleanLang}
            gregorianYearsOptions={gregorianYearsOptions}
            hijriYearsOptions={hijriYearsOptions}
            isGregorianMonthDisabled={isGregorianMonthDisabled}
            isHijriMonthDisabled={isHijriMonthDisabled}
            onSelectGregorianMonth={(m) => setGregorianView({ ...gregorianView, month: m })}
            onSelectHijriMonth={(m) => setHijriView({ ...hijriView, month: m })}
            onSelectYear={(y) => {
              if (calendarMode === 'gregorian') setGregorianView({ ...gregorianView, year: y });
              else setHijriView({ ...hijriView, year: y });
            }}
            onClose={() => {
              setIsOpen(false);
              setOpenDropdown(null);
            }}
            t={t}
          />

          {/* Sub-component: Days Grid */}
          <DatePickerDaysGrid
            calendarMode={calendarMode}
            weekDaysHeaders={weekDaysHeaders}
            gregorianGrid={gregorianGrid}
            hijriGrid={hijriGrid}
            gregorianView={gregorianView}
            hijriView={hijriView}
            disableFuture={disableFuture}
            todayNoon={todayNoon}
            parsedDate={parsedDate}
            handleGregorianDaySelect={handleGregorianDaySelect}
            handleHijriDaySelect={handleHijriDaySelect}
          />

          {/* Quick Actions */}
          <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-semantic-borderInput">
            <button
              type="button"
              onClick={handleSelectToday}
              className="flex-1 py-1.5 rounded-lg bg-semantic-actionPrimary/10 text-semantic-actionPrimary font-bold text-xs hover:bg-semantic-actionPrimary/20 transition-colors"
            >
              {t('datePicker.today', 'اليوم')}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setOpenDropdown(null);
              }}
              className="flex-1 py-1.5 rounded-lg bg-semantic-surfaceInput text-semantic-textSecondary font-bold text-xs hover:bg-semantic-borderInput transition-colors"
            >
              {t('datePicker.close', 'إغلاق')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
