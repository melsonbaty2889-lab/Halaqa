// src/constants/countries.js
const LANG_FIELD_MAP = {
  ar: 'nameAr',
  en: 'nameEn',
  fr: 'nameFr',
  tr: 'nameTr',
  ur: 'nameUr',
  id: 'nameId'
};

export const getCountryName = (country, lang = 'ar') => {
  if (!country) return '';
  const normalizedLang = String(lang || 'ar').split('-')[0].toLowerCase();
  const field = LANG_FIELD_MAP[normalizedLang];

  if (field && country[field]) return country[field];
  if (normalizedLang === 'ar' || normalizedLang === 'ur') {
    return country.nameAr || country.nameEn || country.nameFr || country.nameTr || country.nameId || '';
  }
  return country.nameEn || country.nameAr || country.nameFr || country.nameTr || country.nameId || '';
};

export const COUNTRIES_LIST = [
  { code: 'AF', flag: '🇦🇫', dialCode: '+93', timezone: 'Asia/Kabul', nameAr: 'أفغانستان', nameEn: 'Afghanistan', nameFr: 'Afghanistan', nameTr: 'Afganistan', nameUr: 'افغانستان', nameId: 'Afganistan' },
  { code: 'DZ', flag: '🇩🇿', dialCode: '+213', timezone: 'Africa/Algiers', nameAr: 'الجزائر', nameEn: 'Algeria', nameFr: 'Algérie', nameTr: 'Cezayir', nameUr: 'الجزائر', nameId: 'Aljazair' },
  { code: 'AR', flag: '🇦🇷', dialCode: '+54', timezone: 'America/Argentina/Buenos_Aires', nameAr: 'الأرجنتين', nameEn: 'Argentina', nameFr: 'Argentine', nameTr: 'Arjantin', nameUr: 'ارجنٹائن', nameId: 'Argentina' },
  { code: 'AU', flag: '🇦🇺', dialCode: '+61', timezone: 'Australia/Sydney', nameAr: 'أستراليا', nameEn: 'Australia', nameFr: 'Australie', nameTr: 'Avustralya', nameUr: 'آسٹریلیا', nameId: 'Australia' },
  { code: 'AT', flag: '🇦🇹', dialCode: '+43', timezone: 'Europe/Vienna', nameAr: 'النمسا', nameEn: 'Austria', nameFr: 'Autriche', nameTr: 'Avusturya', nameUr: 'آسٹریا', nameId: 'Austria' },
  { code: 'AZ', flag: '🇦🇿', dialCode: '+994', timezone: 'Asia/Baku', nameAr: 'أذربيجان', nameEn: 'Azerbaijan', nameFr: 'Azerbaïdjan', nameTr: 'Azerbaycan', nameUr: 'آذربائیجان', nameId: 'Azerbaijan' },
  { code: 'BH', flag: '🇧🇭', dialCode: '+973', timezone: 'Asia/Bahrain', nameAr: 'البحرين', nameEn: 'Bahrain', nameFr: 'Bahreïn', nameTr: 'Bahreyn', nameUr: 'بحرین', nameId: 'Bahrain' },
  { code: 'BD', flag: '🇧🇩', dialCode: '+880', timezone: 'Asia/Dhaka', nameAr: 'بنغلاديش', nameEn: 'Bangladesh', nameFr: 'Bangladesh', nameTr: 'Bangladeş', nameUr: 'بنگلہ دیش', nameId: 'Bangladesh' },
  { code: 'BE', flag: '🇧🇪', dialCode: '+32', timezone: 'Europe/Brussels', nameAr: 'بلجيكا', nameEn: 'Belgium', nameFr: 'Belgique', nameTr: 'Belçika', nameUr: 'بیلجئیم', nameId: 'Belgia' },
  { code: 'BR', flag: '🇧🇷', dialCode: '+55', timezone: 'America/Sao_Paulo', nameAr: 'البرازيل', nameEn: 'Brazil', nameFr: 'Brésil', nameTr: 'Brezilya', nameUr: 'برازیل', nameId: 'Brasil' },
  { code: 'CA', flag: '🇨🇦', dialCode: '+1', timezone: 'America/Toronto', nameAr: 'كندا', nameEn: 'Canada', nameFr: 'Canada', nameTr: 'Kanada', nameUr: 'کینیڈا', nameId: 'Kanada' },
  { code: 'CN', flag: '🇨🇳', dialCode: '+86', timezone: 'Asia/Shanghai', nameAr: 'الصين', nameEn: 'China', nameFr: 'Chine', nameTr: 'Çin', nameUr: 'چین', nameId: 'Tiongkok' },
  { code: 'KM', flag: '🇰🇲', dialCode: '+269', timezone: 'Indian/Comoro', nameAr: 'جزر القمر', nameEn: 'Comoros', nameFr: 'Comores', nameTr: 'Komorlar', nameUr: 'اتحاد القمری', nameId: 'Komoro' },
  { code: 'DJ', flag: '🇩🇯', dialCode: '+253', timezone: 'Africa/Djibouti', nameAr: 'جيبوتي', nameEn: 'Djibouti', nameFr: 'Djibouti', nameTr: 'Cibuti', nameUr: 'جبوتی', nameId: 'Djibouti' },
  { code: 'EG', flag: '🇪🇬', dialCode: '+20', timezone: 'Africa/Cairo', nameAr: 'مصر', nameEn: 'Egypt', nameFr: 'Égypte', nameTr: 'Mısır', nameUr: 'مصر', nameId: 'Mesir' },
  { code: 'ET', flag: '🇪🇹', dialCode: '+251', timezone: 'Africa/Addis_Ababa', nameAr: 'إثيوبيا', nameEn: 'Ethiopia', nameFr: 'Éthiopie', nameTr: 'Etiyopya', nameUr: 'ایتھوپیا', nameId: 'Ethiopia' },
  { code: 'FI', flag: '🇫🇮', dialCode: '+358', timezone: 'Europe/Helsinki', nameAr: 'فنلندا', nameEn: 'Finland', nameFr: 'Finlande', nameTr: 'Finlandiya', nameUr: 'فن لینڈ', nameId: 'Finlandia' },
  { code: 'FR', flag: '🇫🇷', dialCode: '+33', timezone: 'Europe/Paris', nameAr: 'فرنسا', nameEn: 'France', nameFr: 'France', nameTr: 'Fransa', nameUr: 'فرانس', nameId: 'Prancis' },
  { code: 'DE', flag: '🇩🇪', dialCode: '+49', timezone: 'Europe/Berlin', nameAr: 'ألمانيا', nameEn: 'Germany', nameFr: 'Allemagne', nameTr: 'Almanya', nameUr: 'جرمنی', nameId: 'Jerman' },
  { code: 'GH', flag: '🇬🇭', dialCode: '+233', timezone: 'Africa/Accra', nameAr: 'غانا', nameEn: 'Ghana', nameFr: 'Ghana', nameTr: 'Gana', nameUr: 'گھانا', nameId: 'Ghana' },
  { code: 'IN', flag: '🇮🇳', dialCode: '+91', timezone: 'Asia/Kolkata', nameAr: 'الهند', nameEn: 'India', nameFr: 'Inde', nameTr: 'Hindistan', nameUr: 'بھارت', nameId: 'India' },
  { code: 'ID', flag: '🇮🇩', dialCode: '+62', timezone: 'Asia/Jakarta', nameAr: 'إندونيسيا', nameEn: 'Indonesia', nameFr: 'Indonésie', nameTr: 'Endonezya', nameUr: 'انڈونیشیا', nameId: 'Indonesia' },
  { code: 'IR', flag: '🇮🇷', dialCode: '+98', timezone: 'Asia/Tehran', nameAr: 'إيران', nameEn: 'Iran', nameFr: 'Iran', nameTr: 'İran', nameUr: 'ایران', nameId: 'Iran' },
  { code: 'IQ', flag: '🇮🇶', dialCode: '+964', timezone: 'Asia/Baghdad', nameAr: 'العراق', nameEn: 'Iraq', nameFr: 'Irak', nameTr: 'Irak', nameUr: 'عراق', nameId: 'Irak' },
  { code: 'IT', flag: '🇮🇹', dialCode: '+39', timezone: 'Europe/Rome', nameAr: 'إيطاليا', nameEn: 'Italy', nameFr: 'Italie', nameTr: 'İtalya', nameUr: 'اٹلی', nameId: 'Italia' },
  { code: 'JP', flag: '🇯🇵', dialCode: '+81', timezone: 'Asia/Tokyo', nameAr: 'اليابان', nameEn: 'Japan', nameFr: 'Japon', nameTr: 'Japonya', nameUr: 'جاپان', nameId: 'Jepang' },
  { code: 'JO', flag: '🇯🇴', dialCode: '+962', timezone: 'Asia/Amman', nameAr: 'الأردن', nameEn: 'Jordan', nameFr: 'Jordanie', nameTr: 'Ürdün', nameUr: 'اردن', nameId: 'Yordania' },
  { code: 'KZ', flag: '🇰🇿', dialCode: '+7', timezone: 'Asia/Almaty', nameAr: 'كازاخستان', nameEn: 'Kazakhstan', nameFr: 'Kazakhstan', nameTr: 'Kazakistan', nameUr: 'قازقستان', nameId: 'Kazakhstan' },
  { code: 'KE', flag: '🇰🇪', dialCode: '+254', timezone: 'Africa/Nairobi', nameAr: 'كينيا', nameEn: 'Kenya', nameFr: 'Kenya', nameTr: 'Kenya', nameUr: 'کینیا', nameId: 'Kenya' },
  { code: 'KW', flag: '🇰🇼', dialCode: '+965', timezone: 'Asia/Kuwait', nameAr: 'الكويت', nameEn: 'Kuwait', nameFr: 'Koweït', nameTr: 'Kuveyt', nameUr: 'کویت', nameId: 'Kuwait' },
  { code: 'LB', flag: '🇱🇧', dialCode: '+961', timezone: 'Asia/Beirut', nameAr: 'لبنان', nameEn: 'Lebanon', nameFr: 'Liban', nameTr: 'Lübnan', nameUr: 'لبنان', nameId: 'Lebanon' },
  { code: 'LY', flag: '🇱🇾', dialCode: '+218', timezone: 'Africa/Tripoli', nameAr: 'ليبيا', nameEn: 'Libya', nameFr: 'Libye', nameTr: 'Libya', nameUr: 'لیبیا', nameId: 'Libya' },
  { code: 'MY', flag: '🇲🇾', dialCode: '+60', timezone: 'Asia/Kuala_Lumpur', nameAr: 'ماليزيا', nameEn: 'Malaysia', nameFr: 'Malaisie', nameTr: 'Malezya', nameUr: 'ملائیشیا', nameId: 'Malaysia' },
  { code: 'MR', flag: '🇲🇷', dialCode: '+222', timezone: 'Africa/Nouakchott', nameAr: 'موريتانيا', nameEn: 'Mauritania', nameFr: 'Mauritanie', nameTr: 'Moritanya', nameUr: 'موریتانیہ', nameId: 'Mauritania' },
  { code: 'MX', flag: '🇲🇽', dialCode: '+52', timezone: 'America/Mexico_City', nameAr: 'المكسيك', nameEn: 'Mexico', nameFr: 'Mexique', nameTr: 'Meksika', nameUr: 'میکسیکو', nameId: 'Meksiko' },
  { code: 'MA', flag: '🇲🇦', dialCode: '+212', timezone: 'Africa/Casablanca', nameAr: 'المغرب', nameEn: 'Morocco', nameFr: 'Maroc', nameTr: 'Fas', nameUr: 'مراکش', nameId: 'Maroko' },
  { code: 'NL', flag: '🇳🇱', dialCode: '+31', timezone: 'Europe/Amsterdam', nameAr: 'هولندا', nameEn: 'Netherlands', nameFr: 'Pays-Bas', nameTr: 'Hollanda', nameUr: 'نیدرلینڈز', nameId: 'Belanda' },
  { code: 'NZ', flag: '🇳🇿', dialCode: '+64', timezone: 'Pacific/Auckland', nameAr: 'نيوزيلندا', nameEn: 'New Zealand', nameFr: 'Nouvelle-Zélande', nameTr: 'Yeni Zelanda', nameUr: 'نیوزی لینڈ', nameId: 'Selandia Baru' },
  { code: 'NG', flag: '🇳🇬', dialCode: '+234', timezone: 'Africa/Lagos', nameAr: 'نيجريا', nameEn: 'Nigeria', nameFr: 'Nigéria', nameTr: 'Nijerya', nameUr: 'نائیجیریا', nameId: 'Nigeria' },
  { code: 'NO', flag: '🇳🇴', dialCode: '+47', timezone: 'Europe/Oslo', nameAr: 'النرويج', nameEn: 'Norway', nameFr: 'Norvège', nameTr: 'Norveç', nameUr: 'ناروے', nameId: 'Norwegia' },
  { code: 'OM', flag: '🇴🇲', dialCode: '+968', timezone: 'Asia/Muscat', nameAr: 'عُمان', nameEn: 'Oman', nameFr: 'Oman', nameTr: 'Umman', nameUr: 'عمان', nameId: 'Oman' },
  { code: 'PK', flag: '🇵🇰', dialCode: '+92', timezone: 'Asia/Karachi', nameAr: 'باكستان', nameEn: 'Pakistan', nameFr: 'Pakistan', nameTr: 'Pakistan', nameUr: 'پاکستان', nameId: 'Pakistan' },
  { code: 'PS', flag: '🇵🇸', dialCode: '+970', timezone: 'Asia/Gaza', nameAr: 'فلسطين', nameEn: 'Palestine', nameFr: 'Palestine', nameTr: 'Filistin', nameUr: 'فلسطین', nameId: 'Palestina' },
  { code: 'QA', flag: '🇶🇦', dialCode: '+974', timezone: 'Asia/Qatar', nameAr: 'قطر', nameEn: 'Qatar', nameFr: 'Qatar', nameTr: 'Katar', nameUr: 'قطر', nameId: 'Qatar' },
  { code: 'RU', flag: '🇷🇺', dialCode: '+7', timezone: 'Europe/Moscow', nameAr: 'روسيا', nameEn: 'Russia', nameFr: 'Russie', nameTr: 'Rusya', nameUr: 'روس', nameId: 'Rusia' },
  { code: 'SA', flag: '🇸🇦', dialCode: '+966', timezone: 'Asia/Riyadh', nameAr: 'المملكة العربية السعودية', nameEn: 'Saudi Arabia', nameFr: 'Arabie saoudite', nameTr: 'Suudi Arabistan', nameUr: 'سعودی عرب', nameId: 'Arab Saudi' },
  { code: 'SN', flag: '🇸🇳', dialCode: '+221', timezone: 'Africa/Dakar', nameAr: 'السنغال', nameEn: 'Senegal', nameFr: 'Sénégal', nameTr: 'Senegal', nameUr: 'سینیگال', nameId: 'Senegal' },
  { code: 'SG', flag: '🇸🇬', dialCode: '+65', timezone: 'Asia/Singapore', nameAr: 'سنغافورة', nameEn: 'Singapore', nameFr: 'Singapour', nameTr: 'Singapur', nameUr: 'سنگاپور', nameId: 'Singapura' },
  { code: 'SO', flag: '🇸🇴', dialCode: '+252', timezone: 'Africa/Mogadishu', nameAr: 'الصومال', nameEn: 'Somalia', nameFr: 'Somalie', nameTr: 'Somali', nameUr: 'صومالیہ', nameId: 'Somalia' },
  { code: 'ZA', flag: '🇿🇦', dialCode: '+27', timezone: 'Africa/Johannesburg', nameAr: 'جنوب أفريقيا', nameEn: 'South Africa', nameFr: 'Afrique du Sud', nameTr: 'Güney Afrika', nameUr: 'جنوبی افریقہ', nameId: 'Afrika Selatan' },
  { code: 'KR', flag: '🇰🇷', dialCode: '+82', timezone: 'Asia/Seoul', nameAr: 'كوريا الجنوبية', nameEn: 'South Korea', nameFr: 'Corée du Sud', nameTr: 'Güney Kore', nameUr: 'جنوبی کوریا', nameId: 'Korea Selatan' },
  { code: 'ES', flag: '🇪🇸', dialCode: '+34', timezone: 'Europe/Madrid', nameAr: 'إسبانيا', nameEn: 'Spain', nameFr: 'Espagne', nameTr: 'İspanya', nameUr: 'اسپین', nameId: 'Spanyol' },
  { code: 'SD', flag: '🇸🇩', dialCode: '+249', timezone: 'Africa/Khartoum', nameAr: 'السودان', nameEn: 'Sudan', nameFr: 'Soudan', nameTr: 'Sudan', nameUr: 'سوڈان', nameId: 'Sudan' },
  { code: 'SE', flag: '🇸🇪', dialCode: '+46', timezone: 'Europe/Stockholm', nameAr: 'السويد', nameEn: 'Sweden', nameFr: 'Suède', nameTr: 'İsveç', nameUr: 'سویڈن', nameId: 'Swedia' },
  { code: 'CH', flag: '🇨🇭', dialCode: '+41', timezone: 'Europe/Zurich', nameAr: 'سويسرا', nameEn: 'Switzerland', nameFr: 'Suisse', nameTr: 'İsviçre', nameUr: 'سوئٹزرلینڈ', nameId: 'Swiss' },
  { code: 'SY', flag: '🇸🇾', dialCode: '+963', timezone: 'Asia/Damascus', nameAr: 'سوريا', nameEn: 'Syria', nameFr: 'Syrie', nameTr: 'Suriye', nameUr: 'شام', nameId: 'Suriah' },
  { code: 'TN', flag: '🇹🇳', dialCode: '+216', timezone: 'Africa/Tunis', nameAr: 'تونس', nameEn: 'Tunisia', nameFr: 'Tunisie', nameTr: 'Tunus', nameUr: 'تونس', nameId: 'Tunisia' },
  { code: 'TR', flag: '🇹🇷', dialCode: '+90', timezone: 'Europe/Istanbul', nameAr: 'تركيا', nameEn: 'Turkey', nameFr: 'Turquie', nameTr: 'Türkiye', nameUr: 'ترکی', nameId: 'Turki' },
  { code: 'AE', flag: '🇦🇪', dialCode: '+971', timezone: 'Asia/Dubai', nameAr: 'الإمارات العربية المتحدة', nameEn: 'United Arab Emirates', nameFr: 'Émirats arabes unis', nameTr: 'Birleşik Arap Emirlikleri', nameUr: 'متحدہ عرب امارات', nameId: 'Uni Emirat Arab' },
  { code: 'GB', flag: '🇬🇧', dialCode: '+44', timezone: 'Europe/London', nameAr: 'المملكة المتحدة', nameEn: 'United Kingdom', nameFr: 'Royaume-Uni', nameTr: 'Birleşik Krallık', nameUr: 'مملکت متحدہ', nameId: 'Inggris Raya' },
  { code: 'US', flag: '🇺🇸', dialCode: '+1', timezone: 'America/New_York', nameAr: 'الولايات المتحدة الأمريكية', nameEn: 'United States', nameFr: 'États-Unis', nameTr: 'Amerika Birleşik Devletleri', nameUr: 'ریاستہائے متحدہ', nameId: 'Amerika Serikat' },
  { code: 'UZ', flag: '🇺🇿', dialCode: '+998', timezone: 'Asia/Tashkent', nameAr: 'أوزبكستان', nameEn: 'Uzbekistan', nameFr: 'Ouzbékistan', nameTr: 'Özbekistan', nameUr: 'ازبکستان', nameId: 'Uzbekistan' },
  { code: 'YE', flag: '🇾🇪', dialCode: '+967', timezone: 'Asia/Aden', nameAr: 'اليمن', nameEn: 'Yemen', nameFr: 'Yémen', nameTr: 'Yemen', nameUr: 'یمن', nameId: 'Yaman' },
  { code: 'ML', flag: '🇲🇱', dialCode: '+223', timezone: 'Africa/Bamako', nameAr: 'مالي', nameEn: 'Mali', nameFr: 'Mali', nameTr: 'Mali', nameUr: 'مالی', nameId: 'Mali' },
  { code: 'NE', flag: '🇳🇪', dialCode: '+227', timezone: 'Africa/Niamey', nameAr: 'النيجر', nameEn: 'Niger', nameFr: 'Niger', nameTr: 'Nijer', nameUr: 'نائجر', nameId: 'Niger' }
];

export const COUNTRIES_MAP = COUNTRIES_LIST.reduce((acc, curr) => {
  acc[curr.code] = curr;
  return acc;
}, {});

export const COUNTRIES = COUNTRIES_LIST;
export default COUNTRIES_LIST;
