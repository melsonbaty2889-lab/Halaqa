// src/components/Auth/LoginPage.jsx
import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLoginForm } from '@/hooks/useLoginForm';
import AuthLayout, { APP_SUBTITLES } from './AuthLayout';
import LanguageSwitcher from '@/components/UI/LanguageSwitcher';
import { PrimaryButton, GoogleButton } from '@/components/UI/AuthButtons';
import Toast from '@/components/UI/Toast';
import { useToast } from '@/hooks/useToast';
import { C } from '@/theme/colors';
import { Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';

const sanitizeLoginErrorMessage = (rawMsg, t) => {
  if (!rawMsg) return '';
  const text = String(rawMsg).trim();
  const lower = text.toLowerCase();

  if (lower.includes('email_not_confirmed') || lower.includes('email not confirmed')) {
    return t(
      'auth.emailNotConfirmed',
      'يرجى تأكيد بريدك الإلكتروني أولاً عبر الرسالة المرسلة إليك قبل تسجيل الدخول.'
    );
  }

  if (
    lower.includes('invalid_credentials') ||
    lower.includes('invalid login credentials') ||
    text === 'login' ||
    text === 'error'
  ) {
    return t(
      'auth.invalidCredentials',
      'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
    );
  }

  const looksTechnical =
    lower.includes('authapierror') ||
    lower.includes('"status"') ||
    lower.includes('"code"') ||
    lower.includes('خطأ تقني') ||
    text.startsWith('{') ||
    /\b(400|401|403|404|422|429|500)\b/.test(text);

  if (looksTechnical) {
    return t(
      'auth.loginGenericError',
      'تعذر إتمام تسجيل الدخول حالياً، يرجى التحقق من بياناتك والمحاولة مرة أخرى.'
    );
  }

  return text;
};

export default function LoginPage({ 
  initialEmail,
  email: propEmail,
  onNavigate, 
  onSwitchToSignUp, 
  onForgotPassword, 
  onSuccess 
}) {
  const location = useLocation();
  const { t, i18n } = useTranslation();
  const { toastState, hideToast } = useToast();

  const currentLangCode = i18n?.resolvedLanguage?.split('-')[0] || i18n?.language?.split('-')[0] || 'ar';
  const appSubtitle = APP_SUBTITLES?.[currentLangCode] || APP_SUBTITLES?.ar || 'الحلقة الذكية';

  const {
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    loading,
    googleLoading,
    fieldErrors,
    status,
    handleEmailLogin,
    handleGoogleLogin,
  } = useLoginForm(onSuccess, currentLangCode);

  const [localError, setLocalError] = useState('');
  const [verificationNotice, setVerificationNotice] = useState('');

  useEffect(() => {
    const targetEmail = location?.state?.email || initialEmail || propEmail;
    if (targetEmail) {
      setEmail(targetEmail);
    }
    if (location?.state?.verificationSent) {
      setVerificationNotice(
        t(
          'auth.verificationEmailSentNotice',
          'تم إرسال رابط التفعيل إلى بريدك الإلكتروني. يرجى فتح الرسالة وتأكيد حسابك قبل تسجيل الدخول.'
        )
      );
    }
  }, [location?.state, initialEmail, propEmail, setEmail, t]);

  useEffect(() => {
    document.title = `${t('auth.login', 'تسجيل الدخول')} | ${appSubtitle}`;
  }, [i18n.language, t, appSubtitle]);

  const handleGoToSignUp = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (typeof onSwitchToSignUp === 'function') {
      onSwitchToSignUp();
    } else if (typeof onNavigate === 'function') {
      onNavigate('signup');
    }
  };

  const handleGoToForgotPassword = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (typeof onForgotPassword === 'function') {
      onForgotPassword();
    } else if (typeof onNavigate === 'function') {
      onNavigate('forgot-password');
    }
  };

  const handleSubmitForm = (e) => {
    e.preventDefault();
    setLocalError('');
    setVerificationNotice('');

    if (!email.trim()) {
      const msg = t('auth.emailRequired', 'يرجى إدخال البريد الإلكتروني');
      setLocalError(msg);
      return;
    }

    if (!password.trim()) {
      const msg = t('auth.passwordRequired', 'يرجى إدخال كلمة المرور');
      setLocalError(msg);
      return;
    }

    handleEmailLogin(e);
  };

  const rawActiveError =
    localError ||
    (status?.type === 'error' ? status?.msg : null) ||
    fieldErrors?.email ||
    fieldErrors?.password;

  const activeError = sanitizeLoginErrorMessage(rawActiveError, t);

  const textPrimaryColor = C.semantic?.textPrimary || C.text?.title;
  const textSecondaryColor = C.semantic?.textSecondary || C.text?.muted;
  const actionPrimaryColor = C.semantic?.actionPrimary || C.amber?.DEFAULT;
  const dangerColor = C.semantic?.danger || C.error?.DEFAULT;
  const successColor = C.semantic?.success || C.success?.DEFAULT || actionPrimaryColor;
  const successBgColor = C.semantic?.successBg || C.surfaceInput || C.inputs?.bg;
  const borderInputColor = C.semantic?.borderInput || C.inputs?.border;
  const surfaceInputColor = C.semantic?.surfaceInput || C.inputs?.bg;

  return (
    <AuthLayout 
      langBtn={<LanguageSwitcher />}
      subtitle={appSubtitle}
    >
      <div className="w-full flex flex-col justify-between relative z-10">
        <div className="w-full">
          
          {/* النصوص الأساسية */}
          <div className="text-center mb-5">
            <h1
              className="text-lg sm:text-xl font-extrabold tracking-tight mb-1"
              style={{ color: textPrimaryColor }}
            >
              {t('auth.loginTitle', 'تسجيل الدخول')}
            </h1>
            <p
              className="text-xs font-medium leading-relaxed max-w-xs mx-auto m-0"
              style={{ color: textSecondaryColor }}
            >
              {t('auth.loginDesc', 'أهلاً بك مجدداً، أدخل بياناتك للمتابعة إلى حسابك')}
            </p>
          </div>

          {/* تنبيه إرسال رابط التفعيل بعد إنشاء الحساب */}
          {verificationNotice && !activeError && (
            <div
              className="p-3 rounded-xl mb-4 text-xs leading-relaxed flex items-center gap-2 border transition-all"
              style={{
                backgroundColor: successBgColor,
                borderColor: successColor,
                color: successColor,
              }}
            >
              <AlertCircle size={16} className="shrink-0" />
              <div>{verificationNotice}</div>
            </div>
          )}

          {/* صندوق الأخطاء والتنبيهات المباشرة */}
          {activeError && (
            <div
              className="p-3 rounded-xl mb-4 text-xs leading-relaxed flex items-center gap-2 border transition-all"
              style={{
                backgroundColor: C.semantic?.dangerBg || 'rgba(239, 68, 68, 0.15)',
                borderColor: dangerColor,
                color: dangerColor,
              }}
            >
              <AlertCircle size={16} className="shrink-0" />
              <div>{activeError}</div>
            </div>
          )}

          {/* النموذج */}
          <form onSubmit={handleSubmitForm} noValidate className="flex flex-col gap-3.5">
            
            {/* حقل البريد الإلكتروني - تثبيت الموقع و inputMode والـ key */}
            <div className="relative flex items-center group w-full">
              <Mail
                size={18}
                className="absolute z-10 pointer-events-none transition-colors top-1/2 -translate-y-1/2 left-3.5"
                style={{
                  color: email ? actionPrimaryColor : textSecondaryColor,
                }}
              />
              <input
                key="input-login-email"
                type="email"
                name="email"
                dir="ltr"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                value={email || ''}
                onChange={(e) => {
                  if (localError) setLocalError('');
                  if (verificationNotice) setVerificationNotice('');
                  setEmail(e.target.value);
                }}
                placeholder={t('auth.emailPlaceholder', 'البريد الإلكتروني')}
                aria-label={t('auth.emailPlaceholder', 'البريد الإلكتروني')}
                className="w-full py-2.5 rounded-xl border text-xs outline-none transition-all min-h-[44px] pl-11 pr-4 text-left"
                style={{
                  borderColor: fieldErrors?.email ? dangerColor : borderInputColor,
                  backgroundColor: surfaceInputColor,
                  color: textPrimaryColor,
                }}
              />
            </div>

            {/* حقل كلمة المرور - تثبيت الموقع و inputMode والـ key */}
            <div className="relative flex items-center group w-full">
              <Lock
                size={18}
                className="absolute z-10 pointer-events-none transition-colors top-1/2 -translate-y-1/2 left-3.5"
                style={{
                  color: password ? actionPrimaryColor : textSecondaryColor,
                }}
              />
              <input
                key="input-login-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                dir="ltr"
                inputMode="text"
                value={password || ''}
                onChange={(e) => {
                  if (localError) setLocalError('');
                  setPassword(e.target.value);
                }}
                placeholder={t('auth.passwordPlaceholder', 'كلمة المرور')}
                aria-label={t('auth.passwordPlaceholder', 'كلمة المرور')}
                className="w-full py-2.5 rounded-xl border text-xs outline-none transition-all min-h-[44px] pl-11 pr-11 text-left"
                style={{
                  borderColor: fieldErrors?.password ? dangerColor : borderInputColor,
                  backgroundColor: surfaceInputColor,
                  color: textPrimaryColor,
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                title={showPassword ? t('auth.hidePassword', 'إخفاء كلمة المرور') : t('auth.showPassword', 'إظهار كلمة المرور')}
                aria-label={showPassword ? t('auth.hidePassword', 'إخفاء كلمة المرور') : t('auth.showPassword', 'إظهار كلمة المرور')}
                className="absolute z-10 top-1/2 -translate-y-1/2 transition-colors cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center right-1"
                style={{ color: textSecondaryColor }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            {/* رابط نسيت كلمة المرور */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleGoToForgotPassword}
                title={t('auth.forgotPassword', 'نسيت كلمة المرور؟')}
                aria-label={t('auth.forgotPassword', 'نسيت كلمة المرور؟')}
                className="bg-transparent border-none text-xs cursor-pointer min-h-[32px] inline-flex items-center px-1 font-medium hover:underline"
                style={{ color: actionPrimaryColor }}
              >
                {t('auth.forgotPassword', 'نسيت كلمة المرور؟')}
              </button>
            </div>

            {/* زر الدخول الرئيسي الموحد */}
            <PrimaryButton loading={loading && !googleLoading} disabled={googleLoading}>
              {t('auth.login', 'تسجيل الدخول')}
            </PrimaryButton>
          </form>

          {/* الفاصل الزمني (OR) */}
          <div className="relative my-4 flex items-center justify-center">
            <div className="border-t w-full" style={{ borderColor: borderInputColor }} />
            <span
              className="absolute px-3 text-[10px] uppercase font-mono rounded-full border"
              style={{
                backgroundColor: C.semantic?.surfaceCard || C.dark?.surface,
                color: textSecondaryColor,
                borderColor: borderInputColor,
              }}
            >
              {t('auth.or', 'أو')}
            </span>
          </div>

          {/* زر تسجيل الدخول عبر جوجل الموحد */}
          <GoogleButton 
            onClick={handleGoogleLogin}
            loading={googleLoading}
            disabled={loading}
            text={t('auth.loginWithGoogle', 'متابعة باستخدام Google')}
          />

          {/* إنشاء حساب جديد */}
          <div
            className="text-center mt-5 text-xs flex items-center justify-center gap-1.5"
            style={{ color: textSecondaryColor }}
          >
            <span>{t('auth.noAccount', 'ليس لديك حساب؟')}</span>
            <button
              type="button"
              onClick={handleGoToSignUp}
              title={t('auth.createNewAccount', 'إنشاء حساب جديد')}
              aria-label={t('auth.createNewAccount', 'إنشاء حساب جديد')}
              className="bg-transparent border-none font-bold cursor-pointer hover:underline p-0 min-h-[32px] inline-flex items-center px-1"
              style={{ color: actionPrimaryColor }}
            >
              {t('auth.createNewAccount', 'إنشاء حساب جديد')}
            </button>
          </div>

        </div>
      </div>

      {/* تنبيه Toast الموحد المنسدل */}
      <Toast
        isOpen={toastState.isOpen}
        message={toastState.message}
        type={toastState.type}
        onClose={hideToast}
      />
    </AuthLayout>
  );
}
