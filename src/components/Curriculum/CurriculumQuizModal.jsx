import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, XCircle, RotateCcw, Award, AlertCircle } from 'lucide-react';
import { UI } from '@/theme/styles';
import Modal from '@/components/UI/Modal';
import useCurriculumQuestions from '@/hooks/useCurriculumQuestions';

export default function CurriculumQuizModal({
  isOpen,
  onClose,
  item,
  passingScore = 70,
  studentId,
  academyId,
  isRtl = true,
  onCompleted,
}) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const dir = isRtl ? 'rtl' : 'ltr';

  const {
    questions,
    loading,
    saving,
    error,
    fetchQuestions,
    submitStudentAnswers,
  } = useCurriculumQuestions({
    academyId,
    currentLang,
  });

  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [localError, setLocalError] = useState('');
  const scrollContainerRef = useRef(null);

  useEffect(() => {
    if (isOpen && item?.id) {
      fetchQuestions(item.id);
      setAnswers({});
      setResult(null);
      setLocalError('');
    }
  }, [isOpen, item?.id, fetchQuestions]);

  useEffect(() => {
    if (result && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [result]);

  const detailsByQuestionId = useMemo(() => {
    const map = {};
    (result?.details || []).forEach((d) => {
      map[d.question_id] = d;
    });
    return map;
  }, [result]);

  if (!isOpen || !item?.id) return null;

  const handleSelectOption = (questionId, optionId) => {
    if (result || saving) return;
    setLocalError('');
    setAnswers((prev) => ({
      ...prev,
      [questionId]: String(optionId),
    }));
  };

  const handleRetry = () => {
    setAnswers({});
    setResult(null);
    setLocalError('');
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    if (!studentId) {
      setLocalError(
        t(
          'curriculum.quiz.missingStudent',
          'يلزم تسجيل الدخول بحساب طالب مرتبط بالأكاديمية لحفظ نتيجة الاختبار.'
        )
      );
      return;
    }

    setLocalError('');
    const submission = await submitStudentAnswers({
      studentId,
      curriculumItemId: item.id,
      answersByQuestionId: answers,
      passingScore,
      targetAcademyId: academyId,
    });

    if (submission?.success) {
      setResult(submission);
      onCompleted?.(submission);
    } else if (!error) {
      setLocalError(
        t(
          'curriculum.quiz.submitFailed',
          'تعذر حفظ الإجابات حالياً، يرجى المحاولة مرة أخرى.'
        )
      );
    }
  };

  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length;
  const completionPercent =
    questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;
  const rawErrorText =
    typeof localError === 'string'
      ? localError
      : typeof error === 'string'
      ? error
      : error?.message || '';
  const visibleError = rawErrorText
    ? t(`curriculum.questions.errors.${rawErrorText}`, rawErrorText)
    : '';

  return (
    <Modal
      open={Boolean(isOpen)}
      onClose={() => !saving && onClose?.()}
      title={`${t('curriculum.quiz.title', 'اختبار وأسئلة العنصر')}: ${
        item.displayTitle || ''
      }`}
      style={{ maxWidth: 680 }}
    >
      <div
        ref={scrollContainerRef}
        className="space-y-4 max-h-[75vh] overflow-y-auto pe-1"
        dir={dir}
      >
        {result && (
          <div className="p-4 rounded-xl bg-semantic-surfaceInput border border-semantic-borderCard space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-semantic-actionPrimary shrink-0" />
                <span className="text-sm font-bold text-semantic-textPrimary">
                  {result.passed
                    ? t('curriculum.quiz.passed', 'تم الاجتياز بنجاح')
                    : t('curriculum.quiz.notPassed', 'لم تبلغ درجة النجاح بعد')}
                </span>
              </div>
              <span className="text-base font-extrabold font-mono text-semantic-actionPrimary">
                {result.scorePercent}%
              </span>
            </div>
            <p className="text-xs text-semantic-textSecondary m-0">
              {t('curriculum.quiz.correctSummary', 'الإجابات الصحيحة')}:{' '}
              <strong className="text-semantic-textPrimary">
                {result.correctCount} / {result.totalQuestions}
              </strong>{' '}
              • {t('curriculum.levels.passingScoreLabel', 'درجة النجاح')}:{' '}
              {result.passingScore ?? passingScore}%
            </p>
          </div>
        )}

        {!loading && questions.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-end text-xs">
              <span className="font-mono font-bold text-semantic-actionPrimary">
                {completionPercent}%
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-semantic-surfaceInput overflow-hidden">
              <div
                className="h-full bg-semantic-actionPrimary transition-all duration-300"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>
        )}

        {loading ? (
          <p className="text-xs text-semantic-textSecondary text-center py-6 m-0">
            {t('common.loading', 'جاري التحميل...')}
          </p>
        ) : questions.length === 0 ? (
          <p className="text-xs text-semantic-textMuted text-center py-6 m-0">
            {t('curriculum.questions.empty', 'لا توجد أسئلة مضافة لهذا العنصر بعد.')}
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-3">
              {questions.map((q, qIdx) => {
                const selectedVal = String(answers[q.id] ?? '');
                const qDetail = detailsByQuestionId[q.id];
                const optionsList =
                  q.question_type === 'true_false'
                    ? [
                        { id: 'true', label: t('curriculum.questions.trueLabel', 'صح') },
                        { id: 'false', label: t('curriculum.questions.falseLabel', 'خطأ') },
                      ]
                    : q.formattedOptions || [];

                return (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-xl bg-semantic-surfaceInput border border-semantic-borderInput space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs sm:text-sm font-bold text-semantic-textPrimary m-0">
                        {qIdx + 1}. {q.displayText}
                      </p>
                      <span className="text-[11px] font-semibold text-semantic-textSecondary shrink-0">
                        {q.points} {t('curriculum.questions.pts', 'درجة')}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {optionsList.map((opt) => {
                        const optId = String(opt.id);
                        const isSelected = selectedVal === optId;
                        const isCorrectSelected =
                          Boolean(result) && isSelected && Boolean(qDetail?.is_correct);
                        const isWrongSelected =
                          Boolean(result) && isSelected && !qDetail?.is_correct;

                        let stateClasses =
                          'bg-semantic-surfaceCard border-semantic-borderCard text-semantic-textSecondary hover:border-semantic-borderHover';
                        if (isCorrectSelected) {
                          stateClasses =
                            'bg-semantic-successBg border-semantic-successBorder text-semantic-success font-bold';
                        } else if (isWrongSelected) {
                          stateClasses =
                            'bg-semantic-dangerBg border-semantic-danger text-semantic-danger font-bold';
                        } else if (isSelected) {
                          stateClasses =
                            'bg-semantic-actionPrimary/10 border-semantic-actionPrimary text-semantic-textPrimary font-bold';
                        }

                        return (
                          <button
                            key={optId}
                            type="button"
                            onClick={() => handleSelectOption(q.id, optId)}
                            disabled={Boolean(result) || saving}
                            className={`p-2.5 rounded-xl border text-xs text-start flex items-center justify-between gap-2 transition-all cursor-pointer disabled:cursor-default ${stateClasses}`}
                          >
                            <span className="truncate">{opt.label}</span>
                            {isCorrectSelected && (
                              <CheckCircle2 className="w-4 h-4 text-semantic-success shrink-0" />
                            )}
                            {isWrongSelected && (
                              <XCircle className="w-4 h-4 text-semantic-danger shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {visibleError && (
              <div className="p-2.5 rounded-xl bg-semantic-dangerBg border border-semantic-danger/30 text-xs font-semibold text-semantic-danger flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{visibleError}</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-semantic-borderCard">
              <span className="text-xs text-semantic-textSecondary">
                {t('curriculum.quiz.answeredCount', 'المجاب عنها')}: {answeredCount} /{' '}
                {questions.length}
              </span>

              <div className="flex items-center gap-2">
                {result ? (
                  <>
                    <button
                      type="button"
                      onClick={handleRetry}
                      className={`${UI.btnSecondary} w-auto px-3.5 py-2 text-xs inline-flex items-center gap-1.5`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t('curriculum.quiz.retry', 'إعادة المحاولة')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className={`${UI.btnPrimary} w-auto px-4 py-2 text-xs`}
                    >
                      {t('common.close', 'إغلاق')}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={onClose}
                      disabled={saving}
                      className={`${UI.btnSecondary} w-auto px-4 py-2 text-xs`}
                    >
                      {t('common.cancel', 'إلغاء')}
                    </button>
                    <button
                      type="submit"
                      disabled={saving || answeredCount === 0}
                      className={`${UI.btnPrimary} w-auto px-5 py-2 text-xs`}
                    >
                      {saving
                        ? t('common.saving', 'جاري الحفظ...')
                        : t('curriculum.quiz.submit', 'تسليم الإجابات')}
                    </button>
                  </>
                )}
              </div>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
