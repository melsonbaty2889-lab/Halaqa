/* src/data/reportTemplates.js */
import i18n from '@/locales/i18n.js';
import { SUPPORTED_NOTIFICATION_LOCALES } from '@/constants/notificationConstants';

const resolveLocale = (lang) => {
  const base = String(lang || i18n?.language || 'ar').split(/[-_]/)[0].toLowerCase();
  return SUPPORTED_NOTIFICATION_LOCALES.includes(base) ? base : 'ar';
};

export const AVAILABLE_VARIABLES = [
  {
    key: '{{student_name}}',
    category: 'basic',
    i18nKey: 'students.unit',
    labels: {
      ar: 'اسم الطالب',
      en: 'Student Name',
      fr: "Nom de l'élève",
      tr: 'Öğrenci Adı',
      ur: 'طالب علم کا نام',
      id: 'Nama Siswa',
    },
  },
  {
    key: '{{date}}',
    category: 'basic',
    i18nKey: 'common.date',
    labels: {
      ar: 'التاريخ',
      en: 'Date',
      fr: 'Date',
      tr: 'Tarih',
      ur: 'تاریخ',
      id: 'Tanggal',
    },
  },
  {
    key: '{{status}}',
    category: 'attendance',
    i18nKey: 'attendance.attendanceStatus',
    labels: {
      ar: 'حالة الحضور',
      en: 'Status',
      fr: 'Présence',
      tr: 'Devam Durumu',
      ur: 'حاضری کی حالت',
      id: 'Status Kehadiran',
    },
  },
  {
    key: '{{memorization}}',
    category: 'academic',
    i18nKey: 'attendance.newMemorization',
    labels: {
      ar: 'الحفظ',
      en: 'Memorization',
      fr: 'Mémorisation',
      tr: 'Ezber',
      ur: 'حفظ',
      id: 'Hafalan',
    },
  },
  {
    key: '{{review}}',
    category: 'academic',
    i18nKey: 'attendance.retentionReview',
    labels: {
      ar: 'المراجعة',
      en: 'Review',
      fr: 'Révision',
      tr: 'Tekrar',
      ur: 'دہرانا',
      id: 'Murajaah',
    },
  },
  {
    key: '{{rating}}',
    category: 'academic',
    i18nKey: 'attendance.dailyRating',
    labels: {
      ar: 'التقييم',
      en: 'Rating',
      fr: 'Évaluation',
      tr: 'Değerlendirme',
      ur: 'درجہ بندی',
      id: 'Penilaian',
    },
  },
  {
    key: '{{test_name}}',
    category: 'academic',
    i18nKey: 'exams.examTarget',
    labels: {
      ar: 'موضوع الاختبار',
      en: 'Exam Topic',
      fr: 'Sujet du test',
      tr: 'Sınav Konusu',
      ur: 'امتحان کا موضوع',
      id: 'Topik Ujian',
    },
  },
  {
    key: '{{score}}',
    category: 'academic',
    i18nKey: 'exams.scoreLabel',
    labels: {
      ar: 'الدرجة',
      en: 'Score',
      fr: 'Score',
      tr: 'Puan',
      ur: 'نمبر',
      id: 'Nilai',
    },
  },
  {
    key: '{{notes}}',
    category: 'communication',
    i18nKey: 'common.notes',
    labels: {
      ar: 'الملاحظات',
      en: 'Notes',
      fr: 'Remarques',
      tr: 'Notlar',
      ur: 'نوٹس',
      id: 'Catatan',
    },
  },
];

export const REPORT_TEMPLATES = [
  {
    id: 'daily',
    scope: 'report',
    names: {
      ar: 'تقرير الإنجاز اليومي',
      en: 'Daily Achievement',
      fr: 'Bilan quotidien',
      tr: 'Günlük Başarı Raporu',
      ur: 'روزانہ کارکردگی کی رپورٹ',
      id: 'Laporan Capaian Harian',
    },
    texts: {
      ar: `✨ *تقرير الحفظ والمراجعة اليومي* ✨\n\nالسلام عليكم ورحمة الله وبركاته،\nولي أمر المستفيد/ة *{{student_name}}* 🌟\n\nإليكم إنجاز اليوم ({{date}}):\nحالة الحضور: {{status}}\n📖 *الحفظ الجديد:* {{memorization}}\n🔄 *المراجعة:* {{review}}\n⭐ *التقييم اليومي:* {{rating}}\n\n{{notes}}\n\nشكرًا لحسن متابعتكم 🌿`,
      en: `✨ *Daily Progress Report* ✨\n\nPeace be upon you,\nDear Parent/Guardian of *{{student_name}}* 🌟\n\nHere is the progress for today ({{date}}):\nStatus: {{status}}\n📖 *New Memorization:* {{memorization}}\n🔄 *Revision:* {{review}}\n⭐ *Daily Rating:* {{rating}}\n\n{{notes}}\n\nThank you for your continuous support 🌿`,
      fr: `✨ *Rapport quotidien* ✨\n\nAssalamou alaykoum,\nCher parent/tuteur de *{{student_name}}* 🌟\n\nVoici le bilan du jour ({{date}}) :\nPrésence : {{status}}\n📖 *Mémorisation :* {{memorization}}\n🔄 *Révision :* {{review}}\n⭐ *Évaluation :* {{rating}}\n\n{{notes}}\n\nMerci pour votre suivi 🌿`,
      tr: `✨ *Günlük Ezber ve Tekrar Raporu* ✨\n\nEsselamu aleyküm,\n*{{student_name}}* öğrencimizin değerli velisi 🌟\n\nBugünkü ilerleme ({{date}}):\nDurum: {{status}}\n📖 *Yeni Ezber:* {{memorization}}\n🔄 *Tekrar:* {{review}}\n⭐ *Değerlendirme:* {{rating}}\n\n{{notes}}\n\nİlginiz için teşekkür ederiz 🌿`,
      ur: `✨ *روزانہ حفظ و مراجعہ رپورٹ* ✨\n\nالسلام علیکم ورحمۃ اللہ وبرکاتہ،\n*{{student_name}}* کے محترم والدین/سرپرست 🌟\n\nآج کی پیش رفت ({{date}}):\nحاضری: {{status}}\n📖 *نیا سبق:* {{memorization}}\n🔄 *مراجعہ:* {{review}}\n⭐ *درجہ بندی:* {{rating}}\n\n{{notes}}\n\nتعاون کا شکریہ 🌿`,
      id: `✨ *Laporan Hafalan & Murajaah Harian* ✨\n\nAssalamu'alaikum,\nWali/Pendamping *{{student_name}}* 🌟\n\nCapaian hari ini ({{date}}):\nKehadiran: {{status}}\n📖 *Hafalan Baru:* {{memorization}}\n🔄 *Murajaah:* {{review}}\n⭐ *Penilaian:* {{rating}}\n\n{{notes}}\n\nTerima kasih atas dukungannya 🌿`,
    },
  },
  {
    id: 'absence',
    scope: 'notification',
    names: {
      ar: 'تنبيه غياب',
      en: 'Absence Notice',
      fr: "Avis d'absence",
      tr: 'Devamsızlık Bildirimi',
      ur: 'غیر حاضری کی اطلاع',
      id: 'Pemberitahuan Absen',
    },
    texts: {
      ar: `⚠️ *تنبيه غياب*\n\nالسلام عليكم ورحمة الله وبركاته،\nولي أمر المستفيد/ة *{{student_name}}*.\n\nنحيطكم علمًا بعدم حضوره/ا للجلسة اليوم ({{date}}).\n\nنرجو التكرم بإفادتنا بالسبب للاطمئنان وضمان استمرار المتابعة 🌸`,
      en: `⚠️ *Absence Notification*\n\nPeace be upon you,\nDear Parent/Guardian of *{{student_name}}*.\n\nWe would like to inform you that the learner was absent from today's session ({{date}}).\n\nPlease let us know the reason so we can follow up 🌸`,
      fr: `⚠️ *Avis d'absence*\n\nAssalamou alaykoum,\nCher parent/tuteur de *{{student_name}}*.\n\nNous vous informons de l'absence à la séance d'aujourd'hui ({{date}}).\n\nMerci de nous préciser le motif 🌸`,
      tr: `⚠️ *Devamsızlık Uyarısı*\n\nEsselamu aleyküm,\n*{{student_name}}* öğrencimizin değerli velisi.\n\nÖğrencimizin bugün ({{date}}) derse katılmadığını bildiririz.\n\nSebebini paylaşırsanız memnun oluruz 🌸`,
      ur: `⚠️ *غیر حاضری کی اطلاع*\n\nالسلام علیکم ورحمۃ اللہ وبرکاتہ،\n*{{student_name}}* کے محترم والدین/سرپرست۔\n\nآج ({{date}}) نشست میں عدم حاضری کی اطلاع دی جا رہی ہے۔ براہ کرم وجہ سے آگاہ فرمائیں 🌸`,
      id: `⚠️ *Pemberitahuan Absen*\n\nAssalamu'alaikum,\nWali/Pendamping *{{student_name}}*.\n\nKami menginformasikan ketidakhadiran pada sesi hari ini ({{date}}). Mohon kabari alasannya 🌸`,
    },
  },
  {
    id: 'exam',
    scope: 'report',
    names: {
      ar: 'نتيجة اختبار',
      en: 'Exam Result',
      fr: "Résultat d'examen",
      tr: 'Sınav Sonucu',
      ur: 'امتحان کا نتیجہ',
      id: 'Hasil Ujian',
    },
    texts: {
      ar: `🎉 *نتيجة الاختبار* 🎉\n\nالسلام عليكم ورحمة الله وبركاته،\nبشرى سارة لولي أمر المستفيد/ة *{{student_name}}* 🏆\n\nنود إعلامكم بنتيجة: *{{test_name}}*\n🎯 *الدرجة:* {{score}}\n⭐ *التقييم العام:* {{rating}}\n\n{{notes}}\n\nمبارك هذا التميز 🤲✨`,
      en: `🎉 *Exam Result* 🎉\n\nPeace be upon you,\nGreat news for the parent/guardian of *{{student_name}}* 🏆\n\nResult for: *{{test_name}}*\n🎯 *Score:* {{score}}\n⭐ *Overall Rating:* {{rating}}\n\n{{notes}}\n\nCongratulations on this achievement 🤲✨`,
      fr: `🎉 *Résultat d'examen* 🎉\n\nAssalamou alaykoum,\nBonne nouvelle pour le parent/tuteur de *{{student_name}}* 🏆\n\nÉpreuve : *{{test_name}}*\n🎯 *Score :* {{score}}\n⭐ *Évaluation :* {{rating}}\n\n{{notes}}\n\nFélicitations 🤲✨`,
      tr: `🎉 *Sınav Sonucu* 🎉\n\nEsselamu aleyküm,\n*{{student_name}}* öğrencimizin velisine müjde 🏆\n\nSınav: *{{test_name}}*\n🎯 *Puan:* {{score}}\n⭐ *Değerlendirme:* {{rating}}\n\n{{notes}}\n\nTebrik ederiz 🤲✨`,
      ur: `🎉 *امتحان کا نتیجہ* 🎉\n\nالسلام علیکم ورحمۃ اللہ وبرکاتہ،\n*{{student_name}}* کے والدین/سرپرست کے لیے خوشخبری 🏆\n\nامتحان: *{{test_name}}*\n🎯 *نمبر:* {{score}}\n⭐ *درجہ بندی:* {{rating}}\n\n{{notes}}\n\nمبارک ہو 🤲✨`,
      id: `🎉 *Hasil Ujian* 🎉\n\nAssalamu'alaikum,\nKabar gembira untuk wali *{{student_name}}* 🏆\n\nUjian: *{{test_name}}*\n🎯 *Nilai:* {{score}}\n⭐ *Penilaian:* {{rating}}\n\n{{notes}}\n\nSelamat atas capaiannya 🤲✨`,
    },
  },
  {
    id: 'encouragement',
    scope: 'notification',
    names: {
      ar: 'تحفيز وتميز',
      en: 'Encouragement',
      fr: 'Encouragement',
      tr: 'Teşvik ve Başarı',
      ur: 'حوصلہ افزائی',
      id: 'Apresiasi & Motivasi',
    },
    texts: {
      ar: `🌟 *إشادة وتميز* 🌟\n\nالسلام عليكم ورحمة الله وبركاته،\nنعتز اليوم بأداء المستفيد/ة *{{student_name}}* 👏\n\nأظهر/ت التزامًا ومستوى متميزًا في جلسة اليوم ({{date}}).\n{{notes}}\n\nاستمروا في الدعم والتحفيز 💖`,
      en: `🌟 *Excellence & Appreciation* 🌟\n\nPeace be upon you,\nWe are proud of *{{student_name}}*'s performance today 👏\n\nDemonstrated strong commitment during today's session ({{date}}).\n{{notes}}\n\nKeep up the encouragement 💖`,
      fr: `🌟 *Félicitations et encouragement* 🌟\n\nAssalamou alaykoum,\nFiers de *{{student_name}}* aujourd'hui ({{date}}) 👏\n\n{{notes}}\n\nContinuez ainsi 💖`,
      tr: `🌟 *Başarı ve Tebrik* 🌟\n\nEsselamu aleyküm,\n*{{student_name}}* öğrencimizin bugünkü ({{date}}) performansından gurur duyduk 👏\n\n{{notes}}\n\nDesteğiniz için teşekkürler 💖`,
      ur: `🌟 *حوصلہ افزائی اور شاباش* 🌟\n\nالسلام علیکم ورحمۃ اللہ وبرکاتہ،\nآج ({{date}}) *{{student_name}}* کی کارکردگی شاندار رہی 👏\n\n{{notes}}\n\nاللہ برکت دے 💖`,
      id: `🌟 *Apresiasi & Motivasi* 🌟\n\nAssalamu'alaikum,\nBangga dengan performa *{{student_name}}* hari ini ({{date}}) 👏\n\n{{notes}}\n\nTerus semangat 💖`,
    },
  },
];

export const PRESET_TEMPLATES = REPORT_TEMPLATES;

export const getVariableLabel = (variable, lang, t) => {
  const locale = resolveLocale(lang);
  if (typeof t === 'function' && variable?.i18nKey) {
    const translated = t(variable.i18nKey, '');
    if (translated && translated !== variable.i18nKey) return translated;
  }
  return variable?.labels?.[locale] || variable?.labels?.ar || variable?.key || '';
};

export const getPresetTemplateContent = (template, lang) => {
  const locale = resolveLocale(lang);
  return {
    title: template?.names?.[locale] || template?.names?.ar || template?.names?.en || '',
    body: template?.texts?.[locale] || template?.texts?.ar || template?.texts?.en || '',
  };
};
