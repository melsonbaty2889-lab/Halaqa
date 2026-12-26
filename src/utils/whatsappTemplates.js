/**
 * قوالب رسائل نصية محايدة متعددة الأنظمة واللغات
 * تعتمد على دالة الترجمة t() وتفصل البيانات عن الصياغة.
 */

const DEFAULT_TRANSLATOR = (_key, fallback, params) => {
  const text = typeof fallback === 'string' ? fallback : '';
  if (!params || typeof params !== 'object') return text;
  return text.replace(/\{\{(\w+)\}\}/g, (_match, key) =>
    Object.prototype.hasOwnProperty.call(params, key) ? String(params[key] ?? '') : ''
  );
};

const resolveTranslator = (t) => (typeof t === 'function' ? t : DEFAULT_TRANSLATOR);

/**
 * استخراج قيمة نصية من نص عادي أو كائن لغات (jsonb) دون تفضيل لغة ثابتة
 */
export const resolveLocalizedText = (value, locale, fallback = '') => {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string' || typeof value === 'number') return String(value);

  if (typeof value === 'object') {
    if (locale && typeof value[locale] === 'string' && value[locale].trim()) {
      return value[locale].trim();
    }

    if (locale) {
      const baseLocale = String(locale).split(/[-_]/)[0].toLowerCase();
      const matchedKey = Object.keys(value).find(
        (key) => key.split(/[-_]/)[0].toLowerCase() === baseLocale && typeof value[key] === 'string' && value[key].trim()
      );
      if (matchedKey) return value[matchedKey].trim();
    }

    const firstEntry = Object.values(value).find(
      (entry) => typeof entry === 'string' && entry.trim()
    );
    if (firstEntry) return firstEntry.trim();
  }

  return fallback;
};

const formatFieldLine = (label, value, useMarkers = false) => {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const prefix = useMarkers ? '- ' : '';
  return `${prefix}${label}: ${value}`;
};

const buildGradeSummary = (record, tr) => {
  if (record.gradeLabel && String(record.gradeLabel).trim()) {
    return String(record.gradeLabel).trim();
  }

  const rawGrade = record.grade ?? record.session_grade;
  if (rawGrade === null || rawGrade === undefined || rawGrade === '') return null;

  const numericGrade = Number(rawGrade);
  const maxGrade = Number(record.maxGrade ?? record.max_grade);

  if (Number.isFinite(numericGrade) && Number.isFinite(maxGrade) && maxGrade > 0) {
    return tr('templates.gradeWithScale', '{{grade}} / {{max}}', {
      grade: numericGrade,
      max: maxGrade,
    });
  }

  return String(rawGrade);
};

/**
 * قالب تقرير متابعة / حضور عام يناسب مختلف الأنظمة والمناهج
 */
export const getAttendanceReportTemplate = (
  participant,
  record = {},
  dateLabel = '',
  options = {}
) => {
  const {
    t,
    locale,
    includeMarkers = false,
    customFields = [],
  } = options;

  const tr = resolveTranslator(t);
  const nameSource = participant?.name ?? participant?.full_name ?? participant?.title ?? '';
  const participantName = resolveLocalizedText(
    nameSource,
    locale,
    tr('templates.defaults.participant', 'المستفيد')
  );

  const statusValue = resolveLocalizedText(
    record.statusLabel ?? record.status,
    locale,
    tr('templates.defaults.statusUnspecified', 'غير محدد')
  );

  const lines = [
    tr('templates.report.header', 'إشعار متابعة'),
    formatFieldLine(tr('templates.fields.participant', 'الاسم'), participantName, includeMarkers),
    formatFieldLine(tr('templates.fields.date', 'التاريخ'), dateLabel, includeMarkers),
    formatFieldLine(
      tr('templates.fields.institution', 'الجهة'),
      resolveLocalizedText(record.institutionName ?? record.academy_name, locale, ''),
      includeMarkers
    ),
    formatFieldLine(
      tr('templates.fields.group', 'المجموعة'),
      resolveLocalizedText(record.groupName ?? record.halaqa_name, locale, ''),
      includeMarkers
    ),
    formatFieldLine(
      tr('templates.fields.program', 'البرنامج'),
      resolveLocalizedText(record.programName ?? record.curriculum_title, locale, ''),
      includeMarkers
    ),
    formatFieldLine(tr('templates.fields.status', 'الحالة'), statusValue, includeMarkers),
    formatFieldLine(
      tr('templates.fields.primaryTopic', 'المحور الأساسي'),
      resolveLocalizedText(record.primaryTopic ?? record.new_memorization, locale, ''),
      includeMarkers
    ),
    formatFieldLine(
      tr('templates.fields.reviewTopic', 'المراجعة'),
      resolveLocalizedText(record.reviewTopic ?? record.retention_assignment, locale, ''),
      includeMarkers
    ),
    formatFieldLine(
      tr('templates.fields.evaluation', 'التقييم'),
      buildGradeSummary(record, tr),
      includeMarkers
    ),
  ].filter(Boolean);

  if (Array.isArray(customFields)) {
    for (const field of customFields) {
      if (!field || !field.label) continue;
      const line = formatFieldLine(
        resolveLocalizedText(field.label, locale, String(field.label)),
        resolveLocalizedText(field.value, locale, ''),
        includeMarkers
      );
      if (line) lines.push(line);
    }
  }

  const notesText = resolveLocalizedText(record.notes, locale, '');
  if (notesText) {
    lines.push(formatFieldLine(tr('templates.fields.notes', 'ملاحظات'), notesText, includeMarkers));
  }

  const footerText = tr('templates.report.footer', '');
  if (footerText) {
    lines.push('', footerText);
  }

  return lines.join('\n');
};

/**
 * قالب تذكير مالي / اشتراك محايد العملة والنظام
 */
export const getSubscriptionReminderTemplate = (
  participant,
  amount,
  dueDateOrPeriod = '',
  options = {}
) => {
  const { t, locale, currency = '', includeMarkers = false } = options;
  const tr = resolveTranslator(t);

  const participantName = resolveLocalizedText(
    participant?.name ?? participant?.full_name ?? '',
    locale,
    tr('templates.defaults.participant', 'المستفيد')
  );

  const amountText =
    amount !== null && amount !== undefined && String(amount).trim() !== ''
      ? [String(amount).trim(), currency].filter(Boolean).join(' ')
      : '';

  const lines = [
    tr('templates.billing.header', 'تذكير بالالتزامات المالية'),
    formatFieldLine(tr('templates.fields.participant', 'الاسم'), participantName, includeMarkers),
    formatFieldLine(tr('templates.fields.amount', 'القيمة'), amountText, includeMarkers),
    formatFieldLine(tr('templates.fields.period', 'الفترة / الاستحقاق'), dueDateOrPeriod, includeMarkers),
  ].filter(Boolean);

  const footerText = tr('templates.billing.footer', '');
  if (footerText) {
    lines.push('', footerText);
  }

  return lines.join('\n');
};

/**
 * قالب إشعار إنجاز / اعتماد محايد
 */
export const getAchievementTemplate = (
  participant,
  milestoneTitle,
  options = {}
) => {
  const { t, locale, includeMarkers = false } = options;
  const tr = resolveTranslator(t);

  const participantName = resolveLocalizedText(
    participant?.name ?? participant?.full_name ?? '',
    locale,
    tr('templates.defaults.participant', 'المستفيد')
  );

  const titleText = resolveLocalizedText(milestoneTitle, locale, '');

  const lines = [
    tr('templates.milestone.header', 'إشعار إنجاز'),
    formatFieldLine(tr('templates.fields.participant', 'الاسم'), participantName, includeMarkers),
    formatFieldLine(tr('templates.fields.milestone', 'البند المنجز'), titleText, includeMarkers),
  ].filter(Boolean);

  const footerText = tr('templates.milestone.footer', '');
  if (footerText) {
    lines.push('', footerText);
  }

  return lines.join('\n');
};
