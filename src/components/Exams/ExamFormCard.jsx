import React from 'react';
import { Minus, Plus, CheckCircle2, GraduationCap, AlertCircle } from 'lucide-react';
import { UI } from '@/theme/styles';

export default function ExamFormCard({
  tx,
  feedbackMsg,
  students,
  formatStudentName,
  selectedStudent,
  onSelectStudent,
  examScope,
  onChangeExamScope,
  scopeOptions,
  selectedCurriculumItemId,
  onChangeCurriculumItemId,
  availableCurriculumItems,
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
  return (
    <div className={`${UI.card} p-6`}>
      <h2 className="text-base font-bold text-semantic-textPrimary mb-5 flex items-center gap-2 m-0">
        <GraduationCap className="text-semantic-actionPrimary w-5 h-5 shrink-0" />
        <span>{tx('exams.conductExam', 'رصد اختبار وتقييم')}</span>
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
        <div>
          <label className="block text-xs font-bold text-semantic-textSecondary mb-2">
            {tx('exams.selectStudent', 'المتعلم')}
          </label>
          <select
            value={selectedStudent}
            onChange={(e) => onSelectStudent(e.target.value)}
            className={UI.input}
          >
            <option value="">{tx('exams.selectStudentPlaceholder', 'اختر المتعلم')}</option>
            {students.map((std) => (
              <option key={std.id} value={std.id}>
                {formatStudentName(std.name)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-semantic-textSecondary mb-2">
            {tx('exams.assessmentScope', 'نطاق التقييم')}
          </label>
          <select
            value={examScope}
            onChange={(e) => onChangeExamScope(e.target.value)}
            className={UI.input}
          >
            {scopeOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-semantic-textSecondary mb-2">
            {tx('exams.curriculumItemLabel', 'عنصر المنهج')}
          </label>
          <select
            value={selectedCurriculumItemId}
            onChange={(e) => onChangeCurriculumItemId(e.target.value)}
            className={UI.input}
          >
            <option value="">{tx('exams.curriculumItemPlaceholder', 'بدون ربط مباشر')}</option>
            {availableCurriculumItems.map((item) => (
              <option key={item.id} value={item.id}>
                {[item.curriculumTitle, item.levelTitle, item.title].filter(Boolean).join(' • ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mb-5">
        <label className="block text-xs font-bold text-semantic-textSecondary mb-2">
          {tx('exams.examTarget', 'موضوع الاختبار')}
        </label>
        <input
          type="text"
          value={examContent}
          onChange={(e) => onChangeExamContent(e.target.value)}
          placeholder={tx('exams.examTargetPlaceholder', 'عنوان الباب أو المادة أو المقطع')}
          className={UI.input}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
        <div className="p-4 rounded-xl border border-semantic-danger/20 bg-semantic-surfaceInput text-center">
          <span className="block text-xs font-bold text-semantic-danger mb-3">
            {tx('exams.fullErrors', 'الأخطاء الرئيسية')}
          </span>
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onChangeFullErrors(Math.max(0, fullErrors - 1))}
              aria-label={tx('exams.decreaseErrors', 'إنقاص الأخطاء')}
              className="w-9 h-9 rounded-full bg-semantic-surfaceSecondary hover:bg-semantic-surfaceCard border border-semantic-borderCard text-semantic-textPrimary flex items-center justify-center transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-xl font-extrabold text-semantic-textPrimary min-w-[24px] font-mono">
              {fullErrors}
            </span>
            <button
              type="button"
              onClick={() => onChangeFullErrors(fullErrors + 1)}
              aria-label={tx('exams.increaseErrors', 'زيادة الأخطاء')}
              className="w-9 h-9 rounded-full bg-semantic-danger text-semantic-textPrimary flex items-center justify-center transition-opacity hover:opacity-90 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <span className="block text-[10px] text-semantic-textMuted mt-2">
            (-{mistakeWeight} {tx('exams.ptsEach', 'لكل خطأ')})
          </span>
        </div>

        <div className="p-4 rounded-xl border border-semantic-actionPrimary/25 bg-semantic-surfaceInput text-center">
          <span className="block text-xs font-bold text-semantic-actionPrimary mb-3">
            {tx('exams.warnings', 'التنبيهات والاستدعاءات')}
          </span>
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onChangeWarnings(Math.max(0, warnings - 1))}
              aria-label={tx('exams.decreaseWarnings', 'إنقاص التنبيهات')}
              className="w-9 h-9 rounded-full bg-semantic-surfaceSecondary hover:bg-semantic-surfaceCard border border-semantic-borderCard text-semantic-textPrimary flex items-center justify-center transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-xl font-extrabold text-semantic-textPrimary min-w-[24px] font-mono">
              {warnings}
            </span>
            <button
              type="button"
              onClick={() => onChangeWarnings(warnings + 1)}
              aria-label={tx('exams.increaseWarnings', 'زيادة التنبيهات')}
              className={`${UI.btnPrimary} w-9 h-9 p-0 rounded-full flex items-center justify-center`}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <span className="block text-[10px] text-semantic-textMuted mt-2">
            (-{promptWeight} {tx('exams.ptsEachWarning', 'لكل تنبيه')})
          </span>
        </div>
      </div>

      <div className="mb-5">
        <label className="block text-xs font-bold text-semantic-textSecondary mb-3">
          {tx('exams.performanceQuality', 'مستوى الأداء والضبط')}
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { id: 'excellent', label: tx('exams.rating.excellent', 'ممتاز') },
            { id: 'good', label: tx('exams.rating.good', 'جيد') },
            { id: 'needs_work', label: tx('exams.rating.needsWork', 'يحتاج متابعة') }
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangePerformanceRating(item.id)}
              className={`p-3 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                performanceRating === item.id
                  ? `${UI.btnPrimary} border-semantic-actionPrimary`
                  : 'bg-semantic-surfaceInput text-semantic-textSecondary border-semantic-borderInput hover:border-semantic-borderHover'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-5">
        <label className="block text-xs font-bold text-semantic-textSecondary mb-2">
          {tx('exams.notes', 'ملحوظة أو توصية للجنة')}
        </label>
        <textarea
          value={notes}
          onChange={(e) => onChangeNotes(e.target.value)}
          placeholder={tx('exams.notesPlaceholder', 'إفادة موجزة تُلحق بالسجل أو الشهادة')}
          rows={2}
          className={`${UI.input} resize-none`}
        />
      </div>

      <div
        className={`p-4 rounded-xl text-center mb-6 border border-dashed ${
          calculatedScore >= 90
            ? 'border-semantic-successBorder bg-semantic-successBg'
            : calculatedScore >= 75
            ? 'border-semantic-actionPrimary/40 bg-semantic-surfaceInput'
            : 'border-semantic-danger/30 bg-semantic-dangerBg'
        }`}
      >
        <span className="text-xs text-semantic-textSecondary font-bold">
          {tx('exams.scoreLabel', 'الدرجة النهائية')}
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
      </div>

      <button
        type="button"
        onClick={onSubmit}
        disabled={isSubmitting}
        className={`${UI.btnPrimary} w-full p-4 text-sm flex items-center justify-center gap-2`}
      >
        <CheckCircle2 className="w-5 h-5 shrink-0" />
        <span>
          {isSubmitting ? tx('exams.submitting', 'جاري الحفظ...') : tx('exams.submit', 'اعتماد النتيجة')}
        </span>
      </button>
    </div>
  );
}
