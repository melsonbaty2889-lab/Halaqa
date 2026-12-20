// src/components/Header/Header.jsx
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Menu, CheckCircle2, AlertCircle } from 'lucide-react';

import { supabase } from '@/lib/supabase';
import { useAcademy } from '@/context/AcademyContext';
import { useNotifications } from '@/hooks/useNotifications';
import { sanitizeRole } from '@/constants/roles';

import NotificationMenu from './NotificationMenu';
import ProfileMenu from './ProfileMenu';
import EditProfileModal from './EditProfileModal';

const resolveLocale = (lang) => {
  const normalized = String(lang || 'ar').toLowerCase();
  if (normalized.startsWith('ar')) return 'ar-EG';
  if (normalized.startsWith('fr')) return 'fr-FR';
  if (normalized.startsWith('en')) return 'en-GB';
  return 'ar-EG';
};

export default function Header({ 
  sidebarOpen, 
  setSidebarOpen, 
  isRtl,
  userRole,
  onLogout
}) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const currentLanguage = i18n.language || 'ar';
  const isAr = currentLanguage.startsWith('ar');
  const activeRtl = isRtl !== undefined ? isRtl : isAr;

  // جلب بيانات الأكاديمية المسجلة حالياً مع حماية كاملة ضد القيم الفارغة
  const academyContext = useAcademy() || {};
  const { academy = null, currentAcademy = null } = academyContext;
  const activeAcademy = academy || currentAcademy;
  const academyId = activeAcademy?.id || null;

  // استخراج اسم الأكاديمية بأمان تام
  const academyName = useMemo(() => {
    if (!activeAcademy) return t('app.name', 'Smart Halaqa Pro');
    if (typeof activeAcademy.name === 'object' && activeAcademy.name !== null) {
      return (
        activeAcademy.name[currentLanguage] || 
        activeAcademy.name.ar || 
        activeAcademy.name.en || 
        t('app.name', 'Smart Halaqa Pro')
      );
    }
    return activeAcademy.name || t('app.name', 'Smart Halaqa Pro');
  }, [activeAcademy, currentLanguage, t]);

  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  
  // حالة التنبيه المخصص (Toast)
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  // بيانات المستخدم المسجل والدور
  const [currentUserId, setCurrentUserId] = useState(null);
  const [currentUserName, setCurrentUserName] = useState('');
  const [currentUserEmail, setCurrentUserEmail] = useState('');
  const [currentUserPhone, setCurrentUserPhone] = useState('');
  const [currentUserGender, setCurrentUserGender] = useState('');
  const [currentUserRole, setCurrentUserRole] = useState(() => sanitizeRole(userRole) || userRole || null);

  useEffect(() => {
    const cleanPropRole = sanitizeRole(userRole);
    if (cleanPropRole) {
      setCurrentUserRole(cleanPropRole);
    }
  }, [userRole]);

  // استدعاء هوك الإشعارات الموحد بأمان
  const { 
    notifications: rawNotifications = [], 
    unreadCount = 0, 
    loading: loadingNotifs = false, 
    markAsRead, 
    markAllAsRead, 
    formatText = (text) => text 
  } = useNotifications(currentUserId, academyId) || {};

  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const showToastMessage = useCallback((message, type = 'success') => {
    if (!isMountedRef.current) return;
    setToast({ show: true, message, type });
    setTimeout(() => {
      if (isMountedRef.current) {
        setToast({ show: false, message: '', type: 'success' });
      }
    }, 4000);
  }, []);

  const handleLogout = async () => {
    try {
      if (typeof onLogout === 'function') {
        await onLogout();
      }
      
      if (supabase?.auth) {
        await supabase.auth.signOut();
      }

      localStorage.removeItem('sb-access-token');
      localStorage.removeItem('sb-refresh-token');
      
      window.location.href = '/login';
    } catch (err) {
      console.error('Error logging out:', err);
      window.location.reload();
    }
  };

  // جلب معلومات المستخدم والدور من Supabase Auth والبروفايل مع معالجة آمنة
  useEffect(() => {
    let isSubscribed = true;

    const fetchCurrentUser = async () => {
      if (!supabase?.auth) return;
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user && isSubscribed) {
          setCurrentUserId(user.id);
          const { data: profile } = await supabase
            .from('profiles')
            .select('full_name, phone, gender, role')
            .eq('id', user.id)
            .maybeSingle();

          const resolvedRole = sanitizeRole(profile?.role || userRole);
          if (resolvedRole && isSubscribed) {
            setCurrentUserRole(resolvedRole);
          }

          let extractedName = '';
          if (profile?.full_name) {
            if (typeof profile.full_name === 'object' && profile.full_name !== null) {
              extractedName = profile.full_name[currentLanguage] || profile.full_name.ar || profile.full_name.en || '';
            } else if (typeof profile.full_name === 'string') {
              try {
                const parsed = JSON.parse(profile.full_name);
                extractedName = parsed[currentLanguage] || parsed.ar || parsed.en || profile.full_name;
              } catch (e) {
                extractedName = profile.full_name;
              }
            }
          }

          if (!extractedName && isSubscribed) {
            extractedName = user.user_metadata?.full_name || 
                          user.user_metadata?.name || 
                          user.email?.split('@')[0];
          }

          if (isSubscribed) {
            if (extractedName) setCurrentUserName(extractedName);
            if (user.email) setCurrentUserEmail(user.email);
            setCurrentUserPhone(profile?.phone || user.user_metadata?.phone || '');
            setCurrentUserGender(profile?.gender || user.user_metadata?.gender || '');
          }
        }
      } catch (err) {
        console.error('Error fetching current user:', err);
      }
    };

    fetchCurrentUser();

    return () => {
      isSubscribed = false;
    };
  }, [currentLanguage, userRole]);

  // تحديث البروفايل
  const handleSaveProfile = async ({ name, email, currentPassword, newPassword, phone, gender }) => {
    if (!supabase?.auth) throw new Error(t('profile.errors.noAuth', 'غير مصرح'));

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error(t('profile.errors.userNotFound', 'المستخدم غير موجود'));

    const actualEmail = user.email || currentUserEmail;
    const isEmailChanged = email && email.trim().toLowerCase() !== actualEmail.trim().toLowerCase();
    const isPasswordChanged = Boolean(newPassword && newPassword.trim() !== '');

    if (isEmailChanged || isPasswordChanged) {
      if (!currentPassword || !currentPassword.trim()) {
        throw new Error(t('profile.errors.currentPasswordRequired', 'كلمة المرور الحالية مطلوبة لتأكيد التغيير'));
      }
    }

    if (isPasswordChanged) {
      const { error: pwdError } = await supabase.auth.updateUser({
        password: newPassword.trim(),
        current_password: currentPassword.trim()
      });

      if (pwdError) {
        let errorMsg = pwdError.message;
        if (pwdError.message.includes('Password should be')) {
          errorMsg = t('profile.errors.passwordLength', 'كلمة المرور يجب أن تكون 6 أحرف على الأقل');
        } else if (
          pwdError.message.includes('Current password') ||
          pwdError.message.includes('invalid') ||
          pwdError.message.includes('incorrect')
        ) {
          errorMsg = t('profile.errors.invalidCurrentPassword', 'كلمة المرور الحالية غير صحيحة');
        }
        throw new Error(errorMsg);
      }
    }

    if (isEmailChanged) {
      const { error: emailError } = await supabase.auth.updateUser({
        email: email.trim()
      });

      if (emailError) {
        let errorMsg = emailError.message;
        if (emailError.message.includes('already registered') || emailError.message.includes('already exists')) {
          errorMsg = t('profile.errors.emailAlreadyExists', 'هذا البريد الإلكتروني مسجل بالفعل لمستخدم آخر');
        }
        throw new Error(errorMsg);
      }
    }

    if (name || phone !== undefined || gender !== undefined) {
      await supabase.auth.updateUser({
        data: {
          ...(name && { full_name: name, name: name }),
          ...(phone !== undefined && { phone: phone }),
          ...(gender !== undefined && { gender: gender })
        }
      });
    }

    const profileUpdateData = {
      updated_at: new Date().toISOString()
    };
    
    if (name) {
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .maybeSingle();

      let currentFullNameObj = {};
      if (existingProfile?.full_name) {
        if (typeof existingProfile.full_name === 'object' && existingProfile.full_name !== null) {
          currentFullNameObj = { ...existingProfile.full_name };
        } else if (typeof existingProfile.full_name === 'string') {
          try {
            currentFullNameObj = JSON.parse(existingProfile.full_name);
          } catch (e) {
            currentFullNameObj = { ar: existingProfile.full_name };
          }
        }
      }

      const langKey = currentLanguage.startsWith('ar') ? 'ar' : currentLanguage;
      currentFullNameObj[langKey] = name.trim();
      profileUpdateData.full_name = currentFullNameObj;
    }

    if (phone !== undefined) profileUpdateData.phone = phone;
    if (gender !== undefined) profileUpdateData.gender = gender;
    if (isEmailChanged) profileUpdateData.email = email.trim();

    const { error: profileError } = await supabase
      .from('profiles')
      .update(profileUpdateData)
      .eq('id', user.id);

    if (profileError) {
      console.error('Error updating profiles table:', profileError);
      throw new Error(t('profile.errors.generalSaveError', 'حدث خطأ أثناء حفظ التغييرات في قاعدة البيانات'));
    }

    if (name) setCurrentUserName(name);
    if (isEmailChanged) setCurrentUserEmail(email);
    if (phone !== undefined) setCurrentUserPhone(phone);
    if (gender !== undefined) setCurrentUserGender(gender);

    const successMsg = isEmailChanged
      ? t('profile.successEmailPending', 'تم تحديث البيانات، وتم إرسال رابط تأكيد للبريد الجديد')
      : t('profile.successUpdate', 'تم تحديث البيانات بنجاح');

    showToastMessage(successMsg, 'success');
  };
  
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) setShowNotifMenu(false);
      if (profileRef.current && !profileRef.current.contains(event.target)) setShowProfileMenu(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formattedNotifications = useMemo(() => {
    if (!Array.isArray(rawNotifications)) return [];
    return rawNotifications.map((item) => ({
      ...item,
      title: formatText(item?.title),
      message: formatText(item?.message),
      category: item?.notification_type || 'info'
    }));
  }, [rawNotifications, formatText]);

  const handleNotificationClick = async (notif) => {
    if (!notif?.is_read && notif?.id && typeof markAsRead === 'function') {
      await markAsRead(notif.id);
    }
    
    if (notif?.action_url) {
      navigate(notif.action_url);
    }
    setShowNotifMenu(false);
  };

  const handleClearAll = async () => {
    if (typeof markAllAsRead === 'function') {
      await markAllAsRead();
    }
    setShowNotifMenu(false);
  };

  const formatTime = useCallback((dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat(resolveLocale(currentLanguage), {
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  }, [currentLanguage]);

  const handleToggleSidebar = () => {
    setShowNotifMenu(false);
    setShowProfileMenu(false);
    if (typeof setSidebarOpen === 'function') {
      setSidebarOpen(!sidebarOpen);
    }
  };

  return (
    <header 
      className="sticky top-0 z-50 min-h-[56px] px-3.5 py-2.5 bg-[var(--surface-card)] border-b border-[var(--border-card)] flex items-center justify-between gap-2.5 shadow-xl w-full transition-all" 
      dir={activeRtl ? 'rtl' : 'ltr'}
    >
      {/* القسم الأيمن: زر القائمة واسم الأكاديمية */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <button
          type="button"
          onClick={handleToggleSidebar}
          className="p-2 rounded-xl bg-[var(--surface-input)] hover:bg-[var(--border-hover)] border border-[var(--border-input)] text-[var(--emerald-text)] transition-all shrink-0 active:scale-95 shadow-sm cursor-pointer"
          title={t('header.toggleSidebar', 'القائمة الجانبية')}
        >
          <Menu size={18} />
        </button>

        <div className="flex flex-col min-w-0 flex-1">
          <span className="m-0 text-xs sm:text-sm font-extrabold text-[var(--text-main)] truncate leading-tight select-none">
            {academyName}
          </span>
          <span className="text-[10px] text-[var(--text-sub)] font-medium hidden sm:flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-[var(--emerald-text)] shadow-[0_0_6px_var(--emerald-text)]' : 'bg-[var(--error)]'}`} />
            {isOnline ? t('header.onlineSync', 'متصل بالمزامنة') : t('header.offline', 'غير متصل')}
          </span>
        </div>
      </div>

      {/* القسم الأيسر: الإشعارات والبروفايل */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        
        {/* زر قائمة الإشعارات */}
        <div ref={notifRef}>
          <NotificationMenu
            notifications={formattedNotifications}
            loadingNotifs={loadingNotifs}
            unreadCount={unreadCount}
            showMenu={showNotifMenu}
            onToggle={() => {
              setShowNotifMenu(!showNotifMenu);
              setShowProfileMenu(false);
            }}
            onNotificationClick={handleNotificationClick}
            onMarkAllAsRead={markAllAsRead}
            onClearAll={handleClearAll}
            formatTime={formatTime}
            activeRtl={activeRtl}
          />
        </div>

        {/* زر قائمة البروفايل */}
        <div ref={profileRef}>
          <ProfileMenu
            showMenu={showProfileMenu}
            onToggle={() => {
              setShowProfileMenu(!showProfileMenu);
              setShowNotifMenu(false);
            }}
            userName={currentUserName || activeAcademy?.owner_name || academyName}
            userEmail={currentUserEmail}
            userRole={currentUserRole}
            onLogout={handleLogout}
            onEditProfile={() => setShowEditProfileModal(true)}
            activeRtl={activeRtl}
          />
        </div>

      </div>

      <EditProfileModal
        isOpen={showEditProfileModal}
        onClose={() => setShowEditProfileModal(false)}
        currentUser={{
          name: currentUserName || activeAcademy?.owner_name || academyName || '',
          email: currentUserEmail || '',
          phone: currentUserPhone || '',
          gender: currentUserGender || ''
        }}
        onSave={handleSaveProfile}
        activeRtl={activeRtl}
      />

      {toast.show && typeof window !== 'undefined' && createPortal(
        <div 
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-[99999] flex items-center gap-3 px-5 py-3 max-w-[92vw] sm:max-w-md rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] border backdrop-blur-xl transition-all duration-300 ${
            toast.type === 'error'
              ? 'bg-[var(--surface-card)] border-[var(--error)] text-[var(--text-main)]'
              : 'bg-[var(--surface-card)] border-[var(--emerald-text)] text-[var(--text-main)]'
          }`}
          style={{ direction: activeRtl ? 'rtl' : 'ltr' }}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-[var(--error)] shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-[var(--emerald-text)] shrink-0" />
          )}
          <span className="text-xs sm:text-sm font-semibold text-right leading-snug break-words flex-1">{toast.message}</span>
        </div>,
        document.body
      )}
    </header>
  );
}
