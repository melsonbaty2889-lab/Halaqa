import React from 'react';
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

  const studentName = safeString(student?.name || student?.student_name);
  const recipientBadge =
    recipientType === 'student'
      ? t('reports.recipient.student', 'الطالب')
      : t('reports.recipient.parent', 'ولي الأمر');

  const handlePhoneKeyDown = (e) => {
    if (e.key === 'Enter' && !savingPhone) {
      e.preventDefault();
      onSavePhone(student.id);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onCancelEditPhone();
    }
  };

  return (
    <Card
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`p-3.5 rounded-xl flex flex-col gap-3 border transition-all duration-200 font-cairo min-w-0 ${
        isSent
          ? 'bg-semantic-surfaceCard border-semantic-success/30 opacity-90'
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
          </div>

          {isEditingPhone ? (
            <div className="flex items-center gap-1.5 mt-2 flex-wrap">
              <Input
                type="tel"
                dir="ltr"
                value={tempPhoneValue}
                onChange={(e) => setTempPhoneValue(e.target.value)}
                onKeyDown={handlePhoneKeyDown}
                autoFocus
                className={`${UI.input} py-1 px-2 text-xs w-36`}
              />
              <Btn
                onClick={() => onSavePhone(student.id)}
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
                onClick={onCancelEditPhone}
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
                onClick={() => onStartEditPhone(student.id, parentPhone)}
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

        {isSent && (
          <button
            type="button"
            onClick={() => onResetSent(student.id)}
            title={t('reports.card.reset_sent', 'إعادة تعيين الحالة')}
            className="bg-semantic-surfaceSecondary hover:bg-semantic-borderInput text-semantic-textSecondary hover:text-semantic-textPrimary border border-semantic-borderInput rounded-lg p-1.5 cursor-pointer transition-all shrink-0"
          >
            <RotateCcw size={12} />
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-1.5 bg-semantic-surfaceInput border border-semantic-borderInput p-2.5 rounded-lg text-center text-xs tabular-nums">
        <div className="min-w-0 overflow-hidden">
          <span className="text-semantic-textSecondary block text-[10px] mb-0.5 font-medium truncate">
            {t('reports.card.memorization', 'حفظ')}
          </span>
          <span className="text-semantic-textPrimary font-semibold truncate block">
            {safeString(record?.new_memorization) || '---'}
          </span>
        </div>
        <div className="min-w-0 overflow-hidden">
          <span className="text-semantic-textSecondary block text-[10px] mb-0.5 font-medium truncate">
            {t('reports.card.review', 'مراجعة')}
          </span>
          <span className="text-semantic-textPrimary font-semibold truncate block">
            {safeString(record?.review) || '---'}
          </span>
        </div>
        <div className="min-w-0 overflow-hidden">
          <span className="text-semantic-textSecondary block text-[10px] mb-0.5 font-medium truncate">
            {t('reports.card.grade', 'تقييم')}
          </span>
          <span className="text-semantic-actionPrimary font-bold truncate block">
            {safeString(record?.session_grade) || '---'}
          </span>
        </div>
      </div>

      <div className="flex gap-2 min-w-0">
        <Btn
          variant="outline"
          onClick={() => onCopy(student, record)}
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
            onClick={() => onSendWhatsApp(student, record)}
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
            onClick={() => onStartEditPhone(student.id, '')}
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
