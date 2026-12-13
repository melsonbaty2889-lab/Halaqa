/**
 * قوالب رسائل الإشعارات والتقارير متعددة اللغات
 * تطبيق سمارت حلقة (Smart Halaqa)
 */

import { formatName } from './formatters';

const SUPPORTED_LANGS = new Set(['ar', 'en', 'fr', 'tr', 'ur', 'id']);

const resolveTemplateLang = (lang, isRtl = true) => {
  if (typeof lang === 'string' && lang.trim()) {
    const normalized = lang.trim().split('-')[0].toLowerCase();
    if (SUPPORTED_LANGS.has(normalized)) {
      return normalized;
    }
  }
  return isRtl ? 'ar' : 'en';
};

const resolveStudentDisplayName = (student, lang, fallback) => {
  if (!student) return fallback;
  const rawName = student.name ?? student.full_name ?? '';
  return formatName(rawName, lang, fallback) || fallback;
};

const getGradeText = (grade, lang) => {
  const numGrade = Number(grade);
  const safeGrade = Number.isFinite(numGrade) ? numGrade : 10;

  const labels = {
    ar: {
      excellent: 'ممتاز (10/10) 🌟',
      veryGood: 'جيد جداً 👍',
      improve: 'قيد التحسين ⚠️',
      points: `${safeGrade} درجات`
    },
    en: {
      excellent: 'Excellent (10/10) 🌟',
      veryGood: 'Very Good 👍',
      improve: 'Needs Improvement ⚠️',
      points: `${safeGrade} Points`
    },
    fr: {
      excellent: 'Excellent (10/10) 🌟',
      veryGood: 'Très bien 👍',
      improve: 'À améliorer ⚠️',
      points: `${safeGrade} Points`
    },
    tr: {
      excellent: 'Mükemmel (10/10) 🌟',
      veryGood: 'Çok İyi 👍',
      improve: 'Geliştirilmeli ⚠️',
      points: `${safeGrade} Puan`
    },
    ur: {
      excellent: 'بہترین (10/10) 🌟',
      veryGood: 'بہت اچھا 👍',
      improve: 'بہتری کی ضرورت ⚠️',
      points: `${safeGrade} پوائنٹس`
    },
    id: {
      excellent: 'Sangat Baik (10/10) 🌟',
      veryGood: 'Baik Sekali 👍',
      improve: 'Perlu Ditingkatkan ⚠️',
      points: `${safeGrade} Poin`
    }
  };

  const dict = labels[lang] || labels.en;
  if (safeGrade >= 10) return dict.excellent;
  if (safeGrade >= 8) return dict.veryGood;
  if (safeGrade >= 6) return dict.improve;
  return dict.points;
};

export const getAttendanceReportTemplate = (
  student,
  record = {},
  selectedDate,
  isRtl = true,
  lang = null
) => {
  const targetLang = resolveTemplateLang(lang, isRtl);
  const fallbackName =
    targetLang === 'ar'
      ? 'الطالب'
      : targetLang === 'ur'
        ? 'طالب علم'
        : targetLang === 'fr'
          ? "L'élève"
          : targetLang === 'tr'
            ? 'Öğrenci'
            : targetLang === 'id'
              ? 'Siswa'
              : 'Student';

  const studentName = resolveStudentDisplayName(student, targetLang, fallbackName);
  const currentStatus = record.status || 'present';
  const isPresent = currentStatus === 'present' || currentStatus === 'late';
  const gradeLabel = getGradeText(record.session_grade ?? 10, targetLang);

  if (targetLang === 'ar') {
    const statusMap = {
      present: 'حاضر 🟢',
      absent: 'غائب 🔴',
      late: 'متأخر 🟡',
      excused: 'معتذر 🔵'
    };
    return `السلام عليكم ورحمة الله وبركاته 🌸
تقرير أداء الطالب/ة: *${studentName}*
📅 التاريخ: ${selectedDate}

📌 الحضور: ${statusMap[currentStatus] || 'حاضر 🟢'}
${
  isPresent
    ? `📖 الحفظ الجديد: ${record.new_memorization || 'لم يُحدد'}
🔁 المراجعة والربط: ${record.retention_assignment || 'لم يُحدد'}
⭐ التقييم: ${gradeLabel}`
    : ''
}
📝 الملاحظات: ${record.notes || 'لا توجد ملاحظات'}

شاكرين ومقدرين حسن متابعتكم معنا 🌿`;
  }

  if (targetLang === 'fr') {
    const statusMap = {
      present: 'Présent(e) 🟢',
      absent: 'Absent(e) 🔴',
      late: 'En retard 🟡',
      excused: 'Excusé(e) 🔵'
    };
    return `Bonjour 🌸
Rapport de suivi pour : *${studentName}*
📅 Date : ${selectedDate}

📌 Présence : ${statusMap[currentStatus] || 'Présent(e) 🟢'}
${
  isPresent
    ? `📖 Nouvelle mémorisation : ${record.new_memorization || 'Non spécifié'}
🔁 Révision : ${record.retention_assignment || 'Non spécifié'}
⭐ Évaluation : ${gradeLabel}`
    : ''
}
📝 Remarques : ${record.notes || 'Aucune remarque'}

Merci pour votre suivi régulier 🌿`;
  }

  if (targetLang === 'tr') {
    const statusMap = {
      present: 'Katıldı 🟢',
      absent: 'Katılmadı 🔴',
      late: 'Geç Kaldı 🟡',
      excused: 'İzinli 🔵'
    };
    return `Merhaba 🌸
Öğrenci performans raporu: *${studentName}*
📅 Tarih: ${selectedDate}

📌 Devam durumu: ${statusMap[currentStatus] || 'Katıldı 🟢'}
${
  isPresent
    ? `📖 Yeni ezber: ${record.new_memorization || 'Belirtilmedi'}
🔁 Tekrar: ${record.retention_assignment || 'Belirtilmedi'}
⭐ Değerlendirme: ${gradeLabel}`
    : ''
}
📝 Notlar: ${record.notes || 'Not bulunmuyor'}

İlginiz ve desteğiniz için teşekkür ederiz 🌿`;
  }

  if (targetLang === 'ur') {
    const statusMap = {
      present: 'حاضر 🟢',
      absent: 'غیر حاضر 🔴',
      late: 'تاخیر 🟡',
      excused: 'معذرت 🔵'
    };
    return `السلام علیکم 🌸
طالب علم کی کارکردگی رپورٹ: *${studentName}*
📅 تاریخ: ${selectedDate}

📌 حاضری: ${statusMap[currentStatus] || 'حاضر 🟢'}
${
  isPresent
    ? `📖 نیا سبق: ${record.new_memorization || 'درج نہیں'}
🔁 دہرائی: ${record.retention_assignment || 'درج نہیں'}
⭐ جائزہ: ${gradeLabel}`
    : ''
}
📝 نوٹس: ${record.notes || 'کوئی نوٹس نہیں'}

آپ کے تعاون کا شکریہ 🌿`;
  }

  if (targetLang === 'id') {
    const statusMap = {
      present: 'Hadir 🟢',
      absent: 'Tidak Hadir 🔴',
      late: 'Terlambat 🟡',
      excused: 'Izin 🔵'
    };
    return `Assalamu'alaikum 🌸
Laporan perkembangan siswa: *${studentName}*
📅 Tanggal: ${selectedDate}

📌 Kehadiran: ${statusMap[currentStatus] || 'Hadir 🟢'}
${
  isPresent
    ? `📖 Hafalan baru: ${record.new_memorization || 'Belum ditentukan'}
🔁 Muraja'ah: ${record.retention_assignment || 'Belum ditentukan'}
⭐ Penilaian: ${gradeLabel}`
    : ''
}
📝 Catatan: ${record.notes || 'Tidak ada catatan'}

Terima kasih atas perhatian dan kerja samanya 🌿`;
  }

  const statusMap = {
    present: 'Present 🟢',
    absent: 'Absent 🔴',
    late: 'Late 🟡',
    excused: 'Excused 🔵'
  };

  return `Peace be upon you 🌸
Performance Report for: *${studentName}*
📅 Date: ${selectedDate}

📌 Attendance: ${statusMap[currentStatus] || 'Present 🟢'}
${
  isPresent
    ? `📖 New Memorization: ${record.new_memorization || 'Not specified'}
🔁 Revision: ${record.retention_assignment || 'Not specified'}
⭐ Daily Grade: ${gradeLabel}`
    : ''
}
📝 Notes: ${record.notes || 'None'}

Thank you for your cooperation and support 🌿`;
};

export const getSubscriptionReminderTemplate = (
  student,
  amount,
  periodOrDueDate,
  isRtl = true,
  lang = null
) => {
  const targetLang = resolveTemplateLang(lang, isRtl);
  const fallbackName = targetLang === 'ar' ? 'الطالب' : 'Student';
  const studentName = resolveStudentDisplayName(student, targetLang, fallbackName);

  if (targetLang === 'ar') {
    return `السلام عليكم ورحمة الله وبركاته 🌸
نود تذكيركم بموعد تجديد اشتراك الحلقة للطالب/ة: *${studentName}*
💰 المبلغ المطلوب: ${amount}
📅 الموعد / الفترة: ${periodOrDueDate}

شاكرين لكم تعاونكم المستمر معنا 🌿`;
  }

  if (targetLang === 'fr') {
    return `Bonjour 🌸
Rappel concernant le renouvellement de l'inscription de : *${studentName}*
💰 Montant dû : ${amount}
📅 Période / Échéance : ${periodOrDueDate}

Merci pour votre confiance et votre soutien 🌿`;
  }

  if (targetLang === 'tr') {
    return `Merhaba 🌸
*${studentName}* için kayıt yenileme hatırlatması:
💰 Tutar: ${amount}
📅 Dönem / Tarih: ${periodOrDueDate}

Desteğiniz için teşekkür ederiz 🌿`;
  }

  if (targetLang === 'ur') {
    return `السلام علیکم 🌸
*${studentName}* کی رکنیت کی تجدید کی یاد دہانی:
💰 مطلوبہ رقم: ${amount}
📅 مدت / تاریخ: ${periodOrDueDate}

آپ کے تعاون کا شکریہ 🌿`;
  }

  if (targetLang === 'id') {
    return `Assalamu'alaikum 🌸
Pengingat perpanjangan keikutsertaan untuk: *${studentName}*
💰 Jumlah: ${amount}
📅 Periode / Jatuh tempo: ${periodOrDueDate}

Terima kasih atas dukungan Anda 🌿`;
  }

  return `Peace be upon you 🌸
Reminder for subscription renewal for: *${studentName}*
💰 Amount Due: ${amount}
📅 Period / Due Date: ${periodOrDueDate}

Thank you for your continued support 🌿`;
};

export const getAchievementTemplate = (
  student,
  achievementTitle,
  isRtl = true,
  lang = null
) => {
  const targetLang = resolveTemplateLang(lang, isRtl);
  const fallbackName = targetLang === 'ar' ? 'الطالب' : 'Student';
  const studentName = resolveStudentDisplayName(student, targetLang, fallbackName);

  if (targetLang === 'ar') {
    return `مبارك لكم هذا التميز! 🎉🌟
نبارك لكم وللطالب/ة *${studentName}* إتمام:
🏆 *${achievementTitle}*

نتمنى له دوام التوفيق والتقدم 🌿`;
  }

  if (targetLang === 'fr') {
    return `Félicitations pour cette réussite ! 🎉🌟
Nous félicitons *${studentName}* pour avoir complété :
🏆 *${achievementTitle}*

Nous lui souhaitons beaucoup de progrès 🌿`;
  }

  if (targetLang === 'tr') {
    return `Bu başarı için tebrikler! 🎉🌟
*${studentName}* öğrencimizi şu başarısından dolayı kutlarız:
🏆 *${achievementTitle}*

Başarılarının devamını dileriz 🌿`;
  }

  if (targetLang === 'ur') {
    return `اس کامیابی پر مبارکباد! 🎉🌟
*${studentName}* کو اس کامیابی کی تکمیل پر مبارکباد:
🏆 *${achievementTitle}*

مستقبل میں مزید ترقی کے لیے نیک تمنائیں 🌿`;
  }

  if (targetLang === 'id') {
    return `Selamat atas capaian ini! 🎉🌟
Selamat kepada *${studentName}* atas penyelesaian:
🏆 *${achievementTitle}*

Semoga terus berkembang dan sukses 🌿`;
  }

  return `Congratulations! 🎉🌟
We celebrate student *${studentName}* for completing:
🏆 *${achievementTitle}*

Wishing them continued progress and success 🌿`;
};
