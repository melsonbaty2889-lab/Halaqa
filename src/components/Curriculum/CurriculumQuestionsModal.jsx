import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Plus,
  Pencil,
  Trash2,
  HelpCircle,
  CheckCircle2,
  X,
  Copy,
} from 'lucide-react';
import { UI } from '@/theme/styles';
import Modal from '@/components/UI/Modal';
import Select from '@/components/UI/Select';
import useCurriculumQuestions from '@/hooks/useCurriculumQuestions';

const createDefaultOptions = () => [
  { id: 'opt_1', label: '' },
  { id: 'opt_2', label: '' },
  { id: 'opt_3', label: '' },
  { id: 'opt_4', label: '' },
];

const EMPTY_QUESTION_FORM = {
  id: null,
  questionType: 'multiple_choice',
  questionText: '',
  options: createDefaultOptions(),
  correctAnswer: '',
  points: 1,
};

const QUESTION_ERROR_FALLBACKS = {
  min_two_options: 'يجب إدخال خيارين على الأقل لسؤال الاختيار من متعدد.',
  correct_answer_required: 'يرجى تحديد الإجابة الصحيحة للسؤال.',
  missing_academy_id: 'تعذر تحديد الأكاديمية المرتبطة بالاختبار.',
};

export default function CurriculumQuestionsModal({
  isOpen,
  onClose,
  item,
  academyId,
  isRtl = true,
  onChanged,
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
    fetchQuestionCorrectAnswer,
    saveQuestion,
    deleteQuestion,
  } = useCurriculumQuestions({
    academyId,
    currentLang,
  });

  const [form, setForm] = useState(EMPTY_QUESTION_FORM);
  const [localQuestions, setLocalQuestions] = useState([]);
  const [statusNotice, setStatusNotice] = useState('');
  const [formWarning, setFormWarning] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [hydratingQuestionId, setHydratingQuestionId] = useState(null);

  useEffect(() => {
    setLocalQuestions(questions);
  }, [questions]);

  useEffect(() => {
    if (isOpen && item?.id) {
      fetchQuestions(item.id);
      setForm({
        ...EMPTY_QUESTION_FORM,
        options: createDefaultOptions(),
      });
      setStatusNotice('');
      setFormWarning('');
      setPendingDeleteId(null);
    }
  }, [isOpen, item?.id, fetchQuestions]);

  const questionTypeOptions = useMemo(
    () => [
      {
        value: 'multiple_choice',
        label: t('curriculum.questions.types.multipleChoice', 'اختيار من متعدد'),
      },
      {
        value: 'true_false',
        label: t('curriculum.questions.types.trueFalse', 'صح أو خطأ'),
      },
    ],
    [t]
  );

  const chooseAnswerOption = useMemo(
    () => ({
      value: '',
      label: t('curriculum.questions.chooseAnswer', 'اختر الإجابة الصحيحة'),
    }),
    [t]
  );

  const trueFalseOptions = useMemo(
    () => [
      chooseAnswerOption,
      { value: 'true', label: t('curriculum.questions.trueLabel', 'صح') },
      { value: 'false', label: t('curriculum.questions.falseLabel', 'خطأ') },
    ],
    [t, chooseAnswerOption]
  );

  const mcCorrectOptions = useMemo(() => {
    const validOpts = (form.options || [])
      .map((opt, idx) => ({
        value: String(opt.id ?? idx + 1),
        label:
          (opt.label || '').trim() ||
          `${t('curriculum.questions.optionLabel', 'خيار')} ${idx + 1}`,
      }))
      .filter((opt) =>
        (form.options || []).some(
          (o, i) => String(o.id ?? i + 1) === opt.value && (o.label || '').trim()
        )
      );
    return [chooseAnswerOption, ...validOpts];
  }, [form.options, t, chooseAnswerOption]);

  if (!isOpen || !item?.id) return null;

  const handleCloseModal = () => {
    if (saving) return;
    setForm({
      ...EMPTY_QUESTION_FORM,
      options: createDefaultOptions(),
    });
    setStatusNotice('');
    setFormWarning('');
    setPendingDeleteId(null);
    onClose?.();
  };

  const handleTypeChange = (nextType) => {
    const resolved = nextType === 'true_false' ? 'true_false' : 'multiple_choice';
    setStatusNotice('');
    setFormWarning('');
    setForm((prev) => ({
      ...prev,
      questionType: resolved,
      correctAnswer: '',
    }));
  };

  const handleOptionLabelChange = (index, value) => {
    setStatusNotice('');
    setForm((prev) => {
      const nextOpts = [...(prev.options || [])];
      const current = nextOpts[index] || { id: `opt_${index + 1}`, label: '' };
      nextOpts[index] = { ...current, label: value };
      const stillValid =
        prev.correctAnswer &&
        nextOpts.some(
          (o) => String(o.id) === String(prev.correctAnswer) && (o.label || '').trim()
        );
      return {
        ...prev,
        options: nextOpts,
        correctAnswer: stillValid ? prev.correctAnswer : '',
      };
    });
  };

  const handleAddOption = () => {
    setStatusNotice('');
    setForm((prev) => {
      const current = prev.options || [];
      if (current.length >= 6) return prev;
      const nextId = `opt_${Date.now()}_${current.length + 1}`;
      return {
        ...prev,
        options: [...current, { id: nextId, label: '' }],
      };
    });
  };

  const handleRemoveOption = (index) => {
    setStatusNotice('');
    setForm((prev) => {
      const current = prev.options || [];
      if (current.length <= 2) return prev;
      const removed = current[index];
      const nextOpts = current.filter((_, idx) => idx !== index);
      const stillValid =
        prev.correctAnswer &&
        removed &&
        String(prev.correctAnswer) !== String(removed.id) &&
        nextOpts.some(
          (o) => String(o.id) === String(prev.correctAnswer) && (o.label || '').trim()
        );
      return {
        ...prev,
        options: nextOpts,
        correctAnswer: stillValid ? prev.correctAnswer : '',
      };
    });
  };

  const hydrateFormFromQuestion = async (q, asDuplicate = false) => {
    if (!q?.id || saving || hydratingQuestionId) return;
    setStatusNotice('');
    setFormWarning('');
    setPendingDeleteId(null);
    setHydratingQuestionId(q.id);

    try {
      const fetched = await fetchQuestionCorrectAnswer(q.id);
      const rawCorrect = fetched.ok ? fetched.answer : '';
      const targetId = asDuplicate ? null : q.id;
      const baseText = q.displayText || '';
      const answerUnavailableMsg = t(
        'curriculum.questions.answerUnavailable',
        'تعذّر قراءة الإجابة الصحيحة لهذا السؤال. اختر الإجابة الصحيحة قبل الحفظ.'
      );

      if (q.question_type === 'true_false') {
        const tfValue = rawCorrect.toLowerCase();
        const normalizedTf = tfValue === 'true' || tfValue === 'false' ? tfValue : '';
        setForm({
          id: targetId,
          questionType: 'true_false',
          questionText: baseText,
          options: createDefaultOptions(),
          correctAnswer: normalizedTf,
          points: q.points || 1,
        });
        if (!normalizedTf) {
          setFormWarning(answerUnavailableMsg);
        }
        return;
      }

      const existingOpts = Array.isArray(q.formattedOptions) ? q.formattedOptions : [];
      const padded = existingOpts.map((o, idx) => ({
        id: asDuplicate ? `opt_${idx + 1}` : String(o.id ?? `opt_${idx + 1}`),
        label: o.label || '',
      }));
      while (padded.length < 2) {
        padded.push({ id: `opt_${padded.length + 1}`, label: '' });
      }

      const matchedIdx = existingOpts.findIndex(
        (o, idx) => String(o.id ?? `opt_${idx + 1}`) === rawCorrect
      );
      const resolvedCorrect = matchedIdx >= 0 ? padded[matchedIdx].id : '';

      setForm({
        id: targetId,
        questionType: 'multiple_choice',
        questionText: baseText,
        options: padded,
        correctAnswer: resolvedCorrect,
        points: q.points || 1,
      });
      if (!resolvedCorrect) {
        setFormWarning(answerUnavailableMsg);
      }
    } finally {
      setHydratingQuestionId(null);
    }
  };

  const handleEditQuestion = (q) => hydrateFormFromQuestion(q, false);

  const handleDuplicateQuestion = (q) => hydrateFormFromQuestion(q, true);

  const handleConfirmDeleteQuestion = async (questionId) => {
    if (!questionId || saving) return;
    setStatusNotice('');
    setFormWarning('');
    setPendingDeleteId(null);
    const prevList = localQuestions;
    setLocalQuestions((curr) => curr.filter((q) => q.id !== questionId));
    if (form.id === questionId) {
      setForm({
        ...EMPTY_QUESTION_FORM,
        options: createDefaultOptions(),
      });
    }

    const ok = await deleteQuestion(questionId, item.id);
    if (!ok) {
      setLocalQuestions(prevList);
      return;
    }
    setStatusNotice(t('common.deleted', 'تم الحذف بنجاح'));
    onChanged?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusNotice('');
    setFormWarning('');
    const isEditing = Boolean(form.id);

    const payloadOptions =
      form.questionType === 'true_false'
        ? [
            { id: 'true', label: t('curriculum.questions.trueLabel', 'صح') },
            { id: 'false', label: t('curriculum.questions.falseLabel', 'خطأ') },
          ]
        : (form.options || []).filter((o) => (o.label || '').trim());

    const ok = await saveQuestion({
      id: form.id,
      curriculumItemId: item.id,
      questionType: form.questionType,
      questionText: form.questionText,
      options: payloadOptions,
      correctAnswer: form.correctAnswer,
      points: form.points,
    });

    if (ok) {
      setForm({
        ...EMPTY_QUESTION_FORM,
        options: createDefaultOptions(),
      });
      setStatusNotice(
        isEditing
          ? t('common.updated', 'تم التحديث بنجاح')
          : t('common.saved', 'تم الحفظ بنجاح')
      );
      onChanged?.();
    }
  };

  const formatErrorMessage = (errKey) => {
    const normalizedKey = typeof errKey === 'string' ? errKey : '';
    const fallback =
      QUESTION_ERROR_FALLBACKS[normalizedKey] ||
      'تعذر إتمام العملية، يرجى مراجعة البيانات والمحاولة مرة أخرى.';
    return t(`curriculum.questions.errors.${normalizedKey || 'generic'}`, fallback);
  };

  return (
    <Modal
      open={Boolean(isOpen)}
      onClose={handleCloseModal}
      title={`${t('curriculum.questions.manageTitle', 'إدارة أسئلة العنصر')}: ${
        item.displayTitle || ''
      }`}
      style={{ maxWidth: 680 }}
    >
      <div className="space-y-4" dir={dir}>
        <form
          onSubmit={handleSubmit}
          className="p-3.5 rounded-xl bg-semantic-surfaceInput border border-semantic-borderInput space-y-3"
        >
          <div>
            <label className="block text-xs font-semibold text-semantic-textSecondary mb-1">
              {t('curriculum.questions.textLabel', 'نص السؤال')}
            </label>
            <input
              type="text"
              value={form.questionText}
              onChange={(e) => {
                setStatusNotice('');
                setForm((prev) => ({ ...prev, questionText: e.target.value }));
              }}
              className={UI.input}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label={t('curriculum.questions.typeLabel', 'نوع السؤال')}
              value={form.questionType}
              onChange={handleTypeChange}
              options={questionTypeOptions}
              searchable={false}
              disabled={saving}
              dir={dir}
              t={t}
            />

            <div className="space-y-1">
              {formWarning && (
                <p className="text-xs font-semibold text-semantic-danger m-0">
                  {formWarning}
                </p>
              )}
              {form.questionType === 'true_false' ? (
                <Select
                  label={t('curriculum.questions.correctAnswerLabel', 'الإجابة الصحيحة')}
                  value={form.correctAnswer}
                  onChange={(val) => {
                    setStatusNotice('');
                    setFormWarning('');
                    setForm((prev) => ({ ...prev, correctAnswer: val || '' }));
                  }}
                  options={trueFalseOptions}
                  searchable={false}
                  disabled={saving}
                  dir={dir}
                  t={t}
                />
              ) : (
                <Select
                  label={t('curriculum.questions.correctAnswerLabel', 'الإجابة الصحيحة')}
                  value={form.correctAnswer}
                  onChange={(val) => {
                    setStatusNotice('');
                    setFormWarning('');
                    setForm((prev) => ({
                      ...prev,
                      correctAnswer: String(val || ''),
                    }));
                  }}
                  options={mcCorrectOptions}
                  searchable={false}
                  disabled={saving || mcCorrectOptions.length <= 1}
                  dir={dir}
                  t={t}
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-semantic-textSecondary mb-1">
                {t('curriculum.questions.pointsLabel', 'الدرجة')}
              </label>
              <input
                type="number"
                min={1}
                value={form.points}
                onChange={(e) => {
                  setStatusNotice('');
                  setForm((prev) => ({ ...prev, points: e.target.value }));
                }}
                className={UI.input}
                required
              />
            </div>
          </div>

          {form.questionType === 'multiple_choice' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-semantic-textSecondary">
                  {t('curriculum.questions.optionsLabel', 'الخيارات')}
                </span>
                <button
                  type="button"
                  onClick={handleAddOption}
                  disabled={saving || (form.options || []).length >= 6}
                  className={`${UI.btnSecondary} w-auto px-2.5 py-1 text-xs inline-flex items-center gap-1`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('curriculum.questions.addOption', 'إضافة خيار')}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(form.options || []).map((opt, idx) => {
                  const canRemove = (form.options || []).length > 2;
                  return (
                    <div key={opt.id || idx} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={opt.label}
                        onChange={(e) => handleOptionLabelChange(idx, e.target.value)}
                        placeholder={`${t('curriculum.questions.optionLabel', 'خيار')} ${
                          idx + 1
                        }`}
                        className={UI.input}
                      />
                      {canRemove && (
                        <button
                          type="button"
                          onClick={() => handleRemoveOption(idx)}
                          disabled={saving}
                          className={`${UI.btnSecondary} w-auto p-2 text-xs text-semantic-danger shrink-0`}
                          aria-label={t('common.delete', 'حذف')}
                          title={t('common.delete', 'حذف')}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {error && (
            <p className="text-xs font-semibold text-semantic-danger m-0">
              {formatErrorMessage(error)}
            </p>
          )}

          {statusNotice && !error && (
            <p className="text-xs font-semibold text-semantic-success m-0">
              {statusNotice}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            {form.id && (
              <button
                type="button"
                onClick={() => {
                  setStatusNotice('');
                  setFormWarning('');
                  setForm({
                    ...EMPTY_QUESTION_FORM,
                    options: createDefaultOptions(),
                  });
                }}
                disabled={saving}
                className={`${UI.btnSecondary} w-auto px-3 py-1.5 text-xs`}
              >
                {t('common.cancel', 'إلغاء')}
              </button>
            )}
            <button
              type="submit"
              disabled={saving || Boolean(hydratingQuestionId)}
              className={`${UI.btnPrimary} w-auto px-4 py-1.5 text-xs inline-flex items-center gap-1.5`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {saving
                  ? t('common.saving', 'جاري الحفظ...')
                  : form.id
                  ? t('common.update', 'تحديث')
                  : t('curriculum.questions.addQuestion', 'إضافة سؤال')}
              </span>
            </button>
          </div>
        </form>

        <div className="space-y-2 max-h-64 overflow-y-auto">
          {loading ? (
            <p className="text-xs text-semantic-textSecondary text-center py-4 m-0">
              {t('common.loading', 'جاري التحميل...')}
            </p>
          ) : localQuestions.length === 0 ? (
            <p className="text-xs text-semantic-textMuted text-center py-4 m-0">
              {t('curriculum.questions.empty', 'لا توجد أسئلة مضافة لهذا العنصر بعد.')}
            </p>
          ) : (
            localQuestions.map((q, idx) => {
              const isConfirmingDelete = pendingDeleteId === q.id;
              const isBusyRow = saving || hydratingQuestionId === q.id;

              return (
                <div
                  key={q.id}
                  className="p-3 rounded-xl bg-semantic-surfaceCard border border-semantic-borderCard flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <HelpCircle className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-semantic-textPrimary truncate m-0">
                        {idx + 1}. {q.displayText}
                      </p>
                      <span className="text-[11px] text-semantic-textSecondary">
                        {q.question_type === 'true_false'
                          ? t('curriculum.questions.types.trueFalse', 'صح أو خطأ')
                          : t('curriculum.questions.types.multipleChoice', 'اختيار من متعدد')}{' '}
                        • {q.points} {t('curriculum.questions.pts', 'درجة')}
                      </span>
                    </div>
                  </div>

                  {isConfirmingDelete ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] font-semibold text-semantic-danger">
                        {t('curriculum.questions.confirmDelete', 'تأكيد حذف السؤال؟')}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleConfirmDeleteQuestion(q.id)}
                        disabled={saving}
                        className={`${UI.btnPrimary} w-auto px-2.5 py-1 text-xs`}
                      >
                        {t('common.confirm', 'تأكيد')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteId(null)}
                        disabled={saving}
                        className={`${UI.btnSecondary} w-auto px-2.5 py-1 text-xs`}
                      >
                        {t('common.cancel', 'إلغاء')}
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDuplicateQuestion(q)}
                        disabled={isBusyRow}
                        className={`${UI.btnSecondary} w-auto p-1.5 text-xs`}
                        title={t('curriculum.questions.duplicate', 'تكرار السؤال')}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditQuestion(q)}
                        disabled={isBusyRow}
                        className={`${UI.btnSecondary} w-auto p-1.5 text-xs`}
                        title={t('common.edit', 'تعديل')}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteId(q.id)}
                        disabled={isBusyRow}
                        className={`${UI.btnSecondary} w-auto p-1.5 text-xs text-semantic-danger`}
                        title={t('common.delete', 'حذف')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </Modal>
  );
}
