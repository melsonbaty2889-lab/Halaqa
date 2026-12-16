import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Pencil, Trash2, HelpCircle, CheckCircle2 } from 'lucide-react';
import { UI } from '@/theme/styles';
import Modal from '@/components/UI/Modal';
import Select from '@/components/UI/Select';
import useCurriculumQuestions from '@/hooks/useCurriculumQuestions';

const EMPTY_QUESTION_FORM = {
  id: null,
  questionType: 'multiple_choice',
  questionText: '',
  options: [
    { id: '1', label: '' },
    { id: '2', label: '' },
    { id: '3', label: '' },
    { id: '4', label: '' },
  ],
  correctAnswer: '1',
  points: 1,
};

export default function CurriculumQuestionsModal({
  isOpen,
  onClose,
  item,
  academyId,
  isRtl = true,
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
    saveQuestion,
    deleteQuestion,
  } = useCurriculumQuestions({
    academyId,
    currentLang,
  });

  const [form, setForm] = useState(EMPTY_QUESTION_FORM);

  useEffect(() => {
    if (isOpen && item?.id) {
      fetchQuestions(item.id);
      setForm(EMPTY_QUESTION_FORM);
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

  const trueFalseOptions = useMemo(
    () => [
      { value: 'true', label: t('curriculum.questions.trueLabel', 'صح') },
      { value: 'false', label: t('curriculum.questions.falseLabel', 'خطأ') },
    ],
    [t]
  );

  const mcCorrectOptions = useMemo(
    () =>
      (form.options || [])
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
        ),
    [form.options, t]
  );

  if (!isOpen || !item?.id) return null;

  const handleTypeChange = (nextType) => {
    const resolved = nextType === 'true_false' ? 'true_false' : 'multiple_choice';
    setForm((prev) => ({
      ...prev,
      questionType: resolved,
      correctAnswer: resolved === 'true_false' ? 'true' : prev.options?.[0]?.id || '1',
    }));
  };

  const handleOptionLabelChange = (index, value) => {
    setForm((prev) => {
      const nextOpts = [...(prev.options || [])];
      const current = nextOpts[index] || { id: String(index + 1), label: '' };
      nextOpts[index] = { ...current, label: value };
      const firstValid = nextOpts.find((o) => (o.label || '').trim());
      const stillValid = nextOpts.some(
        (o) => String(o.id) === String(prev.correctAnswer) && (o.label || '').trim()
      );
      return {
        ...prev,
        options: nextOpts,
        correctAnswer: stillValid
          ? prev.correctAnswer
          : String(firstValid?.id || '1'),
      };
    });
  };

  const handleAddOption = () => {
    setForm((prev) => {
      const current = prev.options || [];
      if (current.length >= 6) return prev;
      const nextId = String(Date.now());
      return {
        ...prev,
        options: [...current, { id: nextId, label: '' }],
      };
    });
  };

  const handleEditQuestion = (q) => {
    if (q.question_type === 'true_false') {
      setForm({
        id: q.id,
        questionType: 'true_false',
        questionText: q.displayText || '',
        options: EMPTY_QUESTION_FORM.options,
        correctAnswer: String(q.correct_answer || 'true'),
        points: q.points || 1,
      });
      return;
    }

    const existingOpts = Array.isArray(q.formattedOptions) ? q.formattedOptions : [];
    const padded = [
      ...existingOpts.map((o, idx) => ({
        id: String(o.id ?? idx + 1),
        label: o.label || '',
      })),
    ];
    while (padded.length < 2) {
      padded.push({ id: String(padded.length + 1), label: '' });
    }

    setForm({
      id: q.id,
      questionType: 'multiple_choice',
      questionText: q.displayText || '',
      options: padded,
      correctAnswer: String(q.correct_answer || padded[0]?.id || '1'),
      points: q.points || 1,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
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
      setForm(EMPTY_QUESTION_FORM);
    }
  };

  return (
    <Modal
      open={Boolean(isOpen)}
      onClose={() => !saving && onClose?.()}
      title={`${t('curriculum.questions.manageTitle', 'إدارة أسئلة العنصر')}: ${
        item.displayTitle || ''
      }`}
      style={{ maxWidth: 680 }}
    >
      <div className="space-y-5" dir={dir}>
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
              onChange={(e) =>
                setForm((prev) => ({ ...prev, questionText: e.target.value }))
              }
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

            {form.questionType === 'true_false' ? (
              <Select
                label={t('curriculum.questions.correctAnswerLabel', 'الإجابة الصحيحة')}
                value={form.correctAnswer}
                onChange={(val) =>
                  setForm((prev) => ({ ...prev, correctAnswer: val || 'true' }))
                }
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
                onChange={(val) =>
                  setForm((prev) => ({ ...prev, correctAnswer: String(val || '1') }))
                }
                options={mcCorrectOptions}
                searchable={false}
                disabled={saving || mcCorrectOptions.length === 0}
                dir={dir}
                t={t}
              />
            )}

            <div>
              <label className="block text-xs font-semibold text-semantic-textSecondary mb-1">
                {t('curriculum.questions.pointsLabel', 'الدرجة')}
              </label>
              <input
                type="number"
                min={1}
                value={form.points}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, points: e.target.value }))
                }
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
                {(form.options || []).map((opt, idx) => (
                  <input
                    key={opt.id || idx}
                    type="text"
                    value={opt.label}
                    onChange={(e) => handleOptionLabelChange(idx, e.target.value)}
                    placeholder={`${t('curriculum.questions.optionLabel', 'خيار')} ${idx + 1}`}
                    className={UI.input}
                  />
                ))}
              </div>
            </div>
          )}

          {error && (
            <p className="text-xs font-semibold text-semantic-danger m-0">
              {t(`curriculum.questions.errors.${error}`, error)}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            {form.id && (
              <button
                type="button"
                onClick={() => setForm(EMPTY_QUESTION_FORM)}
                disabled={saving}
                className={`${UI.btnSecondary} w-auto px-3 py-1.5 text-xs`}
              >
                {t('common.cancel', 'إلغاء')}
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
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
          ) : questions.length === 0 ? (
            <p className="text-xs text-semantic-textMuted text-center py-4 m-0">
              {t('curriculum.questions.empty', 'لا توجد أسئلة مضافة لهذا العنصر بعد.')}
            </p>
          ) : (
            questions.map((q, idx) => (
              <div
                key={q.id}
                className="p-3 rounded-xl bg-semantic-surfaceCard border border-semantic-borderCard flex items-center justify-between gap-2"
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

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEditQuestion(q)}
                    disabled={saving}
                    className={`${UI.btnSecondary} w-auto p-1.5 text-xs`}
                    title={t('common.edit', 'تعديل')}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteQuestion(q.id, item.id)}
                    disabled={saving}
                    className={`${UI.btnSecondary} w-auto p-1.5 text-xs text-semantic-danger`}
                    title={t('common.delete', 'حذف')}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
