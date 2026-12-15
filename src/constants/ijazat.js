/* src/constants/ijazat.js */

const tr = (t, key, fallback) =>
  typeof t === 'function' ? t(key, fallback) : fallback;

export const getIjazatOptions = (t) => [
  // 1. الروايات القرآنية الشهيرة
  { id: 'hafs_asim', label: tr(t, 'ijazat.hafsAsim', 'حفص عن عاصم') },
  { id: 'warsh_nafi', label: tr(t, 'ijazat.warshNafi', 'ورش عن نافع') },
  { id: 'qalun_nafi', label: tr(t, 'ijazat.qalunNafi', 'قالون عن نافع') },
  { id: 'duri_abi_amr', label: tr(t, 'ijazat.duriAbiAmr', 'الدوري عن أبي عمرو') },

  // 2. القراءات والجمع
  { id: 'qiraat_sab', label: tr(t, 'ijazat.qiraatSab', 'القراءات السبع') },
  { id: 'qiraat_ashr_sughra', label: tr(t, 'ijazat.qiraatAshrSughra', 'العشر الصغرى (الشاطبية والدرة)') },
  { id: 'qiraat_ashr_kubra', label: tr(t, 'ijazat.qiraatAshrKubra', 'العشر الكبرى (طيبة النشر)') },

  // 3. المتون التجويدية
  { id: 'jazariyyah', label: tr(t, 'ijazat.jazariyyah', 'المقدمة الجزرية') },
  { id: 'tuhfat_atfal', label: tr(t, 'ijazat.tuhfatAtfal', 'تحفة الأطفال') },
  { id: 'shatibiyyah', label: tr(t, 'ijazat.shatibiyyah', 'متن الشاطبية') },

  // 4. إجازات أخرى
  { id: 'other_riwayat', label: tr(t, 'ijazat.otherRiwayat', 'روايات قرآنية أخرى') },
  { id: 'general_sanad', label: tr(t, 'ijazat.generalSanad', 'عامة في الحديث والسنة') }
];

/**
 * دالة مساعدة لجلب تسمية الإجازة المترجمة بناءً على معرفها
 */
export const getIjazaLabel = (ijazaId, t) => {
  const list = getIjazatOptions(t);
  const found = list.find(item => item.id === ijazaId);
  return found ? found.label : (ijazaId || '');
};

export default getIjazatOptions;
