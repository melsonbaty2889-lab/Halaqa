import React, { useState, useMemo } from 'react';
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
import { Card, Btn, Input } from '@/components/UI';
import { UI } from '@/theme/styles';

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

  const toText = (val) =>
    typeof safeString === 'function' ? safeString(val) : String(val || '');

  const studentName = toText(student?.name || student?.student_name);
  const memorizationVal = toText(record?.new_memorization || record?.memorization);
  const reviewVal = toText(record?.review || record?.revision || record?.review_text);
  const gradeVal = toText(record?.session_grade ?? record?.rating ?? record?.score);
  const rawStatus = record?.attendance_status || record?.status;
  const statusVal =
    typeof rawStatus === 'string' ? rawStatus.trim().toLowerCase() : rawStatus;

  const recipientBadge =
    recipientType === 'student'
      ? t('reports.recipient.student', 'الطالب')
      : t('reports.recipient.parent', 'ولي الأمر');

  const hasMismatchWarning = useMemo(() => {
    const isAbsent = statusVal === 'absent' || statusVal === 'excused';
    const hasProgress = Boolean(memorizationVal || reviewVal);
    return isAbsent && hasProgress;
  }, [statusVal, memorizationVal, reviewVal]);

  const previewLines = useMemo(() => {
    if (!previewText) return [];
    return String(previewText).split(/\r?\n/);
  }, [previewText]);

  const handlePhoneKeyDown = (e) => {
    if (e.key === 'Enter' && !savingPhone) {
      e.preventDefault();
      onSavePhone?.(student.id);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onCancelEditPhone?.();
    }
  };

  return (
    <Card
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`p-3.5 rounded-xl flex flex-col gap-3 border transition-all duration-200 font-cairo min-w-0 ${
        isSent
          ? 'bg-semantic-surfaceCard border-semantic-success/30 opacity-95'
          : `${UI.card}`
      }`}
    >
      <div className="flex justify-between items-start gap-2 min-w-0">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-bold text-xs sm:text-sm text-semantic-textPrimary truncate">
              {studentName}
            </span>
            {parentPhone && (
              <span className="bg-semantic-surfaceInput text-semantic-textSecondary border border-semantic-borderInput px-1.5 py-0.5 rounded-md text-[10px] font-medium shrink-0">
                {recipientBadge}
              </span>
            )}
            {isSent && (
              <span className="bg-semantic-successBg text-semantic-success border border-semantic-successBorder px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 shrink-0">
                <CheckCircle2 size={10} />
                {t('reports.card.sent', 'مرسل')}
              </span>
            )}
            {isCopied && (
              <span className="bg-semantic-surfaceSecondary text-semantic-textSecondary border border-semantic-borderInput px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 shrink-0">
                <Check size={10} />
                {t('reports.card.copied', 'تم النسخ')}
              </span>
            )}
            {hasMismatchWarning && (
              <span
                title={t('reports.card.mismatch_hint', 'تم تسجيل حفظ/مراجعة لطالب مسجل غائباً')}
                className="bg-semantic-warning/15 text-semantic-warning border border-semantic-warning/30 px-1.5 py-0.5 rounded-md text-[10px] font-semibold flex items-center gap-1 shrink-0"
              >
                <AlertTriangle size={10} />
                {t('reports.card.mismatch', 'تنبيه بيانات')}
              </span>
            )}
          </div>

          {isEditingPhone ? (
            <div className="flex items-center gap-1.5 mt-2 flex-wrap">
              <Input
                type="tel"
                dir="ltr"
                value={tempPhoneValue}
                onChange={(e) => setTempPhoneValue?.(e.target.value)}
                onKeyDown={handlePhoneKeyDown}
                autoFocus
                className={`${UI.input} py-1 px-2 text-xs w-36`}
              />
              <Btn
                onClick={() => onSavePhone?.(student.id)}
                disabled={savingPhone}
                className="py-1 px-2.5 text-[11px] bg-semantic-success hover:opacity-90 border-0 text-semantic-textPrimary font-semibold rounded-lg flex items-center gap-1"
              >
                {savingPhone ? (
                  <Loader2 size={10} className="animate-spin" />
                ) : (
                  <Save size={10} />
                )}
                {t('common.save', 'حفظ')}
              </Btn>
              <Btn
                variant="outline"
                onClick={() => onCancelEditPhone?.()}
                disabled={savingPhone}
                className="p-1 border-semantic-borderInput hover:bg-semantic-surfaceSecondary rounded-lg text-semantic-textSecondary"
              >
                <X size={12} />
              </Btn>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <span
                dir="ltr"
                className={`text-[11px] ${
                  parentPhone
                    ? 'text-semantic-textSecondary'
                    : 'text-semantic-actionPrimary font-medium'
                }`}
              >
                {parentPhone || t('reports.card.no_phone', 'لا يوجد رقم')}
              </span>
              <button
                type="button"
                onClick={() => onStartEditPhone?.(student.id, parentPhone)}
                className="bg-transparent border-0 text-semantic-actionPrimary p-0 text-[11px] cursor-pointer flex items-center gap-0.5 font-semibold hover:underline"
              >
                <Edit size={10} />
                {parentPhone
                  ? t('common.edit', 'تعديل')
                  : t('common.add', '+ إضافة')}
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {previewText && (
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              title={t('reports.card.preview', 'معاينة الرسالة')}
              className={`border rounded-lg p-1.5 cursor-pointer transition-all ${
                showPreview
                  ? 'bg-semantic-actionPrimary/15 text-semantic-actionPrimary border-semantic-actionPrimary/40'
                  : 'bg-semantic-surfaceSecondary hover:bg-semantic-borderInput text-semantic-textSecondary border-semantic-borderInput'
              }`}
            >
              <Eye size={12} />
            </button>
          )}
          {isSent && (
            <button
              type="button"
              onClick={() => onResetSent?.(student.id)}
              title={t('reports.card.reset_sent', 'إعادة تعيين الحالة')}
              className="bg-semantic-surfaceSecondary hover:bg-semantic-borderInput text-semantic-textSecondary hover:text-semantic-textPrimary border border-semantic-borderInput rounded-lg p-1.5 cursor-pointer transition-all"
            >
              <RotateCcw size={12} />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 bg-semantic-surfaceInput border border-semantic-borderInput p-2.5 rounded-lg text-center text-xs tabular-nums">
        <div className="min-w-0 overflow-hidden">
          <span className="text-semantic-textSecondary block text-[10px] mb-0.5 font-medium truncate">
            {t('reports.card.memorization', 'حفظ')}
          </span>
          <span className="text-semantic-textPrimary font-semibold truncate block">
            {memorizationVal || '---'}
          </span>
        </div>
        <div className="min-w-0 overflow-hidden">
          <span className="text-semantic-textSecondary block text-[10px] mb-0.5 font-medium truncate">
            {t('reports.card.review', 'مراجعة')}
          </span>
          <span className="text-semantic-textPrimary font-semibold truncate block">
            {reviewVal || '---'}
          </span>
        </div>
        <div className="min-w-0 overflow-hidden">
          <span className="text-semantic-textSecondary block text-[10px] mb-0.5 font-medium truncate">
            {t('reports.card.grade', 'تقييم')}
          </span>
          <span className="text-semantic-actionPrimary font-bold truncate block">
            {gradeVal || '---'}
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

      <div className="flex gap-2 min-w-0">
        <Btn
          variant="outline"
          disabled={savingPhone}
          onClick={() => onCopy?.(student, record)}
          className="p-2 border-semantic-borderInput hover:bg-semantic-surfaceSecondary rounded-xl transition-all shrink-0"
          title={t('reports.card.copy', 'نسخ التقرير')}
        >
          {isCopied ? (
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
