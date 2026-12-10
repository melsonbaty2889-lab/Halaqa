/* src/components/Auth/JoinAcademy.jsx */
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { useAcademy } from '@/context/AcademyContext';
import AuthLayout, { APP_SUBTITLES } from './AuthLayout';
import LanguageSwitcher from '@/components/UI/LanguageSwitcher';
import { PrimaryButton } from '@/components/UI/AuthButtons';
import { LogOut, Building2, KeyRound, AlertCircle } from 'lucide-react';

export default function JoinAcademy({ onLogout, onJoinedAcademy }) {
  const { t, i18n } = useTranslation();
  const { refreshStatus, logout } = useAcademy() || {};

  const [academyCode, setAcademyCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const currentLangCode = i18n?.language?.split('-')[0] || 'ar';
  const rtlLanguages = ['ar', 'ur'];
  const isRtl = i18n?.dir ? i18n.dir() === 'rtl' : rtlLanguages.includes(currentLangCode);
  const appSubtitle = APP_SUBTITLES[currentLangCode] || APP_SUBTITLES.ar;

  const handleLogoutClick = async () => {
    try {
      if (typeof onLogout === 'function') {
        await onLogout();
        return;
      }
      if (typeof logout === 'function') {
        await logout();
      } else {
        await supabase.auth.signOut();
      }
    } catch (err) {
      console.error('Logout error:', err);
      setErrorMsg(t('auth.logout_error', 'تعذر تسجيل الخروج، حاول مرة أخرى'));
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    const cleanCode = academyCode.trim();

    if (!cleanCode) {
      setErrorMsg(t('join_academy.code_required', 'يرجى إدخال كود الأكاديمية'));
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const {
        data: { session }
      } = await supabase.auth.getSession();

      if (!session?.user) {
        throw new Error(t('auth.session_error', 'عفواً، لم نتمكن من التحقق من الجلسة'));
      }

      const { data: joinedRows, error: joinError } = await supabase
        .rpc('join_academy_by_code', { search_code: cleanCode });

      if (joinError) {
        throw new Error(
          joinError.message ||
            t('join_academy.error', 'حدث خطأ أثناء الانضمام للأكاديمية')
        );
      }

      const joinedRecord = Array.isArray(joinedRows) && joinedRows.length > 0 ? joinedRows[0] : null;

      if (!joinedRecord?.out_academy_id) {
        throw new Error(
          t(
            'join_academy.invalid_code',
            'كود الأكاديمية غير صحيح أو غير موجود، يرجى مراجعة إدارة الأكاديمية'
          )
        );
      }

      const academyPayload = {
        id: joinedRecord.out_academy_id,
        name: joinedRecord.out_academy_name,
        slug: joinedRecord.out_academy_slug
      };

      if (typeof refreshStatus === 'function') {
        await refreshStatus();
      }

      if (typeof onJoinedAcademy === 'function') {
        await onJoinedAcademy(academyPayload);
      }
    } catch (err) {
      console.error('Join academy error:', err);
      setErrorMsg(err.message || t('join_academy.error', 'حدث خطأ أثناء الانضمام للأكاديمية'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout langBtn={<LanguageSwitcher />} subtitle={appSubtitle}>
      <div className="w-full max-w-md mx-auto px-2" dir={isRtl ? 'rtl' : 'ltr'}>
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="p-3 bg-semantic-actionPrimary/10 text-semantic-actionPrimary rounded-2xl mb-3">
            <Building2 size={32} />
          </div>
          <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight mb-1 text-semantic-textPrimary">
            {t('join_academy.title', 'الانضمام إلى أكاديمية')}
          </h1>
          <p className="text-xs font-medium leading-relaxed max-w-xs mx-auto text-semantic-textSecondary">
            {t(
              'join_academy.subtitle',
              'أدخل كود الأكاديمية الذي زودتك به إدارة المقرأة لربط حسابك بالأكاديمية'
            )}
          </p>
        </div>

        {errorMsg && (
          <div
            className="mb-4 p-3 rounded-xl flex items-center gap-2 text-xs border bg-semantic-dangerBg border-semantic-danger text-semantic-danger"
            role="alert"
          >
            <AlertCircle size={16} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleJoin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-semantic-textPrimary mb-1.5">
              {t('join_academy.code_label', 'كود الأكاديمية')}
            </label>
            <div className="relative">
              <input
                type="text"
                value={academyCode}
                onChange={(e) => setAcademyCode(e.target.value)}
                placeholder={t('join_academy.code_placeholder', 'أدخل كود الأكاديمية')}
                className="w-full px-4 py-3 bg-semantic-surfaceInput border border-semantic-borderInput rounded-xl text-xs font-medium text-semantic-textPrimary placeholder:text-semantic-textSecondary/50 focus:outline-none focus:border-semantic-actionPrimary transition-all pe-10"
              />
              <KeyRound
                size={18}
                className="absolute end-3 top-3.5 text-semantic-textSecondary"
              />
            </div>
          </div>

          <PrimaryButton loading={loading} disabled={!academyCode.trim()}>
            {t('join_academy.submit_btn', 'انضمام الآن')}
          </PrimaryButton>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={handleLogoutClick}
            type="button"
            className="inline-flex items-center gap-2 text-xs font-bold text-semantic-danger hover:underline cursor-pointer bg-transparent border-none"
          >
            <LogOut size={14} />
            <span>{t('common.logout', 'تسجيل الخروج')}</span>
          </button>
        </div>
      </div>
    </AuthLayout>
  );
              }
