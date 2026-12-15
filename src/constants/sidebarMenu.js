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

const tr = (t, key, fallback) => {
  if (typeof t === 'function') {
    const res = t(key, fallback);
    if (res && res !== key) {
      return res;
    }
  }
  return fallback;
};

export const getMenuSections = (t, userRole = ROLES.ADMIN) => {
  const cleanRole = sanitizeRole(userRole) || ROLES.ADMIN;

  const sections = [
    {
      id: 'main-operations',
      title: tr(t, 'menu.sections.main_operations', 'العمليات والتشغيل اليومي'),
      items: [
        { 
          id: 'dashboard', 
          label: tr(t, 'menu.items.dashboard', 'لوحة التحكم'), 
          icon: BarChart3, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER, ROLES.STUDENT, ROLES.PARENT] 
        },
        { 
          id: 'attendance', 
          label: tr(t, 'menu.items.attendance', 'التسميع والحضور'), 
          icon: CheckCircle2, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER, ROLES.STUDENT, ROLES.PARENT] 
        },
        { 
          id: 'interactive_quran', 
          label: tr(t, 'menu.items.interactive_quran', 'المصحف'), 
          icon: BookMarked, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER, ROLES.STUDENT, ROLES.PARENT] 
        },
        { 
          id: 'communication', 
          label: tr(t, 'menu.items.communication', 'مركز التواصل والإشعارات'), 
          icon: Send, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER, ROLES.STUDENT, ROLES.PARENT] 
        }
      ]
    },
    {
      id: 'halaqas-people',
      title: tr(t, 'menu.sections.academic_people', 'الشؤون الأكاديمية والأفراد'),
      items: [
        { 
          id: 'halaqas', 
          label: tr(t, 'menu.items.halaqas', 'إدارة الحلقات والفصول'), 
          icon: BookOpen, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER] 
        },
        { 
          id: 'students', 
          label: tr(t, 'menu.items.students', 'شؤون الطلاب'), 
          icon: GraduationCap, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER] 
        },
        { 
          id: 'parents', 
          label: tr(t, 'menu.items.parents', 'سجلات أولياء الأمور'), 
          icon: HeartHandshake, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER] 
        },
        { 
          id: 'teachers', 
          label: tr(t, 'menu.items.teachers', 'الكادر التعليمي والإداري'), 
          icon: Users, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN] 
        }
      ]
    },
    {
      id: 'curriculum-progress',
      title: tr(t, 'menu.sections.curriculum_development', 'المناهج والتطوير التعليمي'),
      items: [
        { 
          id: 'curricula', 
          label: tr(t, 'menu.items.curricula', 'المناهج والخطط الدراسية'), 
          icon: Library, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER, ROLES.STUDENT, ROLES.PARENT] 
        },
        { 
          id: 'exams', 
          label: tr(t, 'menu.items.exams', 'الاختبارات والشهادات'), 
          icon: Award, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER, ROLES.STUDENT, ROLES.PARENT] 
        },
        { 
          id: 'gamification', 
          label: tr(t, 'menu.items.gamification', 'نظام التحفيز والأوسمة'), 
          icon: Flame, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER, ROLES.STUDENT, ROLES.PARENT] 
        },
        { 
          id: 'documents', 
          label: tr(t, 'menu.items.documents', 'المكتبة والمستندات'), 
          icon: FolderOpen, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER, ROLES.STUDENT, ROLES.PARENT] 
        }
      ]
    },
    {
      id: 'management-finance',
      title: tr(t, 'menu.sections.governance_finance', 'الحوكمة والمالية'),
      items: [
        { 
          id: 'reports', 
          label: tr(t, 'menu.items.reports', 'التقارير والتحليلات'), 
          icon: FileBarChart, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.TEACHER] 
        },
        { 
          id: 'finance', 
          label: tr(t, 'menu.items.finance', 'المالية والاشتراكات'), 
          icon: CreditCard, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN, ROLES.PARENT, ROLES.STUDENT] 
        },
        { 
          id: 'referrals', 
          label: tr(t, 'menu.items.referrals', 'الإحالات والمكافآت'), 
          icon: Gift, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN] 
        },
        { 
          id: 'audit_logs', 
          label: tr(t, 'menu.items.audit_logs', 'سجل النشاطات والأمان'), 
          icon: ShieldCheck, 
          roles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.SUPER_ADMIN] 
        },
        { 
          id: 'settings', 
          label: tr(t, 'menu.items.settings', 'إعدادات المنظومة'), 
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

export default getMenuSections;
