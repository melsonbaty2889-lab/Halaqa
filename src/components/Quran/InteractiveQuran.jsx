// src/components/Quran/InteractiveQuran.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Book,
  Play,
  Pause,
  ChevronRight,
  ChevronLeft,
  BookOpen,
  UserCheck,
  Sparkles,
  Loader2,
  Globe,
  FileText,
  Image as ImageIcon,
  Mic
} from 'lucide-react';
import { RECITERS, TRANSLATION_LANGS } from '@/constants/quranReciters';
import { toArabicIndic, cleanAyahText } from '@/utils/quranUtils';
import MushafPageViewer from '@/components/Quran/MushafPageViewer';
import QuranSelectionModals from '@/components/Quran/QuranSelectionModals';
import AiRecitation from '@/components/Quran/AiRecitation';

export default function InteractiveQuran({
  academyId,
  students = [],
  session,
  userRole = 'student',
  isRtl: propIsRtl
}) {
  const { t, i18n } = useTranslation();
  const isRtl = typeof propIsRtl === 'boolean' ? propIsRtl : i18n?.dir ? i18n.dir() === 'rtl' : i18n.language === 'ar';

  const [selectedSurah, setSelectedSurah] = useState(1);
  const [selectedPage, setSelectedPage] = useState(1);

  const [selectedReciter, setSelectedReciter] = useState(RECITERS[0]);
  const [selectedTranslation, setSelectedTranslation] = useState(TRANSLATION_LANGS[1]?.code || TRANSLATION_LANGS[0].code);
  const [surahsList, setSurahsList] = useState([]);
  const [surahDetail, setSurahDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  // أنماط العرض: quran (نصي), page (صفحات المصحف المصور), tafsir, translation, ai_recitation
  const [viewMode, setViewMode] = useState('quran');
  const [tafsirData, setTafsirData] = useState({});
  const [translationData, setTranslationData] = useState({});
  const [loadingExtra, setLoadingExtra] = useState(false);

  const [recitationMode, setRecitationMode] = useState(false);
  const [hiddenAyahs, setHiddenAyahs] = useState({});

  const [showSurahModal, setShowSurahModal] = useState(false);
  const [showReciterModal, setShowReciterModal] = useState(false);
  const [searchSurahQuery, setSearchSurahQuery] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    const currentLang = String(i18n?.language || '').slice(0, 2).toLowerCase();
    const matched = TRANSLATION_LANGS.find((item) => item.lang === currentLang);
    if (matched) {
      setSelectedTranslation(matched.code);
    }
  }, [i18n?.language]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (!document.querySelector('link[data-quran-amiri="true"]')) {
      const link = document.createElement('link');
      link.href = 'https://fonts.googleapis.com/css2?family=Amiri+Quran&display=swap';
      link.rel = 'stylesheet';
      link.setAttribute('data-quran-amiri', 'true');
      document.head.appendChild(link);
    }
  }, []);

  // تصحيح أسماء السور وضبط الفاتحة
  const formatSurahName = (surahNumber, originalName, englishName) => {
    if (!isRtl && englishName) return englishName;
    if (surahNumber === 1) return t('quran.fatiha', 'سورة الفاتحة');
    if (!originalName) return '';
    const cleaned = originalName
      .replace(/([^\u0621-\u064A\u0660-\u0669\s])/g, '')
      .replace(/^سورة\s+/, '')
      .trim();
    return `سورة ${cleaned}`;
  };

  const getReciterLabel = (reciter) => {
    const name = isRtl ? reciter.name : reciter.name_en;
    const rewaya = isRtl
      ? reciter.rewaya
      : t(reciter.rewayaKey, reciter.rewaya_en || reciter.rewaya);
    return `${name} (${rewaya})`;
  };

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlaying(false);
  };

  useEffect(() => {
    fetch('https://api.alquran.cloud/v1/surah')
      .then((res) => res.json())
      .then((data) => {
        if (data?.code === 200) setSurahsList(data.data || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    stopAudio();
    setHiddenAyahs({});

    fetch(`https://api.alquran.cloud/v1/surah/${selectedSurah}/quran-uthmani`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data?.code === 200) {
          setSurahDetail(data.data);
          if (data.data?.ayahs && data.data.ayahs.length > 0) {
            setSelectedPage(data.data.ayahs[0].page);
          }
        }
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedSurah]);

  useEffect(() => {
    let active = true;
    if (viewMode === 'tafsir' && !tafsirData[selectedSurah]) {
      setLoadingExtra(true);
      fetch(`https://api.alquran.cloud/v1/surah/${selectedSurah}/ar.muyassar`)
        .then((res) => res.json())
        .then((data) => {
          if (!active) return;
          if (data?.code === 200) {
            setTafsirData((prev) => ({ ...prev, [selectedSurah]: data.data?.ayahs || [] }));
          }
          setLoadingExtra(false);
        })
        .catch(() => {
          if (active) setLoadingExtra(false);
        });
    } else if (viewMode === 'translation' && !translationData[`${selectedSurah}_${selectedTranslation}`]) {
      setLoadingExtra(true);
      fetch(`https://api.alquran.cloud/v1/surah/${selectedSurah}/${selectedTranslation}`)
        .then((res) => res.json())
        .then((data) => {
          if (!active) return;
          if (data?.code === 200) {
            setTranslationData((prev) => ({
              ...prev,
              [`${selectedSurah}_${selectedTranslation}`]: data.data?.ayahs || []
            }));
          }
          setLoadingExtra(false);
        })
        .catch(() => {
          if (active) setLoadingExtra(false);
        });
    }
    return () => {
      active = false;
    };
  }, [viewMode, selectedSurah, selectedTranslation, tafsirData, translationData]);

  const playAyahAudio = (ayahNumberInSurah = 1, allowFallbackAyah = true) => {
    const surahStr = String(selectedSurah).padStart(3, '0');
    const ayahStr = String(ayahNumberInSurah).padStart(3, '0');
    const url = `${selectedReciter.url}${surahStr}${ayahStr}.mp3`;
    const audio = new Audio(url);
    audioRef.current = audio;

    audio
      .play()
      .then(() => {
        setIsPlaying(true);
      })
      .catch(() => {
        if (allowFallbackAyah && ayahNumberInSurah === 1) {
          playAyahAudio(2, false);
        } else {
          stopAudio();
        }
      });

    audio.onended = () => setIsPlaying(false);
    audio.onerror = () => {
      if (allowFallbackAyah && ayahNumberInSurah === 1) {
        playAyahAudio(2, false);
      } else {
        stopAudio();
      }
    };
  };

  const toggleAudio = () => {
    if (isPlaying) {
      stopAudio();
    } else {
      playAyahAudio(1, true);
    }
  };

  const toggleAyahVisibility = (ayahNum) => {
    if (!recitationMode) return;
    setHiddenAyahs((prev) => ({ ...prev, [ayahNum]: !prev[ayahNum] }));
  };

  const currentSurahObj = surahsList.find((s) => s.number === selectedSurah);
  const filteredSurahs = surahsList.filter((s) => {
    const formatted = formatSurahName(s.number, s.name, s.englishName);
    const query = searchSurahQuery.trim().toLowerCase();
    return (
      formatted.toLowerCase().includes(query) ||
      String(s.number).includes(query) ||
      String(s.englishName || '').toLowerCase().includes(query)
    );
  });

  return (
    <div
      className="flex flex-col h-full bg-semantic-surfaceCard backdrop-blur-md text-semantic-textPrimary p-3 md:p-6 rounded-3xl border border-semantic-borderCard shadow-main gap-5 font-cairo max-w-5xl mx-auto"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* لوحة التحكم العليا */}
      <div className="bg-semantic-surfaceSecondary backdrop-blur-md p-4 md:p-5 rounded-2xl border border-semantic-borderCard shadow-main flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-semantic-surfaceInput border border-semantic-borderCard flex items-center justify-center text-semantic-actionPrimary shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base md:text-lg font-bold text-semantic-textPrimary">
                {t('quran.title', 'المصحف والتسميع التفاعلي')}
              </h1>
              <p className="text-xs text-semantic-textSecondary font-normal">
                {t('quran.subtitle', 'تلاوات معتمدة بروايات مختلفة، والمصحف المصور المعتمد')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRecitationMode(!recitationMode)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer shrink-0 whitespace-nowrap ${
              recitationMode
                ? 'bg-semantic-actionPrimary text-semantic-textPrimary border border-semantic-actionPrimary shadow-main'
                : 'bg-semantic-surfaceInput border border-semantic-borderInput text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <Sparkles className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
            <span>
              {recitationMode
                ? t('quran.testModeActive', 'وضع التسميع نشط')
                : t('quran.testMemory', 'اختبار التسميع')}
            </span>
          </button>
        </div>

        {/* أزرار اختيار السورة والقارئ والرواية */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-semantic-borderCard">
          <button
            type="button"
            onClick={() => setShowSurahModal(true)}
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-semantic-surfaceInput border border-semantic-borderInput text-xs text-semantic-textPrimary hover:border-semantic-borderHover transition cursor-pointer min-w-0"
          >
            <span className="flex items-center gap-2 min-w-0 flex-1">
              <Book className="w-4 h-4 text-semantic-success shrink-0" />
              <span className="truncate font-medium">
                {currentSurahObj
                  ? formatSurahName(currentSurahObj.number, currentSurahObj.name, currentSurahObj.englishName)
                  : t('quran.selectSurah', 'اختر السورة')}
              </span>
            </span>
            <ChevronRight className={`w-3.5 h-3.5 text-semantic-textMuted shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setShowReciterModal(true)}
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-semantic-surfaceInput border border-semantic-borderInput text-xs text-semantic-textPrimary hover:border-semantic-borderHover transition cursor-pointer min-w-0"
          >
            <span className="flex items-center gap-2 min-w-0 flex-1">
              <UserCheck className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
              <span className="truncate font-medium">
                {getReciterLabel(selectedReciter)}
              </span>
            </span>
            <ChevronRight className={`w-3.5 h-3.5 text-semantic-textMuted shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
          </button>

          <button
            type="button"
            onClick={toggleAudio}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              isPlaying
                ? 'bg-semantic-actionPrimaryHover text-semantic-textPrimary shadow-main'
                : 'bg-semantic-surfaceInput border border-semantic-actionPrimary/40 text-semantic-actionPrimary hover:bg-semantic-surfaceSecondary'
            }`}
          >
            {isPlaying ? <Pause className="w-4 h-4 shrink-0" /> : <Play className="w-4 h-4 fill-current shrink-0" />}
            <span>
              {isPlaying
                ? t('quran.pauseAudio', 'إيقاف التلاوة')
                : t('quran.playAudio', 'تشغيل التلاوة')}
            </span>
          </button>
        </div>
      </div>

      {/* تبويب أنواع العرض والتسميع الذكي */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-semantic-surfaceSecondary backdrop-blur-md p-1.5 rounded-2xl border border-semantic-borderCard w-full">
        <div className="flex items-center gap-1.5 w-full overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setViewMode('quran')}
            className={`shrink-0 sm:flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
              viewMode === 'quran'
                ? 'bg-semantic-actionPrimary text-semantic-textPrimary border border-semantic-actionPrimary'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>{t('quran.uthmaniView', 'الرسم العثماني')}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('page')}
            className={`shrink-0 sm:flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
              viewMode === 'page'
                ? 'bg-semantic-actionPrimary text-semantic-textPrimary border border-semantic-actionPrimary'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{t('quran.mushafPageTab', 'المصحف المصور')}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('tafsir')}
            className={`shrink-0 sm:flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
              viewMode === 'tafsir'
                ? 'bg-semantic-actionPrimary text-semantic-textPrimary border border-semantic-actionPrimary'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>{t('quran.tafsirView', 'التفسير الميسر')}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('translation')}
            className={`shrink-0 sm:flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
              viewMode === 'translation'
                ? 'bg-semantic-actionPrimary text-semantic-textPrimary border border-semantic-actionPrimary'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span>{t('quran.translationView', 'الترجمة')}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('ai_recitation')}
            className={`shrink-0 sm:flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
              viewMode === 'ai_recitation'
                ? 'bg-semantic-actionPrimary text-semantic-textPrimary border border-semantic-actionPrimary'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <Mic className="w-3.5 h-3.5 shrink-0" />
            <span>{t('quran.aiRecitationTab', 'التسميع الذكي')}</span>
          </button>
        </div>

        {viewMode === 'translation' && (
          <div className="flex items-center gap-1 bg-semantic-surfaceInput p-1 rounded-xl border border-semantic-borderInput text-xs w-full sm:w-auto justify-end flex-wrap shrink-0">
            {TRANSLATION_LANGS.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setSelectedTranslation(lang.code)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer whitespace-nowrap ${
                  selectedTranslation === lang.code
                    ? 'bg-semantic-actionPrimary text-semantic-textPrimary font-bold'
                    : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
                }`}
              >
                {t(lang.labelKey, lang.name)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* العرض الرئيسي */}
      {viewMode === 'ai_recitation' ? (
        <div className="flex-1 overflow-y-auto">
          <AiRecitation
            academyId={academyId}
            students={students}
            session={session}
            userRole={userRole}
            isRtl={isRtl}
            initialSurah={selectedSurah}
          />
        </div>
      ) : (
        <div className="flex-1 bg-semantic-surfaceSecondary/60 backdrop-blur-md rounded-3xl border border-semantic-borderCard p-4 md:p-6 overflow-y-auto max-h-[580px] flex flex-col items-center">
          {loading || loadingExtra ? (
            <div className="flex flex-col items-center justify-center my-auto gap-3 text-semantic-textSecondary py-12">
              <Loader2 className="w-8 h-8 animate-spin text-semantic-actionPrimary" />
              <span className="text-xs font-semibold">
                {t('common.loading', 'جاري التحميل...')}
              </span>
            </div>
          ) : (
            <div className="max-w-3xl w-full">
              {/* عنوان السورة والمعلومات */}
              <div className="text-center pb-6 mb-6 border-b border-semantic-borderCard">
                <h2 className="text-2xl md:text-3xl font-bold text-semantic-actionPrimary mb-2">
                  {formatSurahName(surahDetail?.number, surahDetail?.name, surahDetail?.englishName)}
                </h2>
                <div className="flex items-center justify-center gap-3 text-xs text-semantic-textSecondary font-medium">
                  <span>
                    {t('quran.revelationType', 'النوع:')}{' '}
                    <strong className="text-semantic-success">
                      {surahDetail?.revelationType === 'Meccan'
                        ? t('quran.meccan', 'مكيّة')
                        : t('quran.medinan', 'مدنيّة')}
                    </strong>
                  </span>
                  <span>•</span>
                  <span>
                    {t('quran.ayahsCount', 'عدد الآيات:')}{' '}
                    <strong className="text-semantic-success">
                      {isRtl ? toArabicIndic(surahDetail?.numberOfAyahs) : surahDetail?.numberOfAyahs}
                    </strong>
                  </span>
                </div>

                {selectedSurah !== 9 && viewMode !== 'page' && (
                  <div
                    className="text-2xl md:text-3xl text-semantic-textPrimary mt-5 tracking-wide"
                    style={{ fontFamily: "'Amiri Quran', serif" }}
                    dir="rtl"
                  >
                    بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                  </div>
                )}
              </div>

              {/* عرض المصحف المصور */}
              {viewMode === 'page' && (
                <MushafPageViewer
                  selectedPage={selectedPage}
                  onChangePage={setSelectedPage}
                  isRtl={isRtl}
                  t={t}
                />
         r-semantic-borderInput text-xs text-semantic-textPrimary hover:border-semantic-borderHover transition cursor-pointer min-w-0"
          >
            <span className="flex items-center gap-2 min-w-0 flex-1">
              <Book className="w-4 h-4 text-semantic-success shrink-0" />
              <span className="truncate font-medium">
                {currentSurahObj
                  ? formatSurahName(currentSurahObj.number, currentSurahObj.name, currentSurahObj.englishName)
                  : t('quran.selectSurah', 'اختر السورة')}
              </span>
            </span>
            <ChevronRight className={`w-3.5 h-3.5 text-semantic-textMuted shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setShowReciterModal(true)}
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-semantic-surfaceInput border border-semantic-borderInput text-xs text-semantic-textPrimary hover:border-semantic-borderHover transition cursor-pointer min-w-0"
          >
            <span className="flex items-center gap-2 min-w-0 flex-1">
              <UserCheck className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
              <span className="truncate font-medium">
                {getReciterLabel(selectedReciter)}
              </span>
            </span>
            <ChevronRight className={`w-3.5 h-3.5 text-semantic-textMuted shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
          </button>

          <button
            type="button"
            onClick={toggleAudio}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              isPlaying
                ? 'bg-semantic-actionPrimaryHover text-semantic-textPrimary shadow-main'
                : 'bg-semantic-surfaceInput border border-semantic-actionPrimary/40 text-semantic-actionPrimary hover:bg-semantic-surfaceSecondary'
            }`}
          >
            {isPlaying ? <Pause className="w-4 h-4 shrink-0" /> : <Play className="w-4 h-4 fill-current shrink-0" />}
            <span>
              {isPlaying
                ? t('quran.pauseAudio', 'إيقاف التلاوة')
                : t('quran.playAudio', 'تشغيل التلاوة')}
            </span>
          </button>
        </div>
      </div>

      {/* تبويب أنواع العرض والتسميع الذكي */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-semantic-surfaceSecondary backdrop-blur-md p-1.5 rounded-2xl border border-semantic-borderCard w-full">
        <div className="flex items-center gap-1.5 w-full overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setViewMode('quran')}
            className={`shrink-0 sm:flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
              viewMode === 'quran'
                ? 'bg-semantic-actionPrimary text-semantic-textPrimary border border-semantic-actionPrimary'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>{t('quran.uthmaniView', 'الرسم العثماني')}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('page')}
            className={`shrink-0 sm:flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
              viewMode === 'page'
                ? 'bg-semantic-actionPrimary text-semantic-textPrimary border border-semantic-actionPrimary'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{t('quran.mushafPageTab', 'المصحف المصور')}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('tafsir')}
            className={`shrink-0 sm:flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
              viewMode === 'tafsir'
                ? 'bg-semantic-actionPrimary text-semantic-textPrimary border border-semantic-actionPrimary'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>{t('quran.tafsirView', 'التفسير الميسر')}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('translation')}
            className={`shrink-0 sm:flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
              viewMode === 'translation'
                ? 'bg-semantic-actionPrimary text-semantic-textPrimary border border-semantic-actionPrimary'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span>{t('quran.translationView', 'الترجمة')}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('ai_recitation')}
            className={`shrink-0 sm:flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
              viewMode === 'ai_recitation'
                ? 'bg-semantic-actionPrimary text-semantic-textPrimary border border-semantic-actionPrimary'
                : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
            }`}
          >
            <Mic className="w-3.5 h-3.5 shrink-0" />
            <span>{t('quran.aiRecitationTab', 'التسميع الذكي')}</span>
          </button>
        </div>

        {viewMode === 'translation' && (
          <div className="flex items-center gap-1 bg-semantic-surfaceInput p-1 rounded-xl border border-semantic-borderInput text-xs w-full sm:w-auto justify-end flex-wrap shrink-0">
            {TRANSLATION_LANGS.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setSelectedTranslation(lang.code)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer whitespace-nowrap ${
                  selectedTranslation === lang.code
                    ? 'bg-semantic-actionPrimary text-semantic-textPrimary font-bold'
                    : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
                }`}
              >
                {t(lang.labelKey, lang.name)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* العرض الرئيسي */}
      {viewMode === 'ai_recitation' ? (
        <div className="flex-1 overflow-y-auto">
          <AiRecitation
            academyId={academyId}
            students={students}
            session={session}
            userRole={userRole}
            isRtl={isRtl}
          />
        </div>
      ) : (
        <div className="flex-1 bg-semantic-surfaceSecondary/60 backdrop-blur-md rounded-3xl border border-semantic-borderCard p-4 md:p-6 overflow-y-auto max-h-[580px] flex flex-col items-center">
          {loading || loadingExtra ? (
            <div className="flex flex-col items-center justify-center my-auto gap-3 text-semantic-textSecondary py-12">
              <Loader2 className="w-8 h-8 animate-spin text-semantic-actionPrimary" />
              <span className="text-xs font-semibold">
                {t('common.loading', 'جاري التحميل...')}
              </span>
            </div>
          ) : (
            <div className="max-w-3xl w-full">
              {/* عنوان السورة والمعلومات */}
              <div className="text-center pb-6 mb-6 border-b border-semantic-borderCard">
                <h2 className="text-2xl md:text-3xl font-bold text-semantic-actionPrimary mb-2">
                  {formatSurahName(surahDetail?.number, surahDetail?.name, surahDetail?.englishName)}
                </h2>
                <div className="flex items-center justify-center gap-3 text-xs text-semantic-textSecondary font-medium">
                  <span>
                    {t('quran.revelationType', 'النوع:')}{' '}
                    <strong className="text-semantic-success">
                      {surahDetail?.revelationType === 'Meccan'
                        ? t('quran.meccan', 'مكيّة')
                        : t('quran.medinan', 'مدنيّة')}
                    </strong>
                  </span>
                  <span>•</span>
                  <span>
                    {t('quran.ayahsCount', 'عدد الآيات:')}{' '}
                    <strong className="text-semantic-success">
                      {isRtl ? toArabicIndic(surahDetail?.numberOfAyahs) : surahDetail?.numberOfAyahs}
                    </strong>
                  </span>
                </div>

                {selectedSurah !== 9 && viewMode !== 'page' && (
                  <div
                    className="text-2xl md:text-3xl text-semantic-textPrimary mt-5 tracking-wide"
                    style={{ fontFamily: "'Amiri Quran', serif" }}
                    dir="rtl"
                  >
                    بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                  </div>
                )}
              </div>

              {/* عرض المصحف المصور */}
              {viewMode === 'page' && (
                <MushafPageViewer
                  selectedPage={selectedPage}
                  onChangePage={setSelectedPage}
                  isRtl={isRtl}
                  t={t}
                />
              )}

              {/* عرض الرسم العثماني */}
              {viewMode === 'quran' && (
                <div
                  className="text-justify text-semantic-textPrimary text-2xl md:text-3xl leading-[2.6] tracking-wide"
                  style={{ fontFamily: "'Amiri Quran', serif" }}
                  dir="rtl"
                >
                  {surahDetail?.ayahs?.map((ayah) => {
                    const cleanedText = cleanAyahText(ayah.text, ayah.numberInSurah, selectedSurah);
                    const isHidden = hiddenAyahs[ayah.numberInSurah];

                    return (
                      <React.Fragment key={ayah.number}>
                        <span
                          onClick={() => toggleAyahVisibility(ayah.numberInSurah)}
                          className={`inline transition-all duration-200 rounded px-1 ${
                            recitationMode ? 'cursor-pointer' : ''
                          } ${
                            isHidden
                              ? 'bg-semantic-surfaceInput text-transparent blur-md select-none'
                              : 'hover:text-semantic-actionPrimary'
                          }`}
                        >
                          {cleanedText}
                        </span>
                        <span
                          className="inline-block mx-1 text-semantic-success text-lg select-none font-sans"
                          dir="ltr"
                        >
                          ﴿{isRtl ? toArabicIndic(ayah.numberInSurah) : ayah.numberInSurah}﴾
                        </span>
                      </React.Fragment>
                    );
                  })}
                </div>
              )}

              {/* كروت التفسير والترجمة */}
              {(viewMode === 'tafsir' || viewMode === 'translation') && (
                <div className="space-y-4">
                  {surahDetail?.ayahs?.map((ayah, index) => {
                    const cleanedText = cleanAyahText(ayah.text, ayah.numberInSurah, selectedSurah);
                    const extraAyah =
                      viewMode === 'tafsir'
                        ? tafsirData[selectedSurah]?.[index]
                        : translationData[`${selectedSurah}_${selectedTranslation}`]?.[index];

                    return (
                      <div
                        key={ayah.number}
                        className="bg-semantic-surfaceInput border border-semantic-borderCard p-4 rounded-2xl flex flex-col gap-3"
                      >
                        <div
                          className="text-xl text-semantic-textPrimary leading-relaxed"
                          style={{ fontFamily: "'Amiri Quran', serif" }}
                          dir="rtl"
                        >
                          {cleanedText}{' '}
                          <span className="text-semantic-success text-sm font-sans" dir="ltr">
                            ﴿{isRtl ? toArabicIndic(ayah.numberInSurah) : ayah.numberInSurah}﴾
                          </span>
                        </div>
                        <div className="text-xs text-semantic-textSecondary leading-relaxed pt-3 border-t border-semantic-borderCard font-sans">
                          {extraAyah ? extraAyah.text : '...'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* شريط التنقل السفلي */}
      <div className="flex items-center justify-between bg-semantic-surfaceSecondary backdrop-blur-md p-3 rounded-2xl border border-semantic-borderCard text-xs">
        <button
          type="button"
          disabled={selectedSurah <= 1}
          onClick={() => setSelectedSurah((prev) => Math.max(1, prev - 1))}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-semantic-surfaceInput text-semantic-textPrimary hover:border-semantic-borderHover border border-semantic-borderInput disabled:opacity-30 transition cursor-pointer"
        >
          <ChevronRight className={`w-4 h-4 ${!isRtl ? 'rotate-180' : ''}`} />
          <span>{t('quran.prevSurah', 'السورة السابقة')}</span>
        </button>

        <span className="text-semantic-textSecondary font-bold">
          {isRtl
            ? `${toArabicIndic(selectedSurah)} / ${toArabicIndic(114)}`
            : `${selectedSurah} / 114`}
        </span>

        <button
          type="button"
          disabled={selectedSurah >= 114}
          onClick={() => setSelectedSurah((prev) => Math.min(114, prev + 1))}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-semantic-surfaceInput text-semantic-textPrimary hover:border-semantic-borderHover border border-semantic-borderInput disabled:opacity-30 transition cursor-pointer"
        >
          <span>{t('quran.nextSurah', 'السورة التالية')}</span>
          <ChevronLeft className={`w-4 h-4 ${!isRtl ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* نافذة اختيار السورة */}
      {showSurahModal && (
        <div className="fixed inset-0 z-50 bg-semantic-bgPage/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card-surface border border-semantic-borderCard w-full max-w-md max-h-[80vh] rounded-2xl flex flex-col overflow-hidden shadow-main">
            <div className="p-4 border-b border-semantic-borderCard flex items-center justify-between">
              <h3 className="font-bold text-semantic-textPrimary text-sm flex items-center gap-2">
                <Book className="w-4 h-4 text-semantic-success" />
                <span>{t('quran.surahIndex', 'فهرس السور')}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowSurahModal(false)}
                className="text-semantic-textMuted hover:text-semantic-textPrimary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 bg-semantic-surfaceSecondary border-b border-semantic-borderCard">
              <input
                type="text"
                placeholder={t('quran.searchSurahPlaceholder', 'ابحث عن سورة...')}
                value={searchSurahQuery}
                onChange={(e) => setSearchSurahQuery(e.target.value)}
                className={UI.input}
              />
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredSurahs.map((surah) => (
                <button
                  key={surah.number}
                  type="button"
                  onClick={() => {
                    setSelectedSurah(surah.number);
                    setShowSurahModal(false);
                  }}
                  className={`w-full flex items-center justify-between p-3 rounded-xl transition text-start cursor-pointer ${
                    surah.number === selectedSurah
                      ? 'bg-semantic-surfaceSecondary text-semantic-actionPrimary font-bold border border-semantic-actionPrimary/40'
                      : 'hover:bg-semantic-surfaceInput text-semantic-textPrimary'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-semantic-surfaceInput flex items-center justify-center text-xs font-bold text-semantic-success shrink-0">
                      {isRtl ? toArabicIndic(surah.number) : surah.number}
                    </span>
                    <span className="text-xs font-bold truncate">
                      {formatSurahName(surah.number, surah.name, surah.englishName)}
                    </span>
                  </div>
                  {surah.number === selectedSurah && (
                    <Check className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* نافذة اختيار القارئ والرواية */}
      {showReciterModal && (
        <div className="fixed inset-0 z-50 bg-semantic-bgPage/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card-surface border border-semantic-borderCard w-full max-w-md max-h-[80vh] rounded-2xl flex flex-col overflow-hidden shadow-main">
            <div className="p-4 border-b border-semantic-borderCard flex items-center justify-between">
              <h3 className="font-bold text-semantic-textPrimary text-sm flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-semantic-actionPrimary" />
                <span>{t('quran.selectReciterTitle', 'اختر القارئ والرواية')}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowReciterModal(false)}
                className="text-semantic-textMuted hover:text-semantic-textPrimary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {RECITERS.map((reciter) => (
                <button
                  key={reciter.id}
                  type="button"
                  onClick={() => {
                    setSelectedReciter(reciter);
                    setShowReciterModal(false);
                    stopAudio();
                  }}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border text-start transition cursor-pointer ${
                    reciter.id === selectedReciter.id
                      ? 'bg-semantic-surfaceSecondary border-semantic-actionPrimary/40 text-semantic-actionPrimary font-bold'
                      : 'bg-semantic-surfaceInput border-semantic-borderCard text-semantic-textPrimary hover:bg-semantic-surfaceSecondary'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">
                      {isRtl ? reciter.name : reciter.name_en}
                    </div>
                    <div className="text-[10px] text-semantic-success font-medium mt-0.5 flex items-center gap-1">
                      <Languages className="w-3 h-3" />
                      <span>
                        {isRtl
                          ? reciter.rewaya
                          : t(reciter.rewayaKey, reciter.rewaya_en || reciter.rewaya)}
                      </span>
                    </div>
                  </div>
                  {reciter.id === selectedReciter.id && (
                    <Check className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
