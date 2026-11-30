import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import Select from '@/components/UI/Select.jsx';
import { RIWAYAT_LIST } from '@/constants/riwayat.js';

const getLocalizedRiwayaLabel = (riwaya, langCode, isRtl, index) => {
  if (typeof riwaya === 'string') return riwaya;

  const langKey = String(langCode || 'ar').toLowerCase().split('-')[0];
  const capitalized = langKey.charAt(0).toUpperCase() + langKey.slice(1);

  const byLangField =
    riwaya?.[`name${capitalized}`] ||
    riwaya?.names?.[langKey] ||
    riwaya?.labels?.[langKey];

  if (byLangField) return byLangField;

  if (isRtl) {
    return riwaya?.nameAr || riwaya?.name || riwaya?.label || `رواية ${index + 1}`;
  }

  return (
    riwaya?.nameEn ||
    riwaya?.name ||
    riwaya?.label ||
    riwaya?.nameAr ||
    `Riwaya ${index + 1}`
  );
};

export default function QuranicPoliciesTab({ formData = {}, updateField }) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const isRtl = i18n.dir() === 'rtl' || currentLang.startsWith('ar');

  const handleChange = (field, value) => {
    if (typeof updateField === 'function') {
      updateField(field, value);
    }
  };

  const educationModeOptions = useMemo(
    () => [
      { label: t('quranic.online', isRtl ? 'عن بُعد' : 'Online'), value: 'online' },
      { label: t('quranic.onsite', isRtl ? 'حضوري' : 'In-Person'), value: 'onsite' },
      { label: t('quranic.hybrid', isRtl ? 'مدمج' : 'Hybrid'), value: 'hybrid' }
    ],
    [t, isRtl]
  );

  const riwayaOptions = useMemo(() => {
    if (!Array.isArray(RIWAYAT_LIST)) return [];
    return RIWAYAT_LIST.map((r, index) => {
      if (typeof r === 'string') return { label: r, value: r };
      const rawValue = r?.id ?? r?.value ?? r?.code ?? r?.nameAr ?? index;
      const label = getLocalizedRiwayaLabel(r, currentLang, isRtl, index);
      return { label, value: rawValue };
    });
  }, [currentLang, isRtl]);

  const madrasaOptions = useMemo(
    () => [
      { label: t('quranic.madrasaEastern', isRtl ? 'المشرقية (المعتادة)' : 'Mashreqi (Standard)'), value: 'mashreqi' },
      { label: t('quranic.madrasaMaghrebi', isRtl ? 'المغربية' : 'Maghrebi'), value: 'maghrebi' }
    ],
    [t, isRtl]
  );

  const handleMaxStudentsChange = (e) => {
    const raw = e.target.value;
    if (raw === '') {
      handleChange('max_students_per_group', '');
      return;
    }
    const parsed = parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      handleChange('max_students_per_group', Math.max(1, parsed));
    }
  };

  return (
    <div className="space-y-5 text-start w-full" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 sm:p-5 shadow-sm space-y-4 !overflow-visible w-full">
        <h3 className="text-xs font-bold text-semantic-actionPrimary pb-2 border-b border-semantic-borderInput">
          {t('quranic.title', isRtl ? 'الإعدادات القرآنية والتعليمية' : 'Quranic & Educational Settings')}
        </h3>

        <div className="space-y-3.5">
          {/* نمط التعليم */}
          <Select
            label={t('quranic.mode', isRtl ? 'نمط التعليم' : 'Learning Mode')}
            value={formData?.learning_type ?? 'online'}
            onChange={(val) => handleChange('learning_type', val)}
            options={educationModeOptions}
          />

          {/* الرواية الافتراضية */}
          <Select
            label={t('quranic.riwaya', isRtl ? 'الرواية الافتراضية' : 'Default Recitation / Riwaya')}
            value={formData?.default_qiraat ?? 'hafs_an_asem'}
            onChange={(val) => handleChange('default_qiraat', val)}
            options={riwayaOptions}
            searchable={true}
            placeholder={t('quranic.selectRiwaya', isRtl ? 'اختر الرواية...' : 'Select Recitation / Riwaya...')}
          />

          {/* المدرسة والمنهجية */}
          <Select
            label={t('quranic.madrasa', isRtl ? 'المدرسة والمنهجية' : 'Methodology & School')}
            value={formData?.teaching_methodology ?? 'mashreqi'}
            onChange={(val) => handleChange('teaching_methodology', val)}
            options={madrasaOptions}
          />

          {/* خيارات التسجيل الذاتي والموافقة */}
          <div className="pt-2 space-y-2.5">
            <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-semantic-textPrimary select-none">
              <input
                type="checkbox"
                checked={Boolean(formData?.allow_self_registration ?? true)}
                onChange={(e) => handleChange('allow_self_registration', e.target.checked)}
                className="w-4 h-4 accent-semantic-actionPrimary rounded cursor-pointer shrink-0"
              />
              <span>{t('quranic.allowSelfReg', isRtl ? 'السماح للطلاب بالتسجيل الذاتي' : 'Allow Student Self-Registration')}</span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-semantic-textPrimary select-none">
              <input
                type="checkbox"
                checked={Boolean(formData?.require_approval ?? true)}
                onChange={(e) => handleChange('require_approval', e.target.checked)}
                className="w-4 h-4 accent-semantic-actionPrimary rounded cursor-pointer shrink-0"
              />
              <span>{t('quranic.requireApproval', isRtl ? 'اشتراط موافقة الإدارة على كل طالب جديد' : 'Require Admin Approval for New Students')}</span>
            </label>
          </div>

          {/* الحد الأقصى للطلاب */}
          <div>
            <label className="block text-xs font-bold mb-1.5 text-semantic-textPrimary">
              {t('quranic.maxStudents', isRtl ? 'الحد الأقصى للطلاب في الحلقة' : 'Max Students per Group')}
            </label>
            <input
              type="number"
              min={1}
              value={formData?.max_students_per_group ?? 25}
              onChange={handleMaxStudentsChange}
              className="w-full bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl px-3.5 py-2.5 text-xs text-semantic-textPrimary placeholder:text-semantic-textSecondary/50 outline-none transition-all duration-200 text-start focus:border-semantic-actionPrimary focus:ring-2 focus:ring-semantic-actionPrimary/20"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
