import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { useAcademy } from '@/context/AcademyContext';
import AuthLayout, { APP_SUBTITLES } from './AuthLayout';
import LanguageSwitcher from '@/components/UI/LanguageSwitcher';
import { PrimaryButton } from '@/components/UI/AuthButtons';
import Toast from '@/components/UI/Toast';
import { useToast } from '@/hooks/useToast';
import {
  ROLES,
  SELECTABLE_ROLES,
  isValidSelectableRole,
  getRouteForRole,
} from '@/constants/roles';
import {
  GraduationCap,
  BookOpen,
  Users,
  Building2,
  CheckCircle2,
  AlertCircle,
  LogOut,
} from 'lucide-react';

export default function RoleSelectionPage({ onRoleSelected }) {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { toastState, showToast, hideToast } = useToast();
  const { refreshStatus, academyId, logout } = useAcademy() || {};

  const [selectedRole, setSelectedRole] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const currentLangCode = i18n?.language?.split('-')[0] || 'ar';
  const rtlLanguages = ['ar', 'ur'];
  const isRtl = i18n?.dir ? i18n.dir() === 'rtl' : rtlLanguages.includes(currentLangCode);

  const appSubtitle = APP_SUBTITLES[currentLangCode] || APP_SUBTITLES.ar;

  useEffect(() => {
    document.title = `${t('roles.select_header', 'تحديد نوع الحساب')} | ${appSubtitle}`;

    const checkUserSession = async () => {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();
        if (error || !session) {
          navigate('/login', { replace: true });
        }
      } catch (err) {
        console.error('Session check error:', err);
      }
    };

    checkUserSession();
  }, [i18n.language, t, appSubtitle, navigate]);

  const roleCardsMap = {
    [ROLES.STUDENT]: {
      title: t('roles.student_title', 'طالب / قارئ'),
      desc: t('roles.student_desc', 'الانضمام للحلقات ومتابعة أوراد الحفظ والمراجع والدروس'),
      icon: GraduationCap,
    },
    [ROLES.TEACHER]: {
      title: t('roles.teacher_title', 'معلم / محفظ'),
      desc: t('roles.teacher_desc', 'إدارة الحلقات القرآنية ورصد المتابعة وتقييم مستوى الإتقان'),
      icon: BookOpen,
    },
    [ROLES.PARENT]: {
      title: t('roles.parent_title', 'ولي أمر / راعٍ'),
      desc: t('roles.parent_desc', 'لمتابعة إنجاز الأبناء ومواظبتهم في الحلقات القرآنية'),
      icon: Users,
    },
    [ROLES.ADMIN]: {
      title: t('roles.admin_title', 'مشرف / مدير كيان قرآني'),
      desc: t('roles.admin_desc', 'لإدارة المؤسسة القرآنية بالكامل والمعلمين والحلقات'),
      icon: Building2,
    },
  };

  const rolesList = SELECTABLE_ROLES.map((roleKey) => ({
    id: roleKey,
    ...roleCardsMap[roleKey],
  }));

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      if (typeof logout === 'function') {
        await logout();
      } else {
        await supabase.auth.signOut();
      }
      navigate('/login', { replace: true });
    } catch (err) {
      console.error('Logout error:', err);
      const msg = t('auth.logout_error', 'تعذر تسجيل الخروج، حاول مرة أخرى');
      showToast(msg, 'error');
    } finally {
      setLoggingOut(false);
    }
  };

  const handleSaveRole = async () => {
    if (!selectedRole || !isValidSelectableRole(selectedRole)) {
      const invalidMsg = t('roles.invalid_role', 'يرجى اختيار دور صحيح متاح في المنصة');
      setErrorMsg(invalidMsg);
      showToast(invalidMsg, 'error');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) {
        throw new Error(t('auth.session_error', 'عفواً، لم نتمكن من التحقق من الجلسة'));
      }

      const { error: profileError } = await supabase.rpc('set_initial_role', {
        new_role: selectedRole,
      });

      if (profileError) throw profileError;

      try {
        await supabase.auth.updateUser({
          data: {
            role: selectedRole,
            role_selected: true,
          },
        });
        await supabase.auth.refreshSession();
      } catch (metaErr) {
        console.warn('Auth metadata sync warning:', metaErr);
      }

      if (typeof window !== 'undefined') {
        localStorage.removeItem('pending_role_selection');
      }

      if (typeof refreshStatus === 'function') {
        await refreshStatus();
      }

      if (onRoleSelected) {
        await onRoleSelected(selectedRole);
      } else {
        const targetRoute = getRouteForRole(selectedRole, Boolean(academyId));
        navigate(targetRoute, { replace: true });
      }
    } catch (err) {
      console.error('Role update error:', err);
      const message = t('roles.update_error', 'حدث خطأ أثناء حفظ الصفة، يرجى المحاولة مرة أخرى');
      setErrorMsg(message);
      showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout langBtn={<LanguageSwitcher />} subtitle={appSubtitle}>
      <div className="w-full max-w-xl mx-auto px-1 sm:px-2" dir={isRtl ? 'rtl' : 'ltr'}>
        <div className="flex flex-col items-center mb-4 sm:mb-5 text-center">
          <h1 className="text-base sm:text-xl font-extrabold tracking-tight mb-1 text-semantic-textPrimary">
            {t('roles.select_header', 'كيف تود استخدام المنصة؟')}
          </h1>
          <p className="text-[11px] sm:text-xs font-medium leading-relaxed max-w-xs mx-auto m-0 text-semantic-textSecondary">
            {t('roles.select_subheader', 'حدد صفة استخدامك لنقوم بتخصيص الواجهة المناسبة لك')}
          </p>
        </div>

        {errorMsg && (
          <div
            className="mb-4 p-2.5 rounded-xl flex items-center gap-2 text-xs border transition-all bg-semantic-dangerBg border-semantic-danger text-semantic-danger"
            role="alert"
          >
            <AlertCircle size={16} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 mb-4 sm:mb-5">
          {rolesList.map((item) => {
            const Icon = item.icon;
            const isSelected = selectedRole === item.id;

            return (
              <div
                key={item.id}
                onClick={() => setSelectedRole(item.id)}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                title={item.title}
                aria-label={item.title}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedRole(item.id);
                  }
                }}
                className={`relative p-3 sm:p-3.5 rounded-xl border text-start cursor-pointer transition-all flex flex-col justify-between group ${
                  isSelected
                    ? 'bg-semantic-actionPrimary/10 border-semantic-actionPrimary ring-1 ring-semantic-actionPrimary/30'
                    : 'bg-semantic-surfaceInput border-semantic-borderInput hover:border-semantic-borderHover'
                }`}
              >
                {isSelected && (
                  <CheckCircle2
                    size={16}
                    className="absolute top-2.5 end-2.5 text-semantic-actionPrimary"
                  />
                )}

                <div className="flex items-center gap-2 mb-1 pe-4">
                  <div
                    className={`p-1.5 sm:p-2 rounded-lg shrink-0 border transition-colors ${
                      isSelected
                        ? 'bg-semantic-actionPrimary border-semantic-actionPrimary text-semantic-textPrimary'
                        : 'bg-semantic-surfaceCard border-semantic-borderCard text-semantic-actionPrimary'
                    }`}
                  >
                    <Icon size={16} className="sm:w-[18px] sm:h-[18px]" />
                  </div>
                  <h3 className="font-bold text-xs m-0 text-semantic-textPrimary">
                    {item.title}
                  </h3>
                </div>

                <p className="text-[10px] sm:text-[11px] leading-relaxed m-0 text-semantic-textSecondary">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col gap-2.5">
          <PrimaryButton
            onClick={handleSaveRole}
            loading={loading}
            disabled={!selectedRole || loggingOut}
          >
            {t('common.continue_next_step', 'متابعة إلى الخطوة التالية')}
          </PrimaryButton>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loading || loggingOut}
            aria-label={t('common.logout', 'تسجيل الخروج')}
            title={t('common.logout', 'تسجيل الخروج')}
            className="w-full py-2.5 px-4 rounded-xl border border-semantic-borderCard bg-semantic-surfaceInput text-semantic-textSecondary hover:text-semantic-danger hover:border-semantic-danger text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
          >
            <LogOut size={15} />
            <span>
              {loggingOut
                ? t('common.logging_out', 'جاري تسجيل الخروج...')
                : t('common.logout', 'تسجيل الخروج')}
            </span>
          </button>
        </div>
      </div>

      <Toast
        isOpen={toastState.isOpen}
        message={toastState.message}
        type={toastState.type}
        onClose={hideToast}
      />
    </AuthLayout>
  );
}
