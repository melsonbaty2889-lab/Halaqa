// src/constants/quranReciters.js

// قائمة القراء المعتمدين بروايات مستقرة مع بدائل احتياطية لكل قارئ
export const RECITERS = [
  {
    id: 'alafasy',
    name: 'مشاري العفاسي',
    name_en: 'Mishary Alafasy',
    rewaya: 'حفص عن عاصم',
    rewaya_en: 'Hafs an Asim',
    rewayaKey: 'quran.rewaya.hafs',
    url: 'https://everyayah.com/data/Alafasy_128kbps/',
    cdnEdition: 'ar.alafasy'
  },
  {
    id: 'hussary',
    name: 'محمود خليل الحصري',
    name_en: 'Mahmoud Al-Hussary',
    rewaya: 'حفص عن عاصم',
    rewaya_en: 'Hafs an Asim',
    rewayaKey: 'quran.rewaya.hafs',
    url: 'https://everyayah.com/data/Husary_128kbps/',
    cdnEdition: 'ar.husary'
  },
  {
    id: 'minshawy',
    name: 'محمد صديق المنشاوي',
    name_en: 'Mohamed Siddiq Al-Minshawy',
    rewaya: 'حفص عن عاصم',
    rewaya_en: 'Hafs an Asim',
    rewayaKey: 'quran.rewaya.hafs',
    url: 'https://everyayah.com/data/Minshawy_Mujawwad_192kbps/',
    cdnEdition: 'ar.minshawi'
  },
  {
    id: 'dosari',
    name: 'ياسر الدوسري',
    name_en: 'Yasser Al-Dosari',
    rewaya: 'حفص عن عاصم',
    rewaya_en: 'Hafs an Asim',
    rewayaKey: 'quran.rewaya.hafs',
    url: 'https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/',
    cdnEdition: ''
  },
  {
    id: 'abdulbasit_warsh',
    name: 'عبد الباسط عبد الصمد',
    name_en: 'AbdulBaset AbdulSamad',
    rewaya: 'ورش عن نافع',
    rewaya_en: 'Warsh an Nafi',
    rewayaKey: 'quran.rewaya.warsh',
    url: 'https://everyayah.com/data/Warsh_Abdul_Basit_128kbps/',
    cdnEdition: 'ar.abdulbasitmurattal'
  }
];

// ترجمات القرآن المعتمدة للغات الست في المشروع (ar, en, fr, tr, ur, id)
export const TRANSLATION_LANGS = [
  {
    lang: 'ar',
    code: 'ar.muyassar',
    edition: 'ar.muyassar',
    labelKey: 'quran.lang.ar',
    name: 'العربية (التفسير الميسر)'
  },
  {
    lang: 'en',
    code: 'en.sahih',
    edition: 'en.sahih',
    labelKey: 'quran.lang.en',
    name: 'English'
  },
  {
    lang: 'fr',
    code: 'fr.hamidullah',
    edition: 'fr.hamidullah',
    labelKey: 'quran.lang.fr',
    name: 'Français'
  },
  {
    lang: 'tr',
    code: 'tr.diyanet',
    edition: 'tr.diyanet',
    labelKey: 'quran.lang.tr',
    name: 'Türkçe'
  },
  {
    lang: 'ur',
    code: 'ur.jalandhry',
    edition: 'ur.jalandhry',
    labelKey: 'quran.lang.ur',
    name: 'الأردية'
  },
  {
    lang: 'id',
    code: 'id.indonesian',
    edition: 'id.indonesian',
    labelKey: 'quran.lang.id',
    name: 'Bahasa Indonesia'
  }
];
