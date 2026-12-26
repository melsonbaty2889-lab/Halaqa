/* src/context/AcademyContext.jsx */
import React, { createContext, useContext, useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { ROLES, sanitizeRole, isSuperAdmin } from '@/constants/roles';

const AcademyContext = createContext(null);

const OFFLINE_ROLE_KEY = 'cached_user_role';
const OFFLINE_PROFILE_KEY = 'cached_profile_summary';

const isOfflineError = (err) => {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  const msg = String(err?.message || err || '').toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed') ||
    msg.includes('err_internet_disconnected')
  );
};

const readCachedRole = () => {
  if (typeof window === 'undefined') return null;
  try {
    return sanitizeRole(localStorage.getItem(OFFLINE_ROLE_KEY));
  } catch {
    return null;
  }
};

const writeCachedRole = (role) => {
  if (typeof window === 'undefined') return;
  try {
    const clean = sanitizeRole(role);
    if (clean) localStorage.setItem(OFFLINE_ROLE_KEY, clean);
    else localStorage.removeItem(OFFLINE_ROLE_KEY);
  } catch {
    // Ignored
  }
};

const readCachedProfile = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(OFFLINE_PROFILE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeCachedProfile = (prof) => {
  if (typeof window === 'undefined') return;
  try {
    if (!prof) return;
    localStorage.setItem(
      OFFLINE_PROFILE_KEY,
      JSON.stringify({
        id: prof.id,
        role: prof.role,
        academy_id: prof.academy_id,
        full_name: prof.full_name,
        email: prof.email,
      })
    );
  } catch {
    // Ignored
  }
};

const hasAuthCallbackParams = () => {
  if (typeof window === 'undefined') return false;
  const search = window.location.search || '';
  const hash = window.location.hash || '';
  return (
    search.includes('code=') ||
    search.includes('token_hash=') ||
    search.includes('type=') ||
    hash.includes('access_token=') ||
    hash.includes('refresh_token=') ||
    hash.includes('type=')
  );
};

const extractAcademyName = (nameData, lang = 'ar') => {
  if (!nameData) return '';

  let parsed = nameData;
  if (typeof nameData === 'string') {
    try {
      parsed = JSON.parse(nameData);
    } catch {
      return nameData;
    }
  }

  if (typeof parsed === 'object' && parsed !== null) {
    return (
      parsed[lang] ||
      parsed.ar ||
      parsed.en ||
      parsed.tr ||
      parsed.fr ||
      parsed.ur ||
      parsed.id ||
      Object.values(parsed).find((val) => typeof val === 'string' && val.trim() !== '') ||
      ''
    );
  }

  return String(nameData);
};

async function ensureTeacherRecordExists(currentUser, activeProfile, academyId) {
  if (!currentUser?.id || !academyId) return;

  try {
    const { data: existingTeacher, error: findError } = await supabase
      .from('teachers')
      .select('id')
      .eq('academy_id', academyId)
      .or(`user_id.eq.${currentUser.id},id.eq.${currentUser.id}`)
      .limit(1)
      .maybeSingle();

    if (findError) {
      console.error('⚠️ خطأ أثناء فحص سجل المعلم:', findError);
      return;
    }

    let teacherId = existingTeacher?.id || null;

    if (!teacherId) {
      const teacherName =
        activeProfile?.full_name ||
        currentUser?.user_metadata?.full_name ||
        currentUser?.email?.split('@')[0] ||
        'معلم';

      const { data: insertedTeacher, error: insertError } = await supabase
        .from('teachers')
        .insert({
          id: currentUser.id,
          user_id: currentUser.id,
          academy_id: academyId,
          name: teacherName,
          email: activeProfile?.email || currentUser?.email || null,
          phone: activeProfile?.phone || null,
          experience_years: 0,
          is_active: true,
          is_teaching: true,
          is_archived: false,
        })
        .select('id')
        .maybeSingle();

      if (insertError) {
        console.error('⚠️ تعذر إنشاء سجل المعلم تلقائياً:', insertError);
        return;
      }

      teacherId = insertedTeacher?.id || currentUser.id;
    }

    const { data: existingLink, error: linkFindError } = await supabase
      .from('academy_teachers')
      .select('id')
      .eq('academy_id', academyId)
      .eq('teacher_id', teacherId)
      .limit(1)
      .maybeSingle();

    if (linkFindError) {
      console.error('⚠️ خطأ أثناء فحص ربط أكاديمية المعلم:', linkFindError);
      return;
    }

    if (!existingLink) {
      const { error: linkInsertError } = await supabase
        .from('academy_teachers')
        .insert({
          academy_id: academyId,
          teacher_id: teacherId,
          is_active: true,
        });

      if (linkInsertError) {
        console.error('⚠️ تعذر ربط المعلم بجدول academy_teachers:', linkInsertError);
      }
    }
  } catch (err) {
    console.error('⚠️ خطأ غير متوقع أثناء مزامنة سجل المعلم:', err);
  }
}

export const AcademyProvider = ({ children }) => {
  const { i18n } = useTranslation();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(() => readCachedProfile());

  const cachedAcademyId =
    typeof window !== 'undefined'
      ? localStorage.getItem('active_academy_id') || localStorage.getItem('academy_id') || null
      : null;

  const [academy, setAcademy] = useState(() => (cachedAcademyId ? { id: cachedAcademyId } : null));
  const [academiesList, setAcademiesList] = useState([]);
  const [userRole, setUserRole] = useState(() => readCachedRole());
  const [appState, setAppState] = useState('LOADING');
  const [isImpersonatingAcademy, setIsImpersonatingAcademy] = useState(false);

  const isMounted = useRef(true);
  const isFetchingRef = useRef(false);
  const pendingUserRef = useRef(null);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const updateAcademyState = useCallback(
    (newAcademyData) => {
      if (!isMounted.current) return;

      setAcademy((prev) => {
        const updated = prev ? { ...prev, ...newAcademyData } : newAcademyData;
        if (updated?.id && typeof window !== 'undefined') {
          localStorage.setItem('active_academy_id', updated.id);
          localStorage.setItem('academy_id', updated.id);
        }
        return updated;
      });

      setAcademiesList((prevList) =>
        prevList.map((item) => {
          if (newAcademyData?.id && item.id === newAcademyData.id) {
            return { ...item, ...newAcademyData };
          }
          if (!newAcademyData?.id && academy?.id && item.id === academy.id) {
            return { ...item, ...newAcademyData };
          }
          return item;
        })
      );
    },
    [academy?.id]
  );

  const getAcademyName = useCallback(
    (targetAcademy = academy) => {
      if (!targetAcademy) return '';
      const currentLang = i18n?.language || 'ar';
      return extractAcademyName(targetAcademy.name || targetAcademy.title, currentLang);
    },
    [academy, i18n?.language]
  );

  const clearAuthState = useCallback((preserveOfflineCache = false) => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('current_academy_slug');
      localStorage.removeItem('active_academy_id');
      localStorage.removeItem('academy_id');
      localStorage.removeItem('pending_role_selection');
      if (!preserveOfflineCache) {
        localStorage.removeItem(OFFLINE_ROLE_KEY);
        localStorage.removeItem(OFFLINE_PROFILE_KEY);
      }
      try {
        Object.keys(localStorage).forEach((key) => {
          if (key === 'smart_halaqa_tab' || key.startsWith('smart_halaqa_tab:')) {
            localStorage.removeItem(key);
          }
        });
      } catch {
        // Ignored
      }
      if (window.location.pathname !== '/') {
        try {
          window.history.replaceState({}, '', '/');
        } catch {
          // Ignored
        }
      }
      sessionStorage.clear();
    }
    if (isMounted.current) {
      setUser(null);
      if (!preserveOfflineCache) {
        setProfile(null);
        setUserRole(null);
      }
      setAcademy(null);
      setAcademiesList([]);
      setIsImpersonatingAcademy(false);
      setAppState('UNAUTHENTICATED');
    }
  }, []);

  const fetchUserStatus = useCallback(
    async (currentUser) => {
      if (!currentUser) {
        if (!hasAuthCallbackParams()) {
          const offlineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
          const cachedRole = readCachedRole();
          if (offlineNow && cachedRole) {
            if (isMounted.current) {
              setUserRole(cachedRole);
              setAppState(isSuperAdmin(cachedRole) ? 'SUPER_ADMIN' : 'FULLY_ACTIVE');
            }
            return;
          }
          clearAuthState(!offlineNow);
        }
        return;
      }

      if (isFetchingRef.current) {
        pendingUserRef.current = currentUser;
        return;
      }
      isFetchingRef.current = true;

      try {
        if (isMounted.current) setUser(currentUser);

        const { data: activeProfile, error: profError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', currentUser.id)
          .maybeSingle();

        const metaRole = sanitizeRole(currentUser?.user_metadata?.role);

        if (profError || !activeProfile) {
          console.error('🚨 تعذر جلب البروفايل:', profError);

          if (isOfflineError(profError)) {
            const cachedProfile = readCachedProfile();
            const cachedRole = readCachedRole() || metaRole;
            if (cachedRole) {
              if (isMounted.current) {
                if (cachedProfile) setProfile(cachedProfile);
                setUserRole(cachedRole);
                setAppState(isSuperAdmin(cachedRole) ? 'SUPER_ADMIN' : 'FULLY_ACTIVE');
              }
              return;
            }
          }

          if (metaRole && isSuperAdmin(metaRole)) {
            if (typeof window !== 'undefined') {
              localStorage.removeItem('pending_role_selection');
              localStorage.removeItem('active_academy_id');
              localStorage.removeItem('academy_id');
            }
            writeCachedRole(ROLES.SUPER_ADMIN);
            if (isMounted.current) {
              setUserRole(ROLES.SUPER_ADMIN);
              setAcademy(null);
              setIsImpersonatingAcademy(false);
              setAppState('SUPER_ADMIN');
            }
            return;
          }
          if (isMounted.current) {
            setUserRole(metaRole || readCachedRole() || null);
            setAppState('ROLE_SELECTION');
          }
          return;
        }

        const sanitizedProfileRole = sanitizeRole(activeProfile.role) || metaRole;
        writeCachedProfile(activeProfile);
        if (sanitizedProfileRole) writeCachedRole(sanitizedProfileRole);

        if (isSuperAdmin(sanitizedProfileRole)) {
          if (typeof window !== 'undefined') {
            localStorage.removeItem('pending_role_selection');
            localStorage.removeItem('active_academy_id');
            localStorage.removeItem('academy_id');
          }
          if (isMounted.current) {
            setProfile(activeProfile);
            setUserRole(ROLES.SUPER_ADMIN);
            setAcademy(null);
            setAcademiesList([]);
            setIsImpersonatingAcademy(false);
            setAppState('SUPER_ADMIN');
          }
          return;
        }

        if (isMounted.current) {
          setProfile(activeProfile);
          setUserRole(sanitizedProfileRole || null);
        }

        if (!sanitizedProfileRole) {
          if (isMounted.current) setAppState('ROLE_SELECTION');
          return;
        }

        const isRoleConfirmedByUser = currentUser?.user_metadata?.role_selected === true;
        if (!isRoleConfirmedByUser) {
          if (isMounted.current) setAppState('ROLE_SELECTION');
          return;
        }

        let targetAcademy = null;
        const detectedRole = sanitizedProfileRole;

        if (activeProfile.academy_id) {
          const { data: profileAcademy } = await supabase
            .from('academies')
            .select('*')
            .eq('id', activeProfile.academy_id)
            .maybeSingle();

          if (profileAcademy) targetAcademy = profileAcademy;
        }

        if (!targetAcademy && detectedRole === ROLES.ADMIN) {
          const { data: ownedAcademies } = await supabase
            .from('academies')
            .select('*')
            .eq('owner_id', currentUser.id)
            .limit(1);

          if (ownedAcademies && ownedAcademies.length > 0) {
            targetAcademy = ownedAcademies[0];

            if (targetAcademy?.id && !activeProfile.academy_id) {
              await supabase
                .from('profiles')
                .update({ academy_id: targetAcademy.id })
                .eq('id', currentUser.id);

              activeProfile.academy_id = targetAcademy.id;
              writeCachedProfile(activeProfile);
              if (isMounted.current) setProfile({ ...activeProfile });
            }
          }
        }

        if (targetAcademy?.id && detectedRole === ROLES.TEACHER) {
          await ensureTeacherRecordExists(currentUser, activeProfile, targetAcademy.id);
        }

        if (isMounted.current) {
          setUserRole(detectedRole);

          if (targetAcademy) {
            setAcademy(targetAcademy);
            setAcademiesList([targetAcademy]);

            if (typeof window !== 'undefined') {
              localStorage.setItem('active_academy_id', targetAcademy.id);
              localStorage.setItem('academy_id', targetAcademy.id);
              if (targetAcademy.slug) {
                localStorage.setItem('current_academy_slug', targetAcademy.slug);
              }
            }

            setAppState('FULLY_ACTIVE');
          } else {
            setAcademy(null);
            setAcademiesList([]);
            if (typeof window !== 'undefined') {
              localStorage.removeItem('active_academy_id');
              localStorage.removeItem('academy_id');
            }

            if (detectedRole === ROLES.ADMIN) {
              setAppState('NO_ACADEMY');
            } else {
              setAppState('JOIN_ACADEMY');
            }
          }
        }
      } catch (e) {
        console.error('🚨 خطأ أثناء معالجة الصلاحيات:', e);
        if (isOfflineError(e)) {
          const cachedRole = readCachedRole();
          if (isMounted.current && cachedRole) {
            setUserRole(cachedRole);
            setAppState(isSuperAdmin(cachedRole) ? 'SUPER_ADMIN' : 'FULLY_ACTIVE');
            return;
          }
        }
        if (!hasAuthCallbackParams()) {
          clearAuthState(true);
        }
      } finally {
        isFetchingRef.current = false;
        const queuedUser = pendingUserRef.current;
        pendingUserRef.current = null;
        if (queuedUser && queuedUser.id === currentUser?.id) {
          fetchUserStatus(queuedUser);
        }
      }
    },
    [clearAuthState]
  );

  const refreshStatus = useCallback(async () => {
    try {
      const { data } = await supabase.auth.getUser();
      await fetchUserStatus(data?.user || null);
    } catch (err) {
      console.error('🚨 خطأ أثناء تحديث الحالة:', err);
      if (isOfflineError(err)) {
        const cachedRole = readCachedRole();
        if (isMounted.current && cachedRole) {
          setUserRole(cachedRole);
          setAppState(isSuperAdmin(cachedRole) ? 'SUPER_ADMIN' : 'FULLY_ACTIVE');
          return;
        }
      }
      if (!hasAuthCallbackParams()) {
        clearAuthState(true);
      }
    }
  }, [fetchUserStatus, clearAuthState]);

  useEffect(() => {
    let isSubscribed = true;

    async function initAuth() {
      try {
        const { data } = await supabase.auth.getSession();
        if (!isSubscribed) return;

        const initUser = data?.session?.user;
        if (initUser && Array.isArray(initUser.identities) && initUser.identities.length === 0) {
          await supabase.auth.signOut();
          clearAuthState(false);
          return;
        }

        if (initUser) {
          await fetchUserStatus(initUser);
        } else if (!hasAuthCallbackParams()) {
          const offlineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
          const cachedRole = readCachedRole();
          if (offlineNow && cachedRole) {
            if (isMounted.current) {
              setUserRole(cachedRole);
              setAppState(isSuperAdmin(cachedRole) ? 'SUPER_ADMIN' : 'FULLY_ACTIVE');
            }
            return;
          }
          clearAuthState(!offlineNow);
        }
      } catch (err) {
        console.error('🚨 خطأ إقلاع المصادقة:', err);
        if (isSubscribed && !hasAuthCallbackParams()) {
          if (isOfflineError(err)) {
            const cachedRole = readCachedRole();
            if (cachedRole) {
              setUserRole(cachedRole);
              setAppState(isSuperAdmin(cachedRole) ? 'SUPER_ADMIN' : 'FULLY_ACTIVE');
              return;
            }
          }
          clearAuthState(true);
        }
      }
    }

    initAuth();

    let authListener = null;
    if (supabase?.auth && typeof supabase.auth.onAuthStateChange === 'function') {
      const res = supabase.auth.onAuthStateChange(async (event, session) => {
        if (event === 'INITIAL_SESSION' && !session?.user && hasAuthCallbackParams()) {
          return;
        }

        const currentUser = session?.user;
        const isExistingUserFromSignUp =
          currentUser &&
          Array.isArray(currentUser.identities) &&
          currentUser.identities.length === 0;

        if (isExistingUserFromSignUp) {
          await supabase.auth.signOut();
          if (isSubscribed) {
            clearAuthState(false);
          }
          return;
        }

        if (isSubscribed) {
          if (currentUser) {
            fetchUserStatus(currentUser);
          } else if (event === 'SIGNED_OUT') {
            clearAuthState(false);
          } else if (!hasAuthCallbackParams()) {
            const offlineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
            const cachedRole = readCachedRole();
            if (offlineNow && cachedRole) {
              setUserRole(cachedRole);
              setAppState(isSuperAdmin(cachedRole) ? 'SUPER_ADMIN' : 'FULLY_ACTIVE');
            } else {
              clearAuthState(true);
            }
          }
        }
      });
      authListener = res?.data?.subscription || res?.subscription || null;
    }

    const safetyTimer = setTimeout(() => {
      if (isMounted.current && !hasAuthCallbackParams()) {
        setAppState((prev) => {
          if (prev !== 'LOADING') return prev;
          const offlineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
          const cachedRole = readCachedRole();
          if (offlineNow && cachedRole) {
            return isSuperAdmin(cachedRole) ? 'SUPER_ADMIN' : 'FULLY_ACTIVE';
          }
          return 'UNAUTHENTICATED';
        });
      }
    }, 4500);

    return () => {
      isSubscribed = false;
      clearTimeout(safetyTimer);
      if (authListener && typeof authListener.unsubscribe === 'function') {
        authListener.unsubscribe();
      }
    };
  }, [fetchUserStatus, clearAuthState]);

  useEffect(() => {
    if (!user?.id || !supabase || typeof supabase.channel !== 'function') return;

    let channel = null;
    try {
      channel = supabase
        .channel(`profile_changes_${user.id}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'profiles',
            filter: `id=eq.${user.id}`,
          },
          () => {
            refreshStatus();
          }
        )
        .subscribe();
    } catch (err) {
      console.error('🚨 خطأ الاشتراك اللحظي:', err);
    }

    return () => {
      if (channel && typeof supabase.removeChannel === 'function') {
        supabase.removeChannel(channel);
      }
    };
  }, [user?.id, refreshStatus]);

  const logout = async () => {
    try {
      clearAuthState(false);
      await supabase.auth.signOut();
    } catch (error) {
      console.error('🚨 خطأ أثناء تسجيل الخروج:', error);
    }
  };

  const isPlatformSuperAdmin = isSuperAdmin(sanitizeRole(userRole || profile?.role));
  const resolvedAcademyId = isPlatformSuperAdmin
    ? (isImpersonatingAcademy ? academy?.id || null : null)
    : (academy?.id || profile?.academy_id || cachedAcademyId || null);

  const handleSetAcademy = useCallback(
    (newAcademy) => {
      if (typeof window !== 'undefined') {
        if (newAcademy?.id) {
          localStorage.setItem('active_academy_id', newAcademy.id);
          localStorage.setItem('academy_id', newAcademy.id);
          if (newAcademy.slug) {
            localStorage.setItem('current_academy_slug', newAcademy.slug);
          }
        } else if (newAcademy === null) {
          localStorage.removeItem('active_academy_id');
          localStorage.removeItem('academy_id');
          localStorage.removeItem('current_academy_slug');
        }
      }
      setAcademy(newAcademy);
      if (isPlatformSuperAdmin) {
        setIsImpersonatingAcademy(Boolean(newAcademy?.id));
      }
    },
    [isPlatformSuperAdmin]
  );

  const contextValue = useMemo(
    () => ({
      user,
      profile,
      academy,
      academiesList,
      userRole,
      appState,
      isImpersonatingAcademy,
      academyId: resolvedAcademyId,
      academyid: resolvedAcademyId,
      activeAcademyId: resolvedAcademyId,
      setAcademy: handleSetAcademy,
      updateAcademyState,
      getAcademyName,
      logout,
      refreshStatus,
    }),
    [
      user,
      profile,
      academy,
      academiesList,
      userRole,
      appState,
      isImpersonatingAcademy,
      resolvedAcademyId,
      handleSetAcademy,
      updateAcademyState,
      getAcademyName,
      logout,
      refreshStatus,
    ]
  );

  return <AcademyContext.Provider value={contextValue}>{children}</AcademyContext.Provider>;
};

export const useAcademy = () => {
  const context = useContext(AcademyContext);
  const fallbackId =
    typeof window !== 'undefined'
      ? localStorage.getItem('active_academy_id') || localStorage.getItem('academy_id') || null
      : null;

  if (!context) {
    return {
      user: null,
      profile: null,
      academy: fallbackId ? { id: fallbackId } : null,
      academiesList: [],
      userRole: null,
      appState: 'LOADING',
      isImpersonatingAcademy: false,
      academyId: fallbackId,
      academyid: fallbackId,
      activeAcademyId: fallbackId,
      setAcademy: () => {},
      updateAcademyState: () => {},
      getAcademyName: () => '',
      logout: async () => {},
      refreshStatus: async () => {},
    };
  }
  return context;
};
