/* src/components/Main/BlockedView.jsx */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertOctagon, MessageCircle, LogOut } from 'lucide-react';
import { Card, Btn } from '@/components/UI';

const formatLocalizedText = (val, lang = 'ar') => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  if (typeof val === 'object') {
    return val[lang] || val.ar || val.en || Object.values(val)[0] || '';
  }
  return String(val);
};

export default function BlockedView({ academy, onLogout, isRtl = true }) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n?.language || 'ar';
  const academyName =
    formatLocalizedText(academy?.name, currentLang) || t('common.academy', 'الأكاديمية');
  const blockReason =
    formatLocalizedText(academy?.blocked_reason, currentLang) ||
    t(
      'blocked_view.default_reason',
      'تم تعليق حساب الأكاديمية مؤقتاً من قبل إدارة المنصة بسبب مراجعة الاشتراك أو الحساب.'
    );

  const handleSupportContact = () => {
    const supportPhone = import.meta.env.VITE_SUPPORT_WHATSAPP || '201000000000';
    const msgTemplate = t(
      'blocked_view.whatsapp_msg',
      'السلام عليكم، أنا مالك أكاديمية ({{name}})، تم تعليق الحساب وأود الاستفسار والتفعيل.'
    );
    const msg = encodeURIComponent(msgTemplate.replace('{{name}}', academyName));
    window.open(`https://wa.me/${supportPhone}?text=${msg}`, '_blank');
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative z-10 bg-dark-bg font-cairo"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <Card className="max-w-md w-full border-semantic-danger/30 p-6 text-center space-y-5">
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto bg-semantic-dangerBg text-semantic-danger">
          <AlertOctagon size={36} />
        </div>
        <div>
          <h2 className="text-base sm:text-lg font-bold text-semantic-textPrimary">
            {t('blocked_view.title', 'تم تعليق حساب الأكاديمية')}
          </h2>
          <p className="text-sm font-semibold text-semantic-danger mt-1">{academyName}</p>
        </div>
        <div className="bg-semantic-surfaceInput border border-semantic-borderCard p-4 rounded-xl text-xs leading-relaxed text-start text-semantic-textSecondary">
          {blockReason}
        </div>
        <div className="space-y-2 pt-2">
          <Btn
            type="button"
            onClick={handleSupportContact}
            className="w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 bg-semantic-success hover:bg-brandEmerald-dark text-semantic-textPrimary"
          >
            <MessageCircle size={18} />
            {t('blocked_view.whatsapp_button', 'التواصل مع الإدارة عبر الواتساب')}
          </Btn>
          {onLogout && (
            <Btn
              type="button"
              variant="secondary"
              onClick={onLogout}
              className="w-full flex items-center justify-center gap-2"
            >
              <LogOut size={16} />
              {t('common.logout', 'تسجيل الخروج')}
            </Btn>
          )}
        </div>
      </Card>
    </div>
  );
}
