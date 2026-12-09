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
import { Card, Btn } from '@/components/UI';
import { RECITERS, TRANSLATION_LANGS } from '@/constants/quranReciters';
import { toArabicIndic, cleanAyahText } from '@/utils/quranUtils';
import MushafPageViewer from '@/components/Quran/MushafPageViewer';
import QuranSelectionModals from '@/components/Quran/QuranSelectionModals';
import AiRecitation from '@/components/Quran/AiRecitation';

const buildAudioCandidates = (reciter, surahNumber, ayahNumberInSurah) => {
  const sNum = Number(surahNumber) || 1;
  const aNum = Number(ayahNumberInSurah) || 1;
  const surahStr = String(sNum).padStart(3, '0');
  const ayahStr = String(aNum).padStart(3, '0');
  const candidates = [];

  if (reciter?.url) {
    const cleanBase = String(reciter.url).trim().replace(/\/+$/, '');
    candidates.push(`${cleanBase}/${surahStr}${ayahStr}.mp3`);
  }

  if (reciter?.cdnEdition) {
    candidates.push(
      `https://cdn.islamic.network/quran/audio/128/${reciter.cdnEdition}/${sNum}${ayahStr}.mp3`
    );
  }

  const fallbackEditions = ['ar.husary', 'ar.alafasy'];
  fallbackEditions.forEach((edition) => {
    candidates.push(
      `https://cdn.islamic.network/quran/audio/128/${edition}/${sNum}${ayahStr}.mp3`
    );
  });

  if (aNum === 1 && reciter?.url) {
    const cleanBase = String(reciter.url).trim().replace(/\/+$/, '');
    candidates.push(`${cleanBase}/${surahStr}002.mp3`);
  }

  return [...new Set(candidates)];
};

export default function InteractiveQuran({
  academyId,
  students = [],
  session,
  userRole = 'student',
  isRtl: propIsRtl
}) {
  const { t, i18n } = useTranslation();
  const langCode = (i18n?.language || 'ar').split('-')[0].toLowerCase();
  const isRtl =
    typeof propIsRtl === 'boolean'
      ? propIsRtl
      : i18n?.dir
      ? i18n.dir() === 'rtl'
      : ['ar', 'ur'].includes(langCode);

  const [selectedSurah, setSelectedSurah] = useState(1);
  const [selectedPage, setSelectedPage] = useState(1);

  const safeReciters = Array.isArray(RECITERS) && RECITERS.length > 0 ? RECITERS : [];
  const [selectedReciter, setSelectedReciter] = useState(() => safeReciters[0] || null);
  const [selectedTranslation, setSelectedTranslation] = useState(() => {
    const matched = TRANSLATION_LANGS.find((item) => item.lang === langCode);
    return matched?.code || TRANSLATION_LANGS[0].code;
  });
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
  const [audioNotice, setAudioNotice] = useState('');
  const audioRef = useRef(null);
  const topContainerRef = useRef(null);
  const quranReaderRef = useRef(null);

  useEffect(() => {
    if (!selectedReciter && safeReciters.length > 0) {
      setSelectedReciter(safeReciters[0]);
    }
  }, [selectedReciter, safeReciters]);

  useEffect(() => {
    const matched = TRANSLATION_LANGS.find((item) => item.lang === langCode);
    if (matched) {
      setSelectedTranslation(matched.code);
    }
  }, [langCode]);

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
    if (!reciter) return t('quran.selectReciterTitle', 'اختر القارئ والرواية');
    const name = isRtl ? reciter.name : reciter.name_en;
    const rewaya = isRtl
      ? reciter.rewaya
      : t(reciter.rewayaKey, reciter.rewaya_en || reciter.rewaya);
    return `${name} (${rewaya})`;
  };

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.src = '';
      audioRef.current = null;
    }
    setIsPlaying(false);
  };

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch('https://api.alquran.cloud/v1/surah')
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.code === 200) setSurahsList(data.data || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setAudioNotice('');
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
    } else if (
      viewMode === 'translation' &&
      !translationData[`${selectedSurah}_${selectedTranslation}`]
    ) {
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

  const tryCandidateAtIndex = (candidates, index, ayahNumberInSurah, totalAyahsInSurah) => {
    if (!Array.isArray(candidates) || index >= candidates.length) {
      stopAudio();
      setAudioNotice(
        t('quran.audioUnavailable', 'تعذر تشغيل التلاوة لهذا القارئ حالياً، جرّب قارئاً آخر.')
      );
      return;
    }

    const url = candidates[index];
    const audio = new Audio(url);
    audio.preload = 'auto';
    audioRef.current = audio;

    let movedToFallback = false;
    const handleFallback = () => {
      if (movedToFallback || audioRef.current !== audio) return;
      movedToFallback = true;
      tryCandidateAtIndex(candidates, index + 1, ayahNumberInSurah, totalAyahsInSurah);
    };

    audio.onerror = handleFallback;
    audio.onstalled = () => {
      if (audio.readyState === 0) handleFallback();
    };
    audio.onended = () => {
      if (audioRef.current !== audio) return;
      if (totalAyahsInSurah && ayahNumberInSurah < totalAyahsInSurah) {
        playAyahAudio(ayahNumberInSurah + 1);
      } else {
        stopAudio();
      }
    };

    audio
      .play()
      .then(() => {
        if (audioRef.current === audio) {
          setIsPlaying(true);
          setAudioNotice('');
        }
      })
      .catch(handleFallback);
  };

  const playAyahAudio = (ayahNumberInSurah = 1) => {
    const activeReciter = selectedReciter || safeReciters[0];
    if (!activeReciter) {
      setAudioNotice(t('quran.noReciterConfigured', 'لا يوجد قارئ متاح حالياً.'));
      return;
    }

    stopAudio();
    setAudioNotice('');
    const totalAyahs = Number(surahDetail?.numberOfAyahs || surahDetail?.ayahs?.length || 0);
    const candidates = buildAudioCandidates(activeReciter, selectedSurah, ayahNumberInSurah);
    tryCandidateAtIndex(candidates, 0, ayahNumberInSurah, totalAyahs);
  };

  const toggleAudio = () => {
    if (isPlaying) {
      stopAudio();
    } else {
      playAyahAudio(1);
    }
  };

  const handleToggleRecitationMode = () => {
    const nextState = !recitationMode;
    setRecitationMode(nextState);

    if (!nextState) {
      setHiddenAyahs({});
      return;
    }

    if (viewMode !== 'quran') {
      setViewMode('quran');
    }

    requestAnimationFrame(() => {
      if (quranReaderRef.current) {
        quranReaderRef.current.scrollTop = 0;
        quranReaderRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } else if (topContainerRef.current) {
        topContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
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

  const activeTranslationLang = TRANSLATION_LANGS.find(
    (item) => item.code === selectedTranslation
  );
  const translationDir =
    viewMode === 'tafsir' || ['ar', 'ur'].includes(activeTranslationLang?.lang)
      ? 'rtl'
      : 'ltr';

  const viewTabs = [
    { id: 'quran', icon: BookOpen, label: t('quran.uthmaniView', 'الرسم العثماني') },
    { id: 'page', icon: ImageIcon, label: t('quran.mushafPageTab', 'المصحف المصور') },
    { id: 'tafsir', icon: FileText, label: t('quran.tafsirView', 'التفسير الميسر') },
    { id: 'translation', icon: Globe, label: t('quran.translationView', 'الترجمة') },
    { id: 'ai_recitation', icon: Mic, label: t('quran.aiRecitationTab', 'التسميع الذكي') }
  ];

  return (
    <div
      ref={topContainerRef}
      className="flex flex-col h-full bg-semantic-surfaceCard backdrop-blur-md text-semantic-textPrimary p-3 md:p-6 rounded-3xl border border-semantic-borderCard shadow-main gap-5 font-cairo max-w-5xl mx-auto"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* لوحة التحكم العليا */}
      <Card className="bg-semantic-surfaceSecondary backdrop-blur-md p-4 md:p-5 rounded-2xl border border-semantic-borderCard shadow-main flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-semantic-surfaceInput border border-semantic-borderCard flex items-center justify-center text-semantic-actionPrimary shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base md:text-lg font-bold text-semantic-textPrimary truncate">
                {t('quran.title', 'المصحف والتسميع التفاعلي')}
              </h1>
              <p className="text-xs text-semantic-textSecondary font-normal truncate">
                {t('quran.subtitle', 'تلاوات معتمدة بروايات مختلفة، والمصحف المصور المعتمد')}
              </p>
            </div>
          </div>

          <Btn
            type="button"
            variant={recitationMode ? 'primary' : 'secondary'}
            onClick={handleToggleRecitationMode}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>
              {recitationMode
                ? t('quran.testModeActive', 'وضع التسميع نشط')
                : t('quran.testMemory', 'اختبار التسميع')}
            </span>
          </Btn>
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
                  ? formatSurahName(
                      currentSurahObj.number,
                      currentSurahObj.name,
                      currentSurahObj.englishName
                    )
                  : t('quran.selectSurah', 'اختر السورة')}
              </span>
            </span>
            <ChevronRight
              className={`w-3.5 h-3.5 text-semantic-textMuted shrink-0 ${
                isRtl ? 'rotate-180' : ''
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => setShowReciterModal(true)}
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-semantic-surfaceInput border border-semantic-borderInput text-xs text-semantic-textPrimary hover:border-semantic-borderHover transition cursor-pointer min-w-0"
          >
            <span className="flex items-center gap-2 min-w-0 flex-1">
              <UserCheck className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
              <span className="truncate font-medium">{getReciterLabel(selectedReciter)}</span>
            </span>
            <ChevronRight
              className={`w-3.5 h-3.5 text-semantic-textMuted shrink-0 ${
                isRtl ? 'rotate-180' : ''
              }`}
            />
          </button>

          <Btn
            type="button"
            variant={isPlaying ? 'primary' : 'outline'}
            onClick={toggleAudio}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 shrink-0" />
            ) : (
              <Play className="w-4 h-4 fill-current shrink-0" />
            )}
            <span>
              {isPlaying
                ? t('quran.pauseAudio', 'إيقاف التلاوة')
                : t('quran.playAudio', 'تشغيل التلاوة')}
            </span>
          </Btn>
        </div>

        {audioNotice && (
          <div className="text-xs text-semantic-actionPrimary font-medium">
            {audioNotice}
          </div>
        )}
      </Card>

      {/* تبويب أنواع العرض والتسميع الذكي */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-semantic-surfaceSecondary backdrop-blur-md p-1.5 rounded-2xl border border-semantic-borderCard w-full">
        <div className="flex items-center gap-1.5 w-full overflow-x-auto pb-1 sm:pb-0">
          {viewTabs.map((tab) => {
            const IconComponent = tab.icon;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`shrink-0 sm:flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-semantic-actionPrimary text-semantic-textPrimary border border-semantic-actionPrimary'
                    : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
                }`}
              >
                <IconComponent className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {viewMode === 'translation' && (
          <div className="flex items-center gap-1 bg-semantic-surfaceInput p-1 rounded-xl border border-semantic-borderInput text-xs w-full sm:w-auto justify-start sm:justify-end flex-wrap shrink-0">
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
            onSurahChange={setSelectedSurah}
          />
        </div>
      ) : (
        <div
          ref={quranReaderRef}
          className="flex-1 bg-semantic-surfaceSecondary/60 backdrop-blur-md rounded-3xl border border-semantic-borderCard p-4 md:p-6 overflow-y-auto max-h-[580px] flex flex-col items-center"
        >
          {recitationMode && viewMode === 'quran' && !loading && (
            <div className="w-full max-w-3xl mb-4 px-3.5 py-2.5 rounded-xl bg-semantic-surfaceInput border border-semantic-actionPrimary/40 text-xs text-semantic-actionPrimary font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                {t(
                  'quran.recitationHint',
                  'اضغط على أي آية لإخفائها أو إظهارها أثناء اختبار الحفظ.'
                )}
              </span>
            </div>
          )}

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
                  {formatSurahName(
                    surahDetail?.number,
                    surahDetail?.name,
                    surahDetail?.englishName
                  )}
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
                      {isRtl
                        ? toArabicIndic(surahDetail?.numberOfAyahs)
                        : surahDetail?.numberOfAyahs}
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
                  className="text-justify text-semantic-textPrimary text-xl sm:text-2xl md:text-3xl leading-[3.3] sm:leading-[3.4] tracking-normal"
                  style={{
                    fontFamily: "'Amiri Quran', serif",
                    wordSpacing: '0.18em'
                  }}
                  dir="rtl"
                >
                  {surahDetail?.ayahs?.map((ayah) => {
                    const cleanedText = cleanAyahText(
                      ayah.text,
                      ayah.numberInSurah,
                      selectedSurah
                    );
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
                          className="inline-block mx-1.5 text-semantic-success text-base sm:text-lg select-none font-sans"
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
                    const cleanedText = cleanAyahText(
                      ayah.text,
                      ayah.numberInSurah,
                      selectedSurah
                    );
                    const extraAyah =
                      viewMode === 'tafsir'
                        ? tafsirData[selectedSurah]?.[index]
                        : translationData[`${selectedSurah}_${selectedTranslation}`]?.[index];

                    return (
                      <Card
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
                        <div
                          className="text-xs text-semantic-textSecondary leading-relaxed pt-3 border-t border-semantic-borderCard font-sans text-start"
                          dir={translationDir}
                        >
                          {extraAyah ? extraAyah.text : '...'}
                        </div>
                      </Card>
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

        <span className="text-semantic-textSecondary font-bold" dir="ltr">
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

      {/* النوافذ المنبثقة */}
      <QuranSelectionModals
        showSurahModal={showSurahModal}
        onCloseSurahModal={() => setShowSurahModal(false)}
        filteredSurahs={filteredSurahs}
        selectedSurah={selectedSurah}
        onSelectSurah={setSelectedSurah}
        searchSurahQuery={searchSurahQuery}
        onChangeSearchSurah={setSearchSurahQuery}
        formatSurahName={formatSurahName}
        showReciterModal={showReciterModal}
        onCloseReciterModal={() => setShowReciterModal(false)}
        reciters={safeReciters}
        selectedReciter={selectedReciter}
        onSelectReciter={(reciter) => {
          setSelectedReciter(reciter);
          setAudioNotice('');
          stopAudio();
        }}
        isRtl={isRtl}
        t={t}
      />
    </div>
  );
}
