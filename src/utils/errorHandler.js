/**
 * مكتبة معالجة وترجمة الأخطاء المركزية
 * تطبيق سمارت حلقة (Smart Halaqa)
 */

const SUPPORTED_LANGS = ['ar', 'en', 'fr', 'tr', 'ur', 'id'];

const normalizeLang = (langOrFlag) => {
  if (typeof langOrFlag === 'boolean') {
    return langOrFlag ? 'ar' : 'en';
  }
  const clean = String(langOrFlag || 'ar').split('-')[0].toLowerCase();
  return SUPPORTED_LANGS.includes(clean) ? clean : 'en';
};

const ERROR_DICTIONARY = {
  email_not_confirmed: {
    ar: 'يرجى تفعيل بريدك الإلكتروني أولاً عبر الرابط المرسل لبريدك',
    en: 'Please verify your email address first via the link sent to your inbox',
    fr: 'Veuillez d’abord vérifier votre adresse e-mail via le lien envoyé dans votre boîte de réception',
    tr: 'Lütfen önce gelen kutunuza gönderilen bağlantı üzerinden e-posta adresinizi doğrulayın',
    ur: 'براہ کرم پہلے اپنے ان باکس میں بھیجے گئے لنک کے ذریعے اپنا ای میل ایڈریس تصدیق کریں',
    id: 'Silakan verifikasi alamat email Anda terlebih dahulu melalui tautan yang dikirim ke kotak masuk Anda',
  },
  invalid_credentials: {
    ar: 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
    en: 'Invalid email or password',
    fr: 'Adresse e-mail ou mot de passe incorrect',
    tr: 'E-posta adresi veya şifre hatalı',
    ur: 'ای میل یا پاس ورڈ درست نہیں ہے',
    id: 'Email atau kata sandi salah',
  },
  user_already_registered: {
    ar: 'هذا البريد الإلكتروني مسجل بالفعل لدينا',
    en: 'This email is already registered',
    fr: 'Cette adresse e-mail est déjà enregistrée',
    tr: 'Bu e-posta adresi zaten kayıtlı',
    ur: 'یہ ای میل پہلے سے رجسٹرڈ ہے',
    id: 'Email ini sudah terdaftar',
  },
  weak_password: {
    ar: 'كلمة المرور يجب أن لا تقل عن 6 أحرف أو أرقام',
    en: 'Password should be at least 6 characters long',
    fr: 'Le mot de passe doit contenir au moins 6 caractères',
    tr: 'Şifre en az 6 karakter uzunluğunda olmalıdır',
    ur: 'پاس ورڈ کم از کم 6 حروف کا ہونا چاہیے',
    id: 'Kata sandi harus terdiri dari minimal 6 karakter',
  },
  invalid_email: {
    ar: 'صيغة البريد الإلكتروني غير صالحة',
    en: 'Invalid email address format',
    fr: 'Format d’adresse e-mail invalide',
    tr: 'Geçersiz e-posta adresi biçimi',
    ur: 'ای میل ایڈریس کا طریقہ کار درست نہیں ہے',
    id: 'Format alamat email tidak valid',
  },
  network_error: {
    ar: 'تعذر الاتصال بالخادم. يرجى التحقق من الاتصال بالإنترنت',
    en: 'Failed to connect to server. Check your internet connection',
    fr: 'Impossible de se connecter au serveur. Vérifiez votre connexion internet',
    tr: 'Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin',
    ur: 'سرور سے رابطہ قائم نہیں ہو سکا۔ اپنا انٹرنیٹ کنکشن چیک کریں',
    id: 'Gagal terhubung ke server. Periksa koneksi internet Anda',
  },
  json_error: {
    ar: 'حدث خطأ في استجابة الخادم. يرجى إعادة المحاولة',
    en: 'Server response error. Please try again',
    fr: 'Erreur de réponse du serveur. Veuillez réessayer',
    tr: 'Sunucu yanıt hatası. Lütfen tekrar deneyin',
    ur: 'سرور کے جواب میں خرابی پیش آئی۔ براہ کرم دوبارہ کوشش کریں',
    id: 'Terjadi kesalahan respons server. Silakan coba lagi',
  },
  not_found: {
    ar: 'العنصر أو المورد المطلوب غير موجود',
    en: 'The requested resource was not found',
    fr: 'La ressource demandée est introuvable',
    tr: 'İstenen kaynak bulunamadı',
    ur: 'مطلوبہ وسیلہ نہیں ملا',
    id: 'Sumber daya yang diminta tidak ditemukan',
  },
  duplicate_record: {
    ar: 'هذا السجل موجود بالفعل ومكرر',
    en: 'This record already exists',
    fr: 'Cet enregistrement existe déjà',
    tr: 'Bu kayıt zaten mevcut',
    ur: 'یہ ریکارڈ پہلے سے موجود ہے',
    id: 'Data ini sudah ada',
  },
};

const FALLBACK_MESSAGES = {
  ar: 'حدث خطأ غير متوقع. يرجى المحاولة لاحقاً أو مراجعة الدعم الفني',
  en: 'An unexpected error occurred. Please try again or contact support',
  fr: 'Une erreur inattendue s’est produite. Veuillez réessayer ou contacter le support',
  tr: 'Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin veya destek ile iletişime geçin',
  ur: 'ایک غیر متوقع خرابی پیش آئی۔ براہ کرم دوبارہ کوشش کریں یا سپورٹ سے رابطہ کریں',
  id: 'Terjadi kesalahan tak terduga. Silakan coba lagi atau hubungi dukungan',
};

const detectErrorKey = (rawMessage = '', rawCode = '') => {
  const text = `${rawCode} ${rawMessage}`.toLowerCase();

  if (text.includes('email not confirmed') || text.includes('email_not_confirmed')) {
    return 'email_not_confirmed';
  }
  if (text.includes('invalid login credentials') || text.includes('invalid_credentials')) {
    return 'invalid_credentials';
  }
  if (
    text.includes('user already registered') ||
    text.includes('already registered') ||
    text.includes('user_already_exists')
  ) {
    return 'user_already_registered';
  }
  if (text.includes('password should be at least') || text.includes('weak_password')) {
    return 'weak_password';
  }
  if (text.includes('invalid email') || text.includes('validation_failed')) {
    return 'invalid_email';
  }
  if (text.includes('failed to fetch') || text.includes('network')) {
    return 'network_error';
  }
  if (text.includes('unexpected end of json')) {
    return 'json_error';
  }
  if (text.includes('pgrst116') || text.includes('not found')) {
    return 'not_found';
  }
  if (text.includes('23505') || text.includes('duplicate')) {
    return 'duplicate_record';
  }

  return null;
};

export const handleError = (error, context = 'General', langOrFlag = 'ar') => {
  const langKey = normalizeLang(langOrFlag);
  const rawMessage = error?.message || (typeof error === 'string' ? error : '');
  const rawCode = error?.code || '';

  const matchedKey = detectErrorKey(rawMessage, rawCode);
  const userMessage = matchedKey
    ? ERROR_DICTIONARY[matchedKey][langKey] || ERROR_DICTIONARY[matchedKey].en
    : FALLBACK_MESSAGES[langKey] || FALLBACK_MESSAGES.en;

  console.error(`[${context}] Error:`, {
    rawMessage,
    rawCode,
    langKey,
    fullError: error,
    timestamp: new Date().toISOString(),
  });

  return userMessage;
};

export const handleDatabaseError = (error, operation = 'operation', lang = 'ar') => {
  const langKey = normalizeLang(lang);
  const isAr = langKey === 'ar';

  const operationNames = {
    insert: isAr ? 'إضافة' : 'adding',
    update: isAr ? 'تحديث' : 'updating',
    delete: isAr ? 'حذف' : 'deleting',
    fetch: isAr ? 'جلب' : 'fetching',
  };

  const opName = operationNames[operation] || operation;
  const translatedError = handleError(error, `Database:${operation}`, langKey);

  return isAr
    ? `خطأ أثناء ${opName} البيانات: ${translatedError}`
    : `Error while ${opName} data: ${translatedError}`;
};

export const silentError = (error, context = 'Background', fallback = null) => {
  console.warn(`[${context}] Silent Error Caught:`, error);
  if (typeof fallback === 'function') {
    try {
      fallback();
    } catch (e) {
      console.error(`Fallback execution failed in ${context}:`, e);
    }
  }
};

export const handleAuthError = (error, lang = 'ar') => {
  return handleError(error, 'Auth', lang);
};

export default handleError;
