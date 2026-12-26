/* src/data/reportTemplates.js */
import i18n from '@/locales/i18n.js';

const SUPPORTED_LANGUAGES = ['ar', 'en', 'fr', 'tr', 'ur', 'id'];

const resolveLocale = (lang) => {
  const base = String(lang || i18n?.language || 'ar').split('-')[0].toLowerCase();
  return SUPPORTED_LANGUAGES.includes(base) ? base : 'ar';
};

export const AVAILABLE_VARIABLES = [
  {
    key: '{{student_name}}',
    category: 'basic',
    labelAr: 'اسم الطالب',
    labelEn: 'Student Name',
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
    labelAr: 'التاريخ',
    labelEn: 'Date',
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
    labelAr: 'حالة الحضور',
    labelEn: 'Status',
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
    labelAr: 'الحفظ',
    labelEn: 'Memorization',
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
    labelAr: 'المراجعة',
    labelEn: 'Review',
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
    labelAr: 'التقييم',
    labelEn: 'Rating',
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
    labelAr: 'اسم الاختبار',
    labelEn: 'Test Name',
    labels: {
      ar: 'اسم الاختبار',
      en: 'Test Name',
      fr: 'Nom du test',
      tr: 'Sınav Adı',
      ur: 'امتحان کا نام',
      id: 'Nama Ujian',
    },
  },
  {
    key: '{{score}}',
    category: 'academic',
    labelAr: 'الدرجة',
    labelEn: 'Score',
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
    labelAr: 'الملاحظات',
    labelEn: 'Notes',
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
    nameAr: 'تقرير الإنجاز اليومي',
    nameEn: 'Daily Achievement',
    names: {
      ar: 'تقرير الإنجاز اليومي',
      en: 'Daily Achievement',
      fr: 'Bilan quotidien',
      tr: 'Günlük Başarı Raporu',
      ur: 'روزانہ کارکردگی کی رپورٹ',
      id: 'Laporan Capaian Harian',
    },
    textAr: `✨ *تقرير الحفظ والمراجعة اليومي* ✨\n\nالسلام عليكم ورحمة الله وبركاته،\nولي أمر طالبنا المتميز/ة *{{student_name}}* 🌟\n\nإليكم إنجاز اليوم ({{date}}):\nحالة الحضور: {{status}}\n📖 *الحفظ الجديد:* {{memorization}}\n🔄 *المراجعة:* {{review}}\n⭐ *التقييم اليومي:* {{rating}}\n\n{{notes}}\n\nشكرًا لحسن متابعتكم وحرصكم الدائم 🌿`,
    textEn: `✨ *Daily Progress Report* ✨\n\nPeace be upon you,\nDear Parent of *{{student_name}}* 🌟\n\nHere is the progress for today ({{date}}):\nStatus: {{status}}\n📖 *New Memorization:* {{memorization}}\n🔄 *Revision:* {{review}}\n⭐ *Daily Rating:* {{rating}}\n\n{{notes}}\n\nThank you for your continuous support 🌿`,
    texts: {
      ar: `✨ *تقرير الحفظ والمراجعة اليومي* ✨\n\nالسلام عليكم ورحمة الله وبركاته،\nولي أمر طالبنا المتميز/ة *{{student_name}}* 🌟\n\nإليكم إنجاز اليوم ({{date}}):\nحالة الحضور: {{status}}\n📖 *الحفظ الجديد:* {{memorization}}\n🔄 *المراجعة:* {{review}}\n⭐ *التقييم اليومي:* {{rating}}\n\n{{notes}}\n\nشكرًا لحسن متابعتكم وحرصكم الدائم 🌿`,
      en: `✨ *Daily Progress Report* ✨\n\nPeace be upon you,\nDear Parent of *{{student_name}}* 🌟\n\nHere is the progress for today ({{date}}):\nStatus: {{status}}\n📖 *New Memorization:* {{memorization}}\n🔄 *Revision:* {{review}}\n⭐ *Daily Rating:* {{rating}}\n\n{{notes}}\n\nThank you for your continuous support 🌿`,
      fr: `✨ *Rapport quotidien* ✨\n\nAssalamou alaykoum,\nCher parent de *{{student_name}}* 🌟\n\nVoici le bilan du jour ({{date}}) :\nPrésence : {{status}}\n📖 *Mémorisation :* {{memorization}}\n🔄 *Révision :* {{review}}\n⭐ *Évaluation :* {{rating}}\n\n{{notes}}\n\nMerci pour votre suivi 🌿`,
      tr: `✨ *Günlük Ezber ve Tekrar Raporu* ✨\n\nEsselamu aleyküm,\n*{{student_name}}* öğrencimizin değerli velisi 🌟\n\nBugünkü ilerleme ({{date}}):\nDurum: {{status}}\n📖 *Yeni Ezber:* {{memorization}}\n🔄 *Tekrar:* {{review}}\n⭐ *Değerlendirme:* {{rating}}\n\n{{notes}}\n\nİlginiz için teşekkür ederiz 🌿`,
      ur: `✨ *روزانہ حفظ و مراجعہ رپورٹ* ✨\n\nالسلام علیکم ورحمۃ اللہ وبرکاتہ،\n*{{student_name}}* کے محترم والدین 🌟\n\nآج کی پیش رفت ({{date}}):\nحاضری: {{status}}\n📖 *نیا سبق:* {{memorization}}\n🔄 *منزل/مراجعہ:* {{review}}\n⭐ *درجہ بندی:* {{rating}}\n\n{{notes}}\n\nتعاون کا شکریہ 🌿`,
      id: `✨ *Laporan Hafalan & Murajaah Harian* ✨\n\nAssalamu'alaikum,\nWali dari *{{student_name}}* 🌟\n\nCapaian hari ini ({{date}}):\nKehadiran: {{status}}\n📖 *Hafalan Baru:* {{memorization}}\n🔄 *Murajaah:* {{review}}\n⭐ *Penilaian:* {{rating}}\n\n{{notes}}\n\nTerima kasih atas dukungannya 🌿`,
    },
  },
  {
    id: 'absence',
    nameAr: 'تنبيه غياب',
    nameEn: 'Absence Notice',
    names: {
      ar: 'تنبيه غياب',
      en: 'Absence Notice',
      fr: "Avis d'absence",
      tr: 'Devamsızlık Bildirimi',
      ur: 'غیر حاضری کی اطلاع',
      id: 'Pemberitahuan Absen',
    },
    textAr: `⚠️ *تنبيه غياب*\n\nالسلام عليكم ورحمة الله وبركاته،\nولي أمر طالبنا/تنا *{{student_name}}* المحترم/ة.\n\nنحيطكم علمًا بعدم حضور الطالب/ة لحلقة القرآن الكريم اليوم ({{date}}).\n\nنرجو التكرم بالاطمئنان عليه/ا وإفادتنا بسب الغياب لضمان استمرار متابعة الحفظ دون انقطاع 🌸`,
    textEn: `⚠️ *Absence Notification*\n\nPeace be upon you,\nDear Parent of *{{student_name}}*.\n\nWe would like to inform you that the student was absent from the Quran class today ({{date}}).\n\nPlease let us know if everything is fine and notify us of the reason 🌸`,
    texts: {
      ar: `⚠️ *تنبيه غياب*\n\nالسلام عليكم ورحمة الله وبركاته،\nولي أمر طالبنا/تنا *{{student_name}}* المحترم/ة.\n\nنحيطكم علمًا بعدم حضور الطالب/ة لحلقة القرآن الكريم اليوم ({{date}}).\n\nنرجو التكرم بالاطمئنان عليه/ا وإفادتنا بسب الغياب لضمان استمرار متابعة الحفظ دون انقطاع 🌸`,
      en: `⚠️ *Absence Notification*\n\nPeace be upon you,\nDear Parent of *{{student_name}}*.\n\nWe would like to inform you that the student was absent from the Quran class today ({{date}}).\n\nPlease let us know if everything is fine and notify us of the reason 🌸`,
      fr: `⚠️ *Avis d'absence*\n\nAssalamou alaykoum,\nCher parent de *{{student_name}}*.\n\nNous vous informons de l'absence de l'élève aujourd'hui ({{date}}).\n\nMerci de nous préciser le motif 🌸`,
      tr: `⚠️ *Devamsızlık Uyarısı*\n\nEsselamu aleyküm,\n*{{student_name}}* öğrencimizin değerli velisi.\n\nÖğrencimizin bugün ({{date}}) derse katılmadığını bildiririz.\n\nSebebini paylaşırsanız memnun oluruz 🌸`,
      ur: `⚠️ *غیر حاضری کی اطلاع*\n\nالسلام علیکم ورحمۃ اللہ وبرکاتہ،\n*{{student_name}}* کے محترم والدین۔\n\nآج ({{date}}) طالب علم حلقہ قرآن میں حاضر نہیں ہو سکا۔ براہ کرم وجہ سے آگاہ فرمائیں 🌸`,
      id: `⚠️ *Pemberitahuan Absen*\n\nAssalamu'alaikum,\nWali dari *{{student_name}}*.\n\nKami menginformasikan bahwa siswa tidak hadir hari ini ({{date}}). Mohon kabari alasannya 🌸`,
    },
  },
  {
    id: 'exam',
    nameAr: 'نتيجة اختبار',
    nameEn: 'Exam Result',
    names: {
      ar: 'نتيجة اختبار',
      en: 'Exam Result',
      fr: "Résultat d'examen",
      tr: 'Sınav Sonucu',
      ur: 'امتحان کا نتیجہ',
      id: 'Hasil Ujian',
    },
    textAr: `🎉 *نتيجة اختبار القرآن الكريم* 🎉\n\nالسلام عليكم ورحمة الله وبركاته،\nبشرى سارة لولي أمر الطالب/ة *{{student_name}}* 🏆\n\nنود إعلامكم باجتياز اختبار: *{{test_name}}*\n🎯 *الدرجة المستحقة:* {{score}}\n⭐ *التقييم العام:* {{rating}}\n\n{{notes}}\n\nمبارك هذا التميز، ونسأل الله أن يجعله من أهل القرآن 🤲✨`,
    textEn: `🎉 *Quran Exam Result* 🎉\n\nPeace be upon you,\nGreat news for the parent of *{{student_name}}* 🏆\n\nWe are pleased to announce the completion of: *{{test_name}}*\n🎯 *Score:* {{score}}\n⭐ *Rating:* {{rating}}\n\n{{notes}}\n\nCongratulations on this success! May Allah bless their progress 🤲✨`,
    texts: {
      ar: `🎉 *نتيجة اختبار القرآن الكريم* 🎉\n\nالسلام عليكم ورحمة الله وبركاته،\nبشرى سارة لولي أمر الطالب/ة *{{student_name}}* 🏆\n\nنود إعلامكم باجتياز اختبار: *{{test_name}}*\n🎯 *الدرجة المستحقة:* {{score}}\n⭐ *التقييم العام:* {{rating}}\n\n{{notes}}\n\nمبارك هذا التميز، ونسأل الله أن يجعله من أهل القرآن 🤲✨`,
      en: `🎉 *Quran Exam Result* 🎉\n\nPeace be upon you,\nGreat news for the parent of *{{student_name}}* 🏆\n\nWe are pleased to announce the completion of: *{{test_name}}*\n🎯 *Score:* {{score}}\n⭐ *Rating:* {{rating}}\n\n{{notes}}\n\nCongratulations on this success! May Allah bless their progress 🤲✨`,
      fr: `🎉 *Résultat d'examen* 🎉\n\nAssalamou alaykoum,\nBonne nouvelle pour le parent de *{{student_name}}* 🏆\n\nTest : *{{test_name}}*\n🎯 *Score :* {{score}}\n⭐ *Évaluation :* {{rating}}\n\n{{notes}}\n\nFélicitations 🤲✨`,
      tr: `🎉 *Sınav Sonucu* 🎉\n\nEsselamu aleyküm,\n*{{student_name}}* öğrencimizin velisine müjde 🏆\n\nSınav: *{{test_name}}*\n🎯 *Puan:* {{score}}\n⭐ *Değerlendirme:* {{rating}}\n\n{{notes}}\n\nTebrik ederiz 🤲✨`,
      ur: `🎉 *امتحان کا نتیجہ* 🎉\n\nالسلام علیکم ورحمۃ اللہ وبرکاتہ،\n*{{student_name}}* کے والدین کے لیے خوشخبری 🏆\n\nامتحان: *{{test_name}}*\n🎯 *نمبر:* {{score}}\n⭐ *درجہ بندی:* {{rating}}\n\n{{notes}}\n\nمبارک ہو 🤲✨`,
      id: `🎉 *Hasil Ujian* 🎉\n\nAssalamu'alaikum,\nKabar gembira untuk wali *{{student_name}}* 🏆\n\nUjian: *{{test_name}}*\n🎯 *Nilai:* {{score}}\n⭐ *Penilaian:* {{rating}}\n\n{{notes}}\n\nSelamat atas capaiannya 🤲✨`,
    },
  },
  {
    id: 'encouragement',
    nameAr: 'تحفيز وتميز',
    nameEn: 'Encouragement',
    names: {
      ar: 'تحفيز وتميز',
      en: 'Encouragement',
      fr: 'Encouragement',
      tr: 'Teşvik ve Başarı',
      ur: 'حوصلہ افزائی',
      id: 'Apresiasi & Motivasi',
    },
    textAr: `🌟 *وسام التميز والتفوق* 🌟\n\nالسلام عليكم ورحمة الله وبركاته،\nسعداء جدًا اليوم بأداء طالبنا/تنا *{{student_name}}* في الحلقة 👏\n\nأظهر/ت إتقانًا متميزًا وخلقًا رفيعًا في جلسة اليوم ({{date}}).\n{{notes}}\n\nاستمروا في تحفيزه/ا، فنحن نكبر بجهودكم ومتابعتكم الصادقة 💖`,
    textEn: `🌟 *Excellence & Appreciation* 🌟\n\nPeace be upon you,\nWe are extremely proud of *{{student_name}}*'s performance today 👏\n\nShowed outstanding commitment and dedication during today's session ({{date}}).\n{{notes}}\n\nKeep encouraging them on this noble journey 💖`,
    texts: {
      ar: `🌟 *وسام التميز والتفوق* 🌟\n\nالسلام عليكم ورحمة الله وبركاته،\nسعداء جدًا اليوم بأداء طالبنا/تنا *{{student_name}}* في الحلقة 👏\n\nأظهر/ت إتقانًا متميزًا وخلقًا رفيعًا في جلسة اليوم ({{date}}).\n{{notes}}\n\nاستمروا في تحفيزه/ا، فنحن نكبر بجهودكم ومتابعتكم الصادقة 💖`,
      en: `🌟 *Excellence & Appreciation* 🌟\n\nPeace be upon you,\nWe are extremely proud of *{{student_name}}*'s performance today 👏\n\nShowed outstanding commitment and dedication during today's session ({{date}}).\n{{notes}}\n\nKeep encouraging them on this noble journey 💖`,
      fr: `🌟 *Félicitations et encouragement* 🌟\n\nAssalamou alaykoum,\nFiers de *{{student_name}}* aujourd'hui ({{date}}) 👏\n\n{{notes}}\n\nContinuez ainsi 💖`,
      tr: `🌟 *Başarı ve Tebrik* 🌟\n\nEsselamu aleyküm,\n*{{student_name}}* öğrencimizin bugünkü ({{date}}) performansından gurur duyduk 👏\n\n{{notes}}\n\nDesteğiniz için teşekkürler 💖`,
      ur: `🌟 *حوصلہ افزائی اور شاباش* 🌟\n\nالسلام علیکم ورحمۃ اللہ وبرکاتہ،\nآج ({{date}}) *{{student_name}}* کی کارکردگی شاندار رہی 👏\n\n{{notes}}\n\nاللہ برکت دے 💖`,
      id: `🌟 *Apresiasi & Motivasi* 🌟\n\nAssalamu'alaikum,\nBangga dengan performa *{{student_name}}* hari ini ({{date}}) 👏\n\n{{notes}}\n\nTerus semangat 💖`,
    },
  },
];

export const PRESET_TEMPLATES = REPORT_TEMPLATES;

export const getVariableLabel = (variable, lang) => {
  const locale = resolveLocale(lang);
  return variable?.labels?.[locale] || variable?.labelAr || variable?.labelEn || variable?.key || '';
};

export const getPresetTemplateContent = (template, lang) => {
  const locale = resolveLocale(lang);
  return {
    title: template?.names?.[locale] || template?.nameAr || template?.nameEn || '',
    body: template?.texts?.[locale] || template?.textAr || template?.textEn || '',
  };
};
