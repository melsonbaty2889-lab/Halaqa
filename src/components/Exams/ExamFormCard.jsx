import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Minus, Plus, CheckCircle2, GraduationCap, AlertCircle } from 'lucide-react';
import { Card, Btn, Input, Select } from '@/components/UI';

export default function ExamFormCard({
  feedbackMsg,
  students = [],
  formatStudentName,
  selectedStudent,
  onSelectStudent,
  examScope,
  onChangeExamScope,
  scopeOptions = [],
  selectedCurriculumItemId,
  onChangeCurriculumItemId,
  availableCurriculumItems = [],
  examContent,
  onChangeExamContent,
  fullErrors,
  onChangeFullErrors,
  warnings,
  onChangeWarnings,
  mistakeWeight,
  promptWeight,
  performanceRating,
  onChangePerformanceRating,
  notes,
  onChangeNotes,
  calculatedScore,
  isSubmitting,
  onSubmit
}) {
  const { t } = useTranslation();

  const studentOptions = useMemo(
    () =>
      students.map((std) => ({
        value: String(std.id),
        label: typeof formatStudentName === 'function' ? formatStudentName(std.name) : String(std.name || '')
      })),
    [students, formatStudentName]
  );

  const curriculumItemOptions = useMemo(
    () =>
      availableCurriculumItems.map((item) => ({
        value: String(item.id),
        label: [item.curriculumTitle, item.levelTitle, item.title].filter(Boolean).join(' • ')
      })),
    [availableCurriculumItems]
  );

  return (
    <Card className="p-6">
      <h2 className="text-base font-bold text-semantic-textPrimary mb-5 flex items-center gap-2 m-0">
        <GraduationCap className="text-semantic-actionPrimary w-5 h-5 shrink-0" />
        <span>{t('exams.conductExam', 'رصد اختبار')}</span>
      </h2>

      {feedbackMsg?.text && (
        <div
          role="status"
          className={`p-4 rounded-xl mb-5 text-xs font-bold border flex items-center gap-2 ${
            feedbackMsg.type === 'success'
              ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder'
              : 'bg-semantic-dangerBg text-semantic-danger border-semantic-danger/30'
          }`}
        >
          {feedbackMsg.type === 'error' && <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedbackMsg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-5">
        <Select
          label={t('exams.selectStudent', 'الطالب')}
          value={selectedStudent}
          onChange={(val) => onSelectStudent(val)}
          options={studentOptions}
          placeholder={t('exams.selectStudentPlaceholder', 'اختر الطالب')}
        />

        <Select
          label={t('exams.assessmentScope', 'نوع التقييم')}
          value={examScope}
          onChange={(val) => onChangeExamScope(val)}
          options={scopeOptions}
        />

        <Select
          label={t('exams.curriculumItemLabel', 'عنصر المنهج')}
          value={selectedCurriculumItemId}
          onChange={(val) => onChangeCurriculumItemId(val)}
          options={curriculumItemOptions}
          placeholder={t('exams.curriculumItemPlaceholder', 'بدون ربط مباشر')}
        />
      </div>

      <div className="mb-5">
        <Input
          label={t('exams.examTarget', 'موضوع الاختبار')}
          type="text"
          value={examContent}
          onChange={(e) => onChangeExamContent(e.target.value)}
          placeholder={t('exams.examTargetPlaceholder', 'عنوان الباب أو المادة أو المقطع')}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
        <Card className="p-4 text-center">
          <span className="block text-xs font-bold text-semantic-danger mb-3">
            {t('exams.fullErrors', 'الأخطاء')}
          </span>
          <div className="flex items-center justify-center gap-4">
            <Btn
              variant="secondary"
              size="sm"
              onClick={() => onChangeFullErrors(Math.max(0, fullErrors - 1))}
              aria-label={t('exams.decreaseErrors', 'إنقاص الأخطاء')}
            >
              <Minus className="w-3.5 h-3.5" />
            </Btn>
            <span className="text-xl font-extrabold text-semantic-textPrimary min-w-[24px] font-mono">
              {fullErrors}
            </span>
            <Btn
              variant="danger"
              size="sm"
              onClick={() => onChangeFullErrors(fullErrors + 1)}
              aria-label={t('exams.increaseErrors', 'زيادة الأخطاء')}
            >
              <Plus className="w-3.5 h-3.5" />
            </Btn>
          </div>
          <span className="block text-[10px] text-semantic-textMuted mt-2">
            (-{mistakeWeight} {t('exams.ptsEach', 'لكل خطأ')})
          </span>
        </Card>

        <Card className="p-4 text-center">
          <span className="block text-xs font-bold text-semantic-actionPrimary mb-3">
            {t('exams.warnings', 'التنبيهات')}
          </span>
          <div className="flex items-center justify-center gap-4">
            <Btn
              variant="secondary"
              size="sm"
              onClick={() => onChangeWarnings(Math.max(0, warnings - 1))}
              aria-label={t('exams.decreaseWarnings', 'إنقاص التنبيهات')}
            >
              <Minus className="w-3.5 h-3.5" />
            </Btn>
            <span className="text-xl font-extrabold text-semantic-textPrimary min-w-[24px] font-mono">
              {warnings}
            </span>
            <Btn
              variant="primary"
              size="sm"
              onClick={() => onChangeWarnings(warnings + 1)}
              aria-label={t('exams.increaseWarnings', 'زيادة التنبيهات')}
            >
              <Plus className="w-3.5 h-3.5" />
            </Btn>
          </div>
          <span className="block text-[10px] text-semantic-textMuted mt-2">
            (-{promptWeight} {t('exams.ptsEachWarning', 'لكل تنبيه')})
          </span>
        </Card>
      </div>

      <div className="mb-5">
        <label className="block text-xs font-bold text-semantic-textSecondary mb-3">
          {t('exams.performanceQuality', 'التقدير')}
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { id: 'excellent', label: t('exams.rating.excellent', 'ممتاز') },
            { id: 'good', label: t('exams.rating.good', 'جيد') },
            { id: 'needs_work', label: t('exams.rating.needsWork', 'متابعة') }
          ].map((item) => (
            <Btn
              key={item.id}
              variant={performanceRating === item.id ? 'primary' : 'secondary'}
              onClick={() => onChangePerformanceRating(item.id)}
            >
              {item.label}
            </Btn>
          ))}
        </div>
      </div>

      <div className="mb-5">
        <Input
          as="textarea"
          label={t('exams.notes', 'ملاحظات')}
          value={notes}
          onChange={(e) => onChangeNotes(e.target.value)}
          placeholder={t('exams.notesPlaceholder', 'ملاحظة مختصرة تُلحق بالسجل أو الشهادة')}
          rows={2}
        />
      </div>

      <Card className="p-4 text-center mb-6 border-dashed">
        <span className="text-xs text-semantic-textSecondary font-bold">
          {t('exams.scoreLabel', 'الدرجة النهائية')}
        </span>
        <div
          className={`text-3xl font-extrabold mt-1.5 font-mono ${
            calculatedScore >= 90
              ? 'text-semantic-success'
              : calculatedScore >= 75
                ? 'text-semantic-actionPrimary'
                : 'text-semantic-danger'
          }`}
        >
          {calculatedScore} / 100
        </div>
      </Card>

      <Btn
        variant="primary"
        fullWidth
        onClick={onSubmit}
        loading={isSubmitting}
        disabled={isSubmitting}
        className="p-4 text-sm"
      >
        {!isSubmitting && <CheckCircle2 className="w-5 h-5 shrink-0" />}
        <span>
          {isSubmitting ? t('exams.submitting', 'جاري الحفظ...') : t('exams.submit', 'حفظ النتيجة')}
        </span>
      </Btn>
    </Card>
  );
}
