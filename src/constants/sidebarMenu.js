// src/constants/sidebarMenu.js
import { 
  BarChart3, 
  GraduationCap, 
  CheckCircle2, 
  BookOpen, 
  Award, 
  CreditCard, 
  SlidersHorizontal, 
  Send, 
  BookMarked,
  Library,
  HeartHandshake,
  Users,
  Flame,
  ShieldCheck,
  FolderOpen,
  FileBarChart,
  Gift
} from "lucide-react";
import { ROLES, sanitizeRole, isSuperAdmin } from "@/constants/roles";

export const getMenuSections = (t, userRole = ROLES.ADMIN) => {
  const safeT = (key, fallback) => {
    if (typeof t === 'function') {
      const res = t(key, { defaultValue: fallback });
      const rawKey = key.split('.').pop();
      if (!res || res === key || res === rawKey) {
        return fallback;
      }
      return res;
    }
    return fallback || key;
  };

  const cleanRole = sanitizeRole(userRole) || ROLES.ADMIN;

  const sections = [
    {
      id: 'main-operations',
      title: safeT('menu.sections.main_operations', 'العمليات والتشغيل اليومي'),
      items: [
        { 
          id: 'dashboard', 
          label: safeT('menu.items.dashboard', 'لوحة التحكم'), 
          icon: BarChart3, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER, ROLES.STUDENT, ROLES.PARENT] 
        },
        { 
          id: 'attendance', 
          label: safeT('menu.items.attendance', 'التسميع والحضور'), 
          icon: CheckCircle2, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER, ROLES.STUDENT, ROLES.PARENT] 
        },
        { 
          id: 'interactive_quran', 
          label: safeT('menu.items.interactive_quran', 'المصحف'), 
          icon: BookMarked, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER, ROLES.STUDENT, ROLES.PARENT] 
        },
        { 
          id: 'communication', 
          label: safeT('menu.items.communication', 'مركز التواصل والإشعارات'), 
          icon: Send, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER, ROLES.STUDENT, ROLES.PARENT] 
        }
      ]
    },
    {
      id: 'halaqas-people',
      title: safeT('menu.sections.academic_people', 'الشؤون الأكاديمية والأفراد'),
      items: [
        { 
          id: 'halaqas', 
          label: safeT('menu.items.halaqas', 'إدارة الحلقات والفصول'), 
          icon: BookOpen, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER] 
        },
        { 
          id: 'students', 
          label: safeT('menu.items.students', 'شؤون الطلاب'), 
          icon: GraduationCap, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER] 
        },
        { 
          id: 'parents', 
          label: safeT('menu.items.parents', 'سجلات أولياء الأمور'), 
          icon: HeartHandshake, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER] 
        },
        { 
          id: 'teachers', 
          label: safeT('menu.items.teachers', 'الكادر التعليمي والإداري'), 
          icon: Users, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN] 
        }
      ]
    },
    {
      id: 'curriculum-progress',
      title: safeT('menu.sections.curriculum_development', 'المناهج والتطوير التعليمي'),
      items: [
        { 
          id: 'curricula', 
          label: safeT('menu.items.curricula', 'المناهج والخطط الدراسية'), 
          icon: Library, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER, ROLES.STUDENT, ROLES.PARENT] 
        },
        { 
          id: 'exams', 
          label: safeT('menu.items.exams', 'الاختبارات والشهادات'), 
          icon: Award, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER, ROLES.STUDENT, ROLES.PARENT] 
        },
        { 
          id: 'gamification', 
          label: safeT('menu.items.gamification', 'نظام التحفيز والأوسمة'), 
          icon: Flame, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER, ROLES.STUDENT, ROLES.PARENT] 
        },
        { 
          id: 'documents', 
          label: safeT('menu.items.documents', 'المكتبة والمستندات'), 
          icon: FolderOpen, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER, ROLES.STUDENT, ROLES.PARENT] 
        }
      ]
    },
    {
      id: 'management-finance',
      title: safeT('menu.sections.governance_finance', 'الحوكمة والمالية'),
      items: [
        { 
          id: 'reports', 
          label: safeT('menu.items.reports', 'التقارير والتحليلات'), 
          icon: FileBarChart, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER] 
        },
        { 
          id: 'finance', 
          label: safeT('menu.items.finance', 'المالية والاشتراكات'), 
          icon: CreditCard, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.PARENT, ROLES.STUDENT] 
        },
        { 
          id: 'referrals', 
          label: safeT('menu.items.referrals', 'الإحالات والمكافآت'), 
          icon: Gift, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN] 
        },
        { 
          id: 'audit_logs', 
          label: safeT('menu.items.audit_logs', 'سجل النشاطات والأمان'), 
          icon: ShieldCheck, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN] 
        },
        { 
          id: 'settings', 
          label: safeT('menu.items.settings', 'إعدادات المنظومة'), 
          icon: SlidersHorizontal, 
          roles: [ROLES.ADMIN, ROLES.SUPER_ADMIN] 
        }
      ]
    }
  ];

  return sections
    .map(section => ({
      ...section,
      items: section.items.filter(item => {
        if (!item.roles) return true;
        if (isSuperAdmin(cleanRole)) return true;
        return item.roles.includes(cleanRole);
      })
    }))
    .filter(section => section.items.length > 0);
};
