// src/components/Attendance/AttendanceCard.jsx
import React, { useMemo, useCallback } from 'react';
import {
  User,
  CheckCircle2,
  XCircle,
  Clock,
  Send,
  BookOpen,
  Star,
  Sparkles
} from 'lucide-react';
import { formatName } from '@/utils/formatters';
import UI from '@/theme/styles';

const pickLocalizedValue = (val, isRtl) => {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    const preferred = isRtl ? ['ar', 'ur', 'en'] : ['en', 'fr', 'tr', 'id', 'ar'];
    for (const k of preferred) {
      if (val[k] && String(val[k]).trim() !== '') return String(val[k]);
    }
    const found = Object.values(val).find((v) => typeof v === 'string' && v.trim() !== '');
    return found ? String(found) : '';
  }
  return String(val);
};

const formatCurriculumItemLabel = (item, isRtl) => {
  if (!item) return '';
  const baseTitle = pickLocalizedValue(item.title, isRtl) || item.book_name || '';
  const details = [];

  if (item.surah_number) {
    const ayahRange =
      item.from_ayah && item.to_ayah
        ? `${item.from_ayah}-${item.to_ayah}`
        : item.from_ayah || item.to_ayah || '';
    details.push(ayahRange ? `${item.surah_number} (${ayahRange})` : `#${item.surah_number}`);
  } else if (item.from_page || item.to_page) {
    details.push(
      item.from_page && item.to_page
        ? `p. ${item.from_page}-${item.to_page}`
        : `p. ${item.from_page || item.to_page}`
    );
  } else if (item.chapter_number) {
    details.push(`#${item.chapter_number}`);
  }

  return details.length > 0 ? `${baseTitle} — ${details.join(' ')}` : baseTitle;
};

const AttendanceCard = ({
  student,
  data = {},
  curriculumItems = [],
  onChangeField,
  t,
  isRtl
}) => {
  const status = data.status || 'present';
  const memorization = data.new_memorization || '';
  const review = data.retention_assignment || '';
  const lessonActivity = data.lesson_activity || '';
  const grade = data.session_grade ?? 10;
  const rating = Math.round(grade / 2) || 5;
  const notes = data.notes || '';

  const track = student.track || student.halaqa_track || 'hifz';
  const datalistId = `curriculum-items-${student.id}`;
  const displayName = formatName(student.name);

  const itemOptions = useMemo(() => {
    if (!Array.isArray(curriculumItems) || curriculumItems.length === 0) return [];
    return curriculumItems
      .map((item) => ({
        id: item.id,
        label: formatCurriculumItemLabel(item, isRtl),
        rawTitle: pickLocalizedValue(item.title, isRtl)
      }))
      .filter((opt) => opt.label);
  }, [curriculumItems, isRtl]);

  const handleCurriculumTextChange = useCallback(
    (fieldName, nextValue) => {
      onChangeField(student.id, fieldName, nextValue);

      const normalized = String(nextValue || '').trim().toLowerCase();
      if (!normalized) {
        onChangeField(student.id, 'curriculum_item_id', null);
        return;
      }

      const matched = itemOptions.find(
        (opt) =>
          opt.label.toLowerCase() === normalized ||
          (opt.rawTitle && opt.rawTitle.toLowerCase() === normalized)
      );

      onChangeField(student.id, 'curriculum_item_id', matched ? matched.id : null);
    },
    [itemOptions, onChangeField, student.id]
  );

  const handleStatusChange = (newStatus) => {
    onChangeField(student.id, 'status', newStatus);
  };

  const handleSendMessaging = () => {
    if (!student.phone) return;

    const cleanPhone = student.phone.replace(/[^0-9]/g, '');
    const formattedPhone = cleanPhone.startsWith('0') ? `2${cleanPhone}` : cleanPhone;

    const statusText =
      status === 'present'
        ? t('attendance.presentStatus', 'حاضر')
        : status === 'late'
        ? t('attendance.lateStatus', 'متأخر')
        : status === 'absent'
        ? t('attendance.absentStatus', 'غائب')
        : t('attendance.excusedStatus', 'مستأذن');

    const memText = memorization || '-';
    const revText = review || '-';
    const lessonText = lessonActivity
      ? `\n*${t('attendance.curriculumLesson', 'الدرس / النشاط')}:* ${lessonActivity}`
      : '';
    const notesText = notes || '-';
    const starsStr = '⭐'.repeat(rating);

    const isAttended = status === 'present' || status === 'late';
    const presentDetails = isAttended
      ? `*${t('attendance.newMemorization', 'التحصيل الجديد')}:* ${memText}\n*${t('attendance.retentionReview', 'المراجعة والتثبيت')}:* ${revText}${lessonText}\n*${t('attendance.dailyRating', 'التقييم')}:* ${starsStr} (${rating}/5)\n`
      : '';

    const message = `*${t('attendance.reportTitle', 'تقرير الأداء اليومي')}*
----------------------------------
*${t('attendance.studentName', 'الطالب')}:* ${displayName}
*${t('attendance.attendanceStatus', 'حالة الحضور')}:* ${statusText}
${presentDetails}*${t('attendance.instructorNotes', 'ملاحظات المعلم')}:* ${notesText}`;

    const url = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const renderCurriculumDatalist = () => {
    if (itemOptions.length === 0) return null;
    return (
      <datalist id={datalistId}>
        {itemOptions.map((opt) => (
          <option key={opt.id} value={opt.label} />
        ))}
      </datalist>
    );
  };

  const renderTrackFields = () => {
    switch (track) {
      case 'muraja':
        return (
          <div className="w-full">
            <label className="block text-xs font-semibold text-semantic-textSecondary mb-1.5 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-semantic-warning shrink-0" />
              <span>{t('attendance.retentionReview', 'مقدار المراجعة والتثبيت')}</span>
            </label>
            <input
              type="text"
              list={itemOptions.length > 0 ? datalistId : undefined}
              value={review}
              onChange={(e) => handleCurriculumTextChange('retention_assignment', e.target.value)}
              placeholder={t('attendance.enterReviewAmount', 'أدخل أو اختر نطاق المراجعة والتثبيت...')}
              className={UI.input}
            />
          </div>
        );

      case 'tilawah':
        return (
          <div className="w-full">
            <label className="block text-xs font-semibold text-semantic-textSecondary mb-1.5 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
              <span>{t('attendance.tilawahAmount', 'مقدار التلاوة والمتابعة')}</span>
            </label>
            <input
              type="text"
              list={itemOptions.length > 0 ? datalistId : undefined}
              value={memorization}
              onChange={(e) => handleCurriculumTextChange('new_memorization', e.target.value)}
              placeholder={t('attendance.enterTilawahAmount', 'أدخل أو اختر مقدار التلاوة أو الصفحات...')}
              className={UI.input}
            />
          </div>
        );

      case 'general':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-semantic-textSecondary mb-1.5 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
                  <span>{t('attendance.newMemorization', 'التحصيل الجديد')}</span>
                </label>
                <input
                  type="text"
                  list={itemOptions.length > 0 ? datalistId : undefined}
                  value={memorization}
                  onChange={(e) => handleCurriculumTextChange('new_memorization', e.target.value)}
                  placeholder={t('attendance.enterMemorizationAmount', 'أدخل مقدار التحصيل الجديد...')}
                  className={UI.input}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-semantic-textSecondary mb-1.5 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-semantic-warning shrink-0" />
                  <span>{t('attendance.retentionReview', 'المراجعة والتثبيت')}</span>
                </label>
                <input
                  type="text"
                  list={itemOptions.length > 0 ? datalistId : undefined}
                  value={review}
                  onChange={(e) => handleCurriculumTextChange('retention_assignment', e.target.value)}
                  placeholder={t('attendance.enterReviewAmount', 'أدخل نطاق المراجعة والتثبيت...')}
                  className={UI.input}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-semantic-textSecondary mb-1.5 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-semantic-success shrink-0" />
                <span>{t('attendance.curriculumLesson', 'المنهج المساند والأنشطة')}</span>
              </label>
              <input
                type="text"
                list={itemOptions.length > 0 ? datalistId : undefined}
                value={lessonActivity}
                onChange={(e) => handleCurriculumTextChange('lesson_activity', e.target.value)}
                placeholder={t('attendance.enterLessonActivity', 'أدخل أو اختر تفاصيل الدرس أو النشاط...')}
                className={UI.input}
              />
            </div>
          </div>
        );

      case 'hifz':
      default:
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-semantic-textSecondary mb-1.5 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
                <span>{t('attendance.newMemorization', 'الحفظ الجديد')}</span>
              </label>
              <input
                type="text"
                list={itemOptions.length > 0 ? datalistId : undefined}
                value={memorization}
                onChange={(e) => handleCurriculumTextChange('new_memorization', e.target.value)}
                placeholder={t('attendance.enterMemorizationAmount', 'أدخل أو اختر مقدار الحفظ الجديد...')}
                className={UI.input}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-semantic-textSecondary mb-1.5 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-semantic-warning shrink-0" />
                <span>{t('attendance.retentionReview', 'المراجعة والتثبيت')}</span>
              </label>
              <input
                type="text"
                list={itemOptions.length > 0 ? datalistId : undefined}
                value={review}
                onChange={(e) => handleCurriculumTextChange('retention_assignment', e.target.value)}
                placeholder={t('attendance.enterReviewAmount', 'أدخل نطاق المراجعة والتثبيت...')}
                className={UI.input}
              />
            </div>
          </div>
        );
    }
  };

  const showPerformanceFields = status === 'present' || status === 'late';

  return (
    <div
      className={`p-4 rounded-2xl bg-semantic-surfaceCard border transition-all duration-200 flex flex-col justify-between h-full ${
        status === 'present'
          ? 'border-semantic-successBorder/50'
          : status === 'late'
          ? 'border-semantic-actionPrimary/50'
          : status === 'absent'
          ? 'border-semantic-danger/40'
          : 'border-semantic-warning/40'
      }`}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {renderCurriculumDatalist()}

      <div className="flex flex-col gap-3 border-b border-semantic-borderCard pb-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-semantic-surfaceInput border border-semantic-borderInput flex items-center justify-center text-semantic-textSecondary font-medium overflow-hidden shrink-0">
              {student.avatar_url ? (
                <img src={student.avatar_url} alt={displayName} className="w-full h-full object-cover" />
              ) : (
                <User className="w-5 h-5 text-semantic-textPrimary" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-semantic-textPrimary text-sm sm:text-base truncate">
                {displayName}
              </h3>
              {student.halaqa_name && (
                <p className="text-xs text-semantic-textSecondary truncate">{student.halaqa_name}</p>
              )}
            </div>
          </div>

          {student.phone && (
            <button
              type="button"
              onClick={handleSendMessaging}
              title={t('attendance.shareReport', 'إرسال التقرير')}
              className="px-2.5 py-2 rounded-xl bg-semantic-surfaceInput hover:bg-semantic-successBg text-semantic-textSecondary hover:text-semantic-success border border-semantic-borderInput hover:border-semantic-successBorder transition-all cursor-pointer shrink-0 flex items-center gap-1.5 text-xs font-bold whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{t('attendance.whatsapp', 'واتساب')}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-semantic-surfaceInput p-1.5 rounded-xl border border-semantic-borderInput">
          <button
            type="button"
            onClick={() => handleStatusChange('present')}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              status === 'present'
                ? 'bg-semantic-successBg text-semantic-success border border-semantic-successBorder shadow-sm'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{t('attendance.presentStatus', 'حاضر')}</span>
          </button>

          <button
            type="button"
            onClick={() => handleStatusChange('late')}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              status === 'late'
                ? 'bg-semantic-actionPrimary/15 text-semantic-actionPrimary border border-semantic-actionPrimary/40 shadow-sm'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>{t('attendance.lateStatus', 'متأخر')}</span>
          </button>

          <button
            type="button"
            onClick={() => handleStatusChange('absent')}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              status === 'absent'
                ? 'bg-semantic-dangerBg text-semantic-danger border border-semantic-danger/40 shadow-sm'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <XCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{t('attendance.absentStatus', 'غائب')}</span>
          </button>

          <button
            type="button"
            onClick={() => handleStatusChange('excused')}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              status === 'excused'
                ? 'bg-semantic-warning/15 text-semantic-warning border border-semantic-warning/40 shadow-sm'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>{t('attendance.excusedStatus', 'مستأذن')}</span>
          </button>
        </div>
      </div>

      {showPerformanceFields ? (
        <div className="space-y-3 pt-3">
          {renderTrackFields()}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <div className="flex items-center justify-between sm:justify-start gap-2 shrink-0 bg-semantic-surfaceInput/60 px-3 py-2 rounded-xl border border-semantic-borderInput">
              <span className="text-xs font-semibold text-semantic-textSecondary whitespace-nowrap">
                {t('attendance.dailyRating', 'التقييم')}:
              </span>
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => onChangeField(student.id, 'session_grade', star * 2)}
                    className="p-0.5 focus:outline-none transition-transform active:scale-125 cursor-pointer"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        star <= rating
                          ? 'text-semantic-warning fill-semantic-warning'
                          : 'text-semantic-textMuted'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <input
                type="text"
                value={notes}
                onChange={(e) => onChangeField(student.id, 'notes', e.target.value)}
                placeholder={t('attendance.notesPlaceholder', 'ملاحظات الأداء اليومي...')}
                className={UI.input}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="pt-3">
          <input
            type="text"
            value={notes}
            onChange={(e) => onChangeField(student.id, 'notes', e.target.value)}
            placeholder={
              status === 'absent'
                ? t('attendance.absentReasonPlaceholder', 'أدخل سبب الغياب (اختياري)...')
                : t('attendance.excusedReasonPlaceholder', 'أدخل تفاصيل إذن الاستئذان...')
            }
            className={UI.input}
          />
        </div>
      )}
    </div>
  );
};

export default AttendanceCard;
