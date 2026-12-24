// src/components/Sidebar/BottomNav.jsx
import React, { useCallback, useMemo } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  Sparkles,
  Award,
  Menu
} from 'lucide-react';
import { colors as C } from '@/theme/colors';
import { ROLES, sanitizeRole, isAdmin, isSuperAdmin } from '@/constants/roles';

const BottomNav = ({ userPlan, userRole, isTrial: isTrialProp, setActiveTab, setSidebarOpen }) => {
  const { t, i18n } = useTranslation();
  const { slug } = useParams();
  const isRtl = i18n.dir ? i18n.dir() === 'rtl' : true;

  const safeT = useCallback((key, fallback) => {
    if (typeof t === 'function') {
      return t(key, { defaultValue: fallback || key });
    }
    return fallback || key;
  }, [t]);

  const cleanRole = sanitizeRole(userRole) || ROLES.STUDENT;
  const isAdminOrStaff =
    isAdmin(cleanRole) ||
    isSuperAdmin(cleanRole) ||
    cleanRole === ROLES.MANAGER ||
    cleanRole === ROLES.TEACHER;
  const isStudent = cleanRole === ROLES.STUDENT;
  const isParent = cleanRole === ROLES.PARENT;

  const isTrial = Boolean(isTrialProp) || userPlan === 'trial' || userPlan === 'تجريبي';

  const getPath = useCallback((tabId) => {
    const cleanTab = String(tabId || '').replace(/^\/+/, '');
    if (slug) {
      return `/${slug}/${cleanTab}`;
    }
    return `/${cleanTab}`;
  }, [slug]);

  const navItems = useMemo(() => {
    if (isAdminOrStaff) {
      const items = [
        {
          id: 'dashboard',
          label: safeT('bottomNav.home', 'الرئيسية'),
          icon: LayoutDashboard,
          path: getPath('dashboard')
        },
        {
          id: 'students',
          label: safeT('bottomNav.students', 'الطلاب'),
          icon: Users,
          path: getPath('students')
        },
        {
          id: 'halaqas',
          label: safeT('bottomNav.halaqat', 'الحلقات'),
          icon: BookOpen,
          path: getPath('halaqas')
        }
      ];

      if (isTrial && (isAdmin(cleanRole) || isSuperAdmin(cleanRole))) {
        items.push({
          id: 'upgrade',
          label: safeT('bottomNav.upgrade', 'الترقية'),
          icon: Sparkles,
          path: getPath('upgrade')
        });
      }

      items.push({
        id: 'more',
        label: safeT('bottomNav.more', 'المزيد'),
        icon: Menu,
        path: 'more'
      });

      return items;
    }

    if (isStudent) {
      return [
        {
          id: 'interactive_quran',
          label: safeT('bottomNav.quran', 'المصحف'),
          icon: BookOpen,
          path: getPath('interactive_quran')
        },
        {
          id: 'curriculum',
          label: safeT('bottomNav.curriculum', 'المنهج'),
          icon: LayoutDashboard,
          path: getPath('curriculum')
        },
        {
          id: 'badges',
          label: safeT('bottomNav.badges', 'الأوسمة'),
          icon: Award,
          path: getPath('badges')
        },
        {
          id: 'more',
          label: safeT('bottomNav.more', 'المزيد'),
          icon: Menu,
          path: 'more'
        }
      ];
    }

    if (isParent) {
      return [
        {
          id: 'parents',
          label: safeT('bottomNav.myChildren', 'أبنائي'),
          icon: Users,
          path: getPath('parents')
        },
        {
          id: 'curriculum',
          label: safeT('bottomNav.curriculum', 'المنهج'),
          icon: BookOpen,
          path: getPath('curriculum')
        },
        {
          id: 'badges',
          label: safeT('bottomNav.badges', 'الأوسمة'),
          icon: Award,
          path: getPath('badges')
        },
        {
          id: 'more',
          label: safeT('bottomNav.more', 'المزيد'),
          icon: Menu,
          path: 'more'
        }
      ];
    }

    return [
      {
        id: 'interactive_quran',
        label: safeT('bottomNav.quran', 'المصحف'),
        icon: BookOpen,
        path: getPath('interactive_quran')
      },
      {
        id: 'more',
        label: safeT('bottomNav.more', 'المزيد'),
        icon: Menu,
        path: 'more'
      }
    ];
  }, [safeT, getPath, isAdminOrStaff, isStudent, isParent, isTrial, cleanRole]);

  const handleItemClick = (e, item) => {
    if (item.id === 'more') {
      e.preventDefault();
      if (typeof setSidebarOpen === 'function') {
        setSidebarOpen(true);
      }
      return;
    }

    if (typeof setActiveTab === 'function') {
      setActiveTab(item.id);
    }
  };

  return (
    <nav
      aria-label={safeT('bottomNav.accessibilityLabel', 'شريط التنقل السفلي')}
      className="md:hidden fixed bottom-0 inset-x-0 z-40 px-2 py-1 backdrop-blur-md transition-colors duration-200"
      dir={isRtl ? 'rtl' : 'ltr'}
      style={{
        backgroundColor: C.dark?.card || 'var(--color-surface-card)',
        borderColor: C.dark?.cardBorder || 'var(--color-border-card)',
        borderTopWidth: '1px',
        borderTopStyle: 'solid',
        paddingBottom: 'calc(4px + env(safe-area-inset-bottom, 0px))'
      }}
    >
      <div className="flex items-center justify-around max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;

          if (item.id === 'more') {
            return (
              <button
                key={item.id}
                type="button"
                onClick={(e) => handleItemClick(e, item)}
                aria-label={item.label}
                className="flex flex-col items-center justify-center w-full py-1.5 text-xs transition-colors duration-200 border-0 bg-transparent cursor-pointer"
                style={{
                  minHeight: '44px',
                  color: C.text?.muted || 'var(--color-text-muted)'
                }}
              >
                <Icon className="w-5 h-5 mb-1 shrink-0" />
                <span className="text-[11px] leading-tight truncate">{item.label}</span>
              </button>
            );
          }

          return (
            <NavLink
              key={item.id}
              to={item.path}
              onClick={(e) => handleItemClick(e, item)}
              aria-label={item.label}
              className="flex flex-col items-center justify-center w-full py-1.5 text-xs transition-colors duration-200"
              style={({ isActive }) => ({
                minHeight: '44px',
                color: isActive ? (C.emerald?.light || 'var(--emerald-light)') : (C.text?.muted || 'var(--color-text-muted)'),
                fontWeight: isActive ? '700' : '500'
              })}
            >
              <Icon className="w-5 h-5 mb-1 shrink-0" />
              <span className="text-[11px] leading-tight truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
