import React, { useState, lazy, Suspense, useCallback, useEffect } from 'react';
import { Routes, Route, useSearchParams, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';

import GlobalErrorBoundary from '@/components/AppLayout/GlobalErrorBoundary';
import OfflineAndUpdateBanner from '@/components/AppLayout/OfflineAndUpdateBanner';

const isDevEnv =
  import.meta.env?.DEV ||
  (typeof process !== 'undefined' && process.env?.NODE_ENV === 'development');

// 🛡️ Safe Lazy Loading لضمان عدم تعليق الشاشة الخضراء عند فشل أو تأخر جلب الملفات
const safeLazy = (importFn) => {
  return lazy(() =>
    importFn().catch((error) => {
      console.error('🚨 Lazy Load Component Error:', error);
      return {
        default: () => (
          <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center text-white space-y-4">
            <div className="text-appError font-bold text-lg">تعذر تحميل هذا القسم من التطبيق</div>
            <p className="text-xs text-appText-sub">يرجى التحقق من اتصال الإنترنت أو إعادة تحميل الصفحة.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-brandEmerald text-white rounded-xl text-xs font-bold"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        ),
      };
    })
  );
};

const MainContent = safeLazy(() => import('@/components/AppLayout/MainContent'));
const SplashScreen = safeLazy(() => import('@/components/UI/SplashScreen'));
const CertificateVerify = safeLazy(() => import('@/components/Certificates/CertificateVerify'));
const UpdatePassword = safeLazy(() => import('@/components/Auth/UpdatePassword'));
const DevPlayground = safeLazy(() => {
  if (isDevEnv) {
    return import('@/components/Dev/DevPlayground');
  }
  return Promise.resolve({ default: () => null });
});

// Hook لحفظ الحقل النشط وتفادي فقدان التركيز العشوائي في Android عند منبثقات النظام
function useAndroidFocusFix() {
  useEffect(() => {
    let lastActiveInput = null;

    const handleFocusIn = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) {
        lastActiveInput = e.target;
      }
    };

    const handleWindowFocus = () => {
      if (lastActiveInput && document.contains(lastActiveInput)) {
        setTimeout(() => {
          lastActiveInput.focus({ preventScroll: true });
        }, 100);
      }
    };

    window.addEventListener('focusin', handleFocusIn);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      window.removeEventListener('focusin', handleFocusIn);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, []);
}

// 🌟 مكون الخلفية الموحد المطابق لشاشة SplashScreen (الشبكة + التوهج الزمردي)
const GlobalEmeraldBackground = () => (
  <div
    className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
    style={{
      backgroundImage: `
        radial-gradient(circle at 50% 38%, rgba(16, 185, 129, 0.18) 0%, transparent 60%),
        radial-gradient(rgba(255, 255, 255, 0.08) 1.2px, transparent 0)
      `,
      backgroundSize: '100% 100%, 28px 28px',
      backgroundPosition: 'center center, 0 0',
    }}
  />
);

if (typeof window !== 'undefined') {
  const handleChunkError = (error) => {
    const errorMsg = error?.message || error?.toString() || '';
    if (/Failed to fetch dynamically imported module|chunk load error|loading chunk|Unexpected token/i.test(errorMsg)) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;

      const lastReload = sessionStorage.getItem('chunk_reload_timestamp');
      const now = Date.now();

      if (!lastReload || now - Number(lastReload) > 12000) {
        sessionStorage.setItem('chunk_reload_timestamp', now.toString());
        if ('caches' in window) {
          caches.keys().then((names) => {
            for (const name of names) caches.delete(name);
          });
        }
        window.location.reload();
      }
    }
  };

  window.addEventListener('unhandledrejection', (event) => handleChunkError(event.reason));
  window.addEventListener('error', (event) => handleChunkError(event.error), true);
}

const FallbackLoader = () => (
  <div
    role="status"
    aria-label="جاري التحميل"
    className="bg-transparent min-h-screen flex items-center justify-center text-brandEmerald"
  >
    <Loader2 className="animate-spin" size={36} />
  </div>
);

export default function App() {
  useAndroidFocusFix();

  const { i18n } = useTranslation();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const view = searchParams.get('view');
  const activeLang = (i18n.language || 'ar').split('-')[0].toLowerCase() || 'ar';

  const isDirectLinkRoute =
    location.pathname === '/verify' ||
    location.pathname.startsWith('/verify/') ||
    location.pathname === '/update-password' ||
    location.pathname.startsWith('/select-role');

  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window === 'undefined' || isDirectLinkRoute) return false;
    try {
      return view === 'splash' || !localStorage.getItem('app_splash_seen');
    } catch {
      return false;
    }
  });

  const handleSplashFinish = useCallback(() => {
    try {
      localStorage.setItem('app_splash_seen', 'true');
    } catch {
      // Ignored
    }
    setShowSplash(false);
  }, []);

  return (
    <GlobalErrorBoundary>
      <div className="relative min-h-screen bg-transparent text-white font-cairo overflow-x-clip">
        <GlobalEmeraldBackground />

        <div className="relative z-10 min-h-screen flex flex-col bg-transparent pb-24 md:pb-0">
          <OfflineAndUpdateBanner />

          <Suspense fallback={<FallbackLoader />}>
            {isDevEnv && view === 'test' ? (
              <DevPlayground />
            ) : showSplash && !isDirectLinkRoute ? (
              <SplashScreen lang={activeLang} onFinish={handleSplashFinish} />
            ) : (
              <Routes>
                <Route path="/verify/:code" element={<CertificateVerify />} />
                <Route path="/verify" element={<CertificateVerify />} />
                <Route path="/update-password" element={<UpdatePassword />} />
                <Route path="/*" element={<MainContent />} />
              </Routes>
            )}
          </Suspense>
        </div>
      </div>
    </GlobalErrorBoundary>
  );
}
