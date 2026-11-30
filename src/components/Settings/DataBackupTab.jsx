import React from 'react';
import { Download, Upload, Database } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const EXCLUDED_BACKUP_KEYS = new Set(['id', 'created_at', 'updated_at', 'my_referral_code']);

const sanitizeBackupPayload = (data) => {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return null;
  }

  const cleaned = {};
  for (const [key, value] of Object.entries(data)) {
    if (!EXCLUDED_BACKUP_KEYS.has(key)) {
      cleaned[key] = value;
    }
  }
  return cleaned;
};

export default function DataBackupTab({ formData = {}, setFormData, importInputRef, showToast }) {
  const { t, i18n } = useTranslation();
  const currentLang = String(i18n?.language || 'ar').toLowerCase();
  const isRtl =
    (typeof i18n?.dir === 'function' && i18n.dir() === 'rtl') ||
    currentLang.startsWith('ar') ||
    currentLang.startsWith('ur');

  const notify = (msg, type = 'success') => {
    if (typeof showToast === 'function') {
      showToast(msg, type);
    }
  };

  const handleExport = () => {
    try {
      const exportableData = sanitizeBackupPayload(formData) || {};
      const jsonString = JSON.stringify(exportableData, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);

      const downloadAnchor = document.createElement('a');
      downloadAnchor.href = url;
      downloadAnchor.download = `academy_settings_backup_${Date.now()}.json`;
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);

      notify(
        t('backup.exportSuccess', 'تم تصدير النسخة الاحتياطية بنجاح'),
        'success'
      );
    } catch {
      notify(
        t('backup.exportError', 'حدث خطأ أثناء تصدير البيانات'),
        'error'
      );
    }
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const rawText = String(event.target?.result || '');
        const parsedData = JSON.parse(rawText);
        const safeImported = sanitizeBackupPayload(parsedData);

        if (!safeImported || Object.keys(safeImported).length === 0) {
          throw new Error('INVALID_BACKUP_STRUCTURE');
        }

        if (typeof setFormData === 'function') {
          setFormData((prev) => ({
            ...(prev && typeof prev === 'object' ? prev : {}),
            ...safeImported
          }));

          notify(
            t(
              'backup.importSuccess',
              'تم استيراد الإعدادات بنجاح؛ اضغط "حفظ" لتثبيتها في المنظومة'
            ),
            'success'
          );
        }
      } catch {
        notify(
          t('backup.importError', 'ملف النسخة الاحتياطية غير صالحة'),
          'error'
        );
      }
    };

    reader.onerror = () => {
      notify(
        t('backup.importError', 'ملف النسخة الاحتياطية غير صالحة'),
        'error'
      );
    };

    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5 text-start w-full" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="bg-semantic-surfaceCard border border-semantic-borderCard rounded-2xl p-4 sm:p-5 shadow-sm space-y-4 !overflow-visible w-full">
        <div className="flex items-center gap-2 text-semantic-actionPrimary pb-2 border-b border-semantic-borderInput">
          <Database size={18} />
          <h3 className="text-xs font-bold text-semantic-textPrimary">
            {t('backup.title', 'النسخ الاحتياطي واستعادة البيانات')}
          </h3>
        </div>

        <p className="text-xs text-semantic-textSecondary leading-relaxed">
          {t(
            'backup.description',
            'تصدير إعدادات المنظومة لحفظها احتياطياً أو استيرادها في أكاديمية أخرى بنقرة واحدة.'
          )}
        </p>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={handleExport}
            className="bg-semantic-surfaceInput hover:bg-semantic-surfaceInput/80 text-semantic-textSecondary hover:text-semantic-textPrimary border border-semantic-borderInput text-xs py-2.5 px-4 flex items-center justify-center gap-2 w-full cursor-pointer rounded-xl font-bold transition-all"
          >
            <Download size={15} />
            <span>{t('backup.exportBtn', 'تصدير الإعدادات (JSON)')}</span>
          </button>

          <input
            type="file"
            ref={importInputRef}
            onChange={handleImport}
            accept=".json,application/json"
            className="hidden"
          />

          <button
            type="button"
            onClick={() => importInputRef?.current?.click()}
            className="bg-semantic-surfaceInput hover:bg-semantic-surfaceInput/80 text-semantic-textSecondary hover:text-semantic-textPrimary border border-semantic-borderInput text-xs py-2.5 px-4 flex items-center justify-center gap-2 w-full cursor-pointer rounded-xl font-bold transition-all"
          >
            <Upload size={15} />
            <span>{t('backup.importBtn', 'استيراد الإعدادات (JSON)')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
