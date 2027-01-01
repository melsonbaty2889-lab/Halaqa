import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  RotateCcw,
  Copy,
  Check,
  Save,
  X,
  Edit,
  PhoneCall,
  Loader2,
  MessageSquare,
  Eye,
  AlertTriangle,
} from 'lucide-react';
import { Card, Btn } from '@/components/UI';
import PhoneInput from '@/components/UI/PhoneInput';
import { UI } from '@/theme/styles';
import { COUNTRIES_MAP } from '@/constants/countries';
import {
  parsePhoneNumber,
  formatDigits,
  formatPhoneNumber,
  normalizePhone,
} from '@/utils/formatters';

export default function StudentReportCard({
  student,
  record,
  isSent,
  isCopied = false,
  parentPhone,
  recipientType = 'parent',
  isEditingPhone,
  tempPhoneValue,
  savingPhone,
  safeString,
  previewText = '',
  onCopy,
  onSendWhatsApp,
  onResetSent,
  onStartEditPhone,
  onSavePhone,
  onCancelEditPhone,
  setTempPhoneValue,
}) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const isRtl = i18n?.dir ? i18n.dir() === 'rtl' : currentLang.startsWith('ar');

  const [showPreview, setShowPreview] = useState(false);
  const [localCopied, setLocalCopied] = useState(false);
  const [editCountryCode, setEditCountryCode] = useState('');
  const [editLocalPhone, setEditLocalPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');

  const copyTimerRef = useRef(null);
  const mountedRef = useRef(true);
  const wasEditingRef = useRef(false);
  const editingStudentIdRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const toText = (val) =>
    typeof safeString === 'function' ? safeString(val) : String(val || '');

  const studentName = toText(student?.name || student?.student_name);

  useEffect(() => {
    const currentStudentId = student?.id ?? null;
    const isEnteringEdit =
      isEditingPhone &&
      (!wasEditingRef.current || editingStudentIdRef.current !== currentStudentId);

    wasEditingRef.current = Boolean(isEditingPhone);
    editingStudentIdRef.current = currentStudentId;

    if (!isEditingPhone) {
      setPhoneError('');
      return;
    }

    if (!isEnteringEdit) return;

    const source = parentPhone || '';
    const parsed = parsePhoneNumber(source);
    const matchedCountry = Object.values(COUNTRIES_MAP || {}).find(
      (c) => c?.dialCode && c.dialCode === parsed?.dialCode
    );

    setEditCountryCode(matchedCountry?.code || '');
    setEditLocalPhone(
      parsed?.phone || formatDigits(source).replace(/\D/g, '')
    );
    setPhoneError('');
  }, [isEditingPhone, student?.id, parentPhone]);

  const memorizationVal = toText(record?.new_memorization || record?.memorization);
  const reviewVal = toText(record?.review || record?.revision || record?.review_text);
  const gradeVal = toText(record?.session_grade ?? record?.rating ?? record?.score);
  const rawStatus = record?.attendance_status || record?.status;
  const statusVal =
    typeof rawStatus === 'string' ? rawStatus.trim().toLowerCase() : rawStatus;

  const hasRecordForDay = Boolean(record && Object.keys(record).length > 0);
  const emptyMetricLabel = hasRecordForDay
    ? t('reports.card.empty_recorded', 'بدون إدخال')
    : t('reports.card.no_record', 'لا يوجد تسجيل');

  const recipientBadge =
    recipientType === 'student'
      ? t('reports.recipient.student', 'الطالب')
      : t('reports.recipient.parent', 'ولي الأمر');

  const statusLabel = useMemo(() => {
    const map = {
      present: t('reports.status.present', 'حاضر'),
      late: t('reports.status.late', 'متأخر'),
      absent: t('reports.status.absent', 'غائب'),
      excused: t('reports.status.excused', 'غائب بعذر'),
      holiday: t('reports.status.holiday', 'إجازة'),
    };
    return map[statusVal] || null;
  }, [statusVal, t]);

  const hasMismatchWarning = useMemo(() => {
    const isAbsent = statusVal === 'absent' || statusVal === 'excused';
    const hasProgress = Boolean(memorizationVal || reviewVal);
    return isAbsent && hasProgress;
  }, [statusVal, memorizationVal, reviewVal]);

  const previewLines = useMemo(() => {
    if (!previewText) return [];
    return String(previewText).split(/\r?\n/);
  }, [previewText]);

  const isCardCopied = isCopied || localCopied;

  const buildCombinedPhone = (
    nextLocal = editLocalPhone,
    nextCode = editCountryCode
  ) => {
    const raw = formatDigits(String(nextLocal || '')).trim();
    if (!raw) return '';
    if (raw.startsWith('+') || raw.startsWith('00')) {
      const normalized = normalizePhone(raw);
      return normalized ? `+${normalized}` : raw;
    }

    const code = String(nextCode || '').trim().toUpperCase();
    if (code) {
      const formatted = formatPhoneNumber(raw, code);
      const normalized = normalizePhone(formatted, code);
      return normalized ? `+${normalized}` : formatted;
    }

    const digits = raw.replace(/\D/g, '');
    return digits;
  };

  const handlePhoneChange = (e) => {
    const val = e?.target?.value ?? '';
    setEditLocalPhone(val);
    setPhoneError('');
    setTempPhoneValue?.(buildCombinedPhone(val, editCountryCode));
  };

  const handleCountryChange = (nextCode) => {
    const normalizedCode = nextCode || '';
    setEditCountryCode(normalizedCode);
    setPhoneError('');
    setTempPhoneValue?.(buildCombinedPhone(editLocalPhone, normalizedCode));
  };

  const handleSaveWithPhoneInput = () => {
    const combined = buildCombinedPhone(editLocalPhone, editCountryCode);
    const normalized = normalizePhone(combined, editCountryCode || null);

    if (!combined || !normalized) {
      const digitsOnly = String(combined || '').replace(/\D/g, '');
      if (!digitsOnly) {
        setPhoneError(t('reports.phone_required', 'أدخل رقم الهاتف أولاً'));
      } else {
        setPhoneError(
          t('reports.phone_invalid_length', 'الرقم لازم يكون بين 8 و15 رقم')
        );
      }
      return;
    }

    const finalPhone = `+${normalized}`;
    setTempPhoneValue?.(finalPhone);
    onSavePhone?.(student.id, finalPhone);
  };

  const handleCopyClick = async () => {
    try {
      const result = await onCopy?.(student, record);
      if (result === false || !mountedRef.current) return;

      setLocalCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        if (mountedRef.current) setLocalCopied(false);
      }, 1800);
    } catch {
      if (mountedRef.current) setLocalCopied(false);
    }
  };

  const handlePhoneKeyDown = (e) => {
    if (e.key === 'Enter' && !savingPhone) {
      e.preventDefault();
      handleSaveWithPhoneInput();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onCancelEditPhone?.();
    }
  };

  const previewLabel = studentName
    ? t('reports.card.preview_for', 'معاينة رسالة {{name}}', { name: studentName })
    : t('reports.card.preview', 'معاينة الرسالة');

  const editPhoneLabel = parentPhone
    ? t('reports.card.edit_phone_for', 'تعديل رقم هاتف {{name}}', {
        name: studentName,
      })
    : t('reports.card.add_phone_for', 'إضافة رقم هاتف {{name}}', {
        name: studentName,
      });

  return (
    <Card
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`p-3 rounded-xl flex flex-col gap-2.5 border transition-all duration-200 font-cairo min-w-0 ${
        isSent
          ? 'bg-semantic-surfaceCard border-semantic-success/35'
          : `${UI.card}`
      }`}
    >
      <div className="flex flex-col gap-1 min-w-0">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
            <span className="font-bold text-xs sm:text-sm text-semantic-textPrimary truncate">
              {studentName}
            </span>
            {parentPhone && (
              <span className="bg-semantic-surfaceInput text-semantic-textSecondary border border-semantic-borderInput px-1.5 py-0.5 rounded-md text-[10px] font-medium shrink-0">
                {recipientBadge}
              </span>
            )}
            {statusLabel && (
              <span className="bg-semantic-surfaceSecondary/80 text-semantic-textSecondary border border-semantic-borderInput px-1.5 py-0.5 rounded-md text-[10px] font-medium shrink-0">
                {statusLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {previewText && (
              <button
                type="button"
                onClick={() => setShowPreview((v) => !v)}
                aria-expanded={showPreview}
                aria-label={previewLabel}
                title={t('reports.card.preview', 'معاينة الرسالة')}
                className={`border rounded-lg p-1.5 cursor-pointer transition-all ${
                  showPreview
                    ? 'bg-semantic-actionPrimary/15 text-semantic-actionPrimary border-semantic-actionPrimary/40'
                    : 'bg-semantic-surfaceSecondary hover:bg-semantic-borderInput text-semantic-textSecondary border-semantic-borderInput'
                }`}
              >
                <Eye size={13} />
              </button>
            )}
            {isSent && (
              <button
                type="button"
                disabled={savingPhone}
                onClick={() => onResetSent?.(student.id)}
                aria-label={t(
                  'reports.card.reset_sent_local_for',
                  'إعادة تعيين حالة {{name}} محلياً (لا يحذف السجل)',
                  { name: studentName }
                )}
                title={t(
                  'reports.card.reset_sent_local',
                  'إعادة تعيين محلياً (لا يحذف السجل)'
                )}
                className="bg-semantic-surfaceSecondary hover:bg-semantic-borderInput text-semantic-textSecondary hover:text-semantic-textPrimary border border-semantic-borderInput rounded-lg p-1.5 cursor-pointer transition-all disabled:opacity-50"
              >
                <RotateCcw size={13} />
              </button>
            )}
          </div>
        </div>

        {(isSent || isCardCopied || hasMismatchWarning) && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {isSent && (
              <span className="bg-semantic-successBg text-semantic-success border border-semantic-successBorder px-2 py-0.5 rounded-md text-[10px] font-bold inline-flex items-center gap-1 shrink-0">
                <CheckCircle2 size={10} />
                {t('reports.card.sent', 'مرسل')}
              </span>
            )}
            {isCardCopied && (
              <span className="bg-semantic-surfaceSecondary text-semantic-textSecondary border border-semantic-borderInput px-2 py-0.5 rounded-md text-[10px] font-bold inline-flex items-center gap-1 shrink-0">
                <Check size={10} />
                {t('reports.card.copied', 'تم النسخ')}
              </span>
            )}
            {hasMismatchWarning && (
              <span
                title={t(
                  'reports.card.mismatch_hint',
                  'تم تسجيل حفظ/مراجعة لطالب مسجل غائباً'
                )}
                className="bg-semantic-warning/15 text-semantic-warning border border-semantic-warning/30 px-1.5 py-0.5 rounded-md text-[10px] font-semibold inline-flex items-center gap-1 shrink-0"
              >
                <AlertTriangle size={10} />
                {t('reports.card.mismatch', 'تنبيه بيانات')}
              </span>
            )}
          </div>
        )}

        {isEditingPhone ? (
          <div
            className="flex flex-col gap-1.5 pt-1 w-full min-w-0"
            onKeyDown={handlePhoneKeyDown}
          >
            <PhoneInput
              countryCode={editCountryCode}
              phone={editLocalPhone}
              onCountryChange={handleCountryChange}
              onPhoneChange={handlePhoneChange}
              error={phoneError}
              lang={currentLang}
              isRtl={isRtl}
              t={t}
            />
            <div className="flex items-center gap-1.5">
              <Btn
                onClick={handleSaveWithPhoneInput}
                disabled={savingPhone}
                className="flex-1 h-8 py-0 px-2.5 text-[11px] bg-semantic-success hover:opacity-90 border-0 text-semantic-textPrimary font-semibold rounded-lg inline-flex items-center justify-center gap-1 whitespace-nowrap"
              >
                {savingPhone ? (
                  <Loader2 size={11} className="animate-spin" />
                ) : (
                  <Save size={11} />
                )}
                <span>{t('common.save', 'حفظ')}</span>
              </Btn>
              <Btn
                variant="outline"
                onClick={() => onCancelEditPhone?.()}
                disabled={savingPhone}
                aria-label={t('common.cancel', 'إلغاء')}
                className="h-8 py-0 px-2.5 border-semantic-borderInput hover:bg-semantic-surfaceSecondary rounded-lg text-semantic-textSecondary shrink-0"
              >
                <X size={12} />
              </Btn>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 pt-0.5 flex-wrap">
            <span
              dir="ltr"
              className={`text-[11px] font-mono ${
                parentPhone
                  ? 'text-semantic-textSecondary'
                  : 'text-semantic-actionPrimary font-medium'
              }`}
            >
              {parentPhone || t('reports.card.no_phone', 'لا يوجد رقم')}
            </span>
            <button
              type="button"
              aria-expanded={Boolean(isEditingPhone)}
              aria-label={editPhoneLabel}
              onClick={() => onStartEditPhone?.(student.id, parentPhone)}
              className="bg-transparent border-0 text-semantic-actionPrimary p-0 text-[11px] cursor-pointer inline-flex items-center gap-0.5 font-semibold hover:underline"
            >
              <Edit size={10} />
              {parentPhone
                ? t('common.edit', 'تعديل')
                : t('common.add', '+ إضافة')}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 divide-x divide-x-reverse divide-semantic-borderInput bg-semantic-surfaceInput border border-semantic-borderInput rounded-lg text-center text-xs tabular-nums">
        <div className="min-w-0 overflow-hidden py-1.5 px-1.5">
          <span className="text-semantic-textSecondary block text-[10px] mb-0.5 font-medium truncate">
            {t('reports.card.memorization', 'حفظ')}
          </span>
          <span
            className={`font-semibold truncate block ${
              memorizationVal
                ? 'text-semantic-textPrimary'
                : 'text-semantic-textSecondary/70 text-[11px]'
            }`}
          >
            {memorizationVal || emptyMetricLabel}
          </span>
        </div>
        <div className="min-w-0 overflow-hidden py-1.5 px-1.5">
          <span className="text-semantic-textSecondary block text-[10px] mb-0.5 font-medium truncate">
            {t('reports.card.review', 'مراجعة')}
          </span>
          <span
            className={`font-semibold truncate block ${
              reviewVal
                ? 'text-semantic-textPrimary'
                : 'text-semantic-textSecondary/70 text-[11px]'
            }`}
          >
            {reviewVal || emptyMetricLabel}
          </span>
        </div>
        <div className="min-w-0 overflow-hidden py-1.5 px-1.5">
          <span className="text-semantic-textSecondary block text-[10px] mb-0.5 font-medium truncate">
            {t('reports.card.grade', 'تقييم')}
          </span>
          <span
            className={`font-bold truncate block ${
              gradeVal
                ? 'text-semantic-actionPrimary'
                : 'text-semantic-textSecondary/70 text-[11px]'
            }`}
          >
            {gradeVal || emptyMetricLabel}
          </span>
        </div>
      </div>

      {showPreview && previewLines.length > 0 && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="bg-semantic-surfaceSecondary/70 border border-semantic-borderInput rounded-lg p-2.5 text-[11px] leading-relaxed text-semantic-textPrimary space-y-1 break-words"
        >
          {previewLines.map((line, idx) => (
            <div
              key={idx}
              dir={isRtl ? 'rtl' : 'ltr'}
              style={{ unicodeBidi: 'plaintext' }}
              className={isRtl ? 'text-right' : 'text-left'}
            >
              {line.trim() === '' ? '\u00A0' : line}
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 min-w-0">
        <Btn
          variant="outline"
          disabled={savingPhone}
          onClick={handleCopyClick}
          className="py-2 px-2.5 border-semantic-borderInput hover:bg-semantic-surfaceSecondary rounded-xl transition-all shrink-0"
          aria-label={t('reports.card.copy_for', 'نسخ تقرير {{name}}', {
            name: studentName,
          })}
          title={t('reports.card.copy', 'نسخ التقرير')}
        >
          {isCardCopied ? (
            <Check size={14} className="text-semantic-success" />
          ) : (
            <Copy size={14} className="text-semantic-textSecondary" />
          )}
        </Btn>

        {parentPhone ? (
          <Btn
            disabled={savingPhone}
            onClick={() => onSendWhatsApp?.(student, record)}
            className={`flex-1 min-w-0 py-2 font-bold text-xs justify-center gap-1.5 rounded-xl transition-all ${
              isSent
                ? 'bg-semantic-surfaceSecondary text-semantic-textSecondary border-semantic-borderInput hover:bg-semantic-borderInput'
                : 'bg-semantic-success hover:opacity-90 text-semantic-textPrimary border-0 shadow-main'
            }`}
          >
            <MessageSquare size={13} className="shrink-0" />
            <span className="truncate">
              {isSent
                ? t('reports.card.resend', 'إعادة إرسال')
                : t('reports.card.send_whatsapp', 'إرسال عبر الواتساب')}
            </span>
          </Btn>
        ) : (
          <Btn
            variant="outline"
            disabled={savingPhone}
            onClick={() => onStartEditPhone?.(student.id, '')}
            className="flex-1 min-w-0 border-dashed border-semantic-actionPrimary/50 text-semantic-actionPrimary py-2 font-semibold text-xs justify-center gap-1 hover:bg-semantic-actionPrimary/10 rounded-xl"
          >
            <PhoneCall size={12} className="shrink-0" />
            <span className="truncate">
              {t('reports.card.add_phone', 'أضف رقم الهاتف')}
            </span>
          </Btn>
        )}
      </div>
    </Card>
  );
}
