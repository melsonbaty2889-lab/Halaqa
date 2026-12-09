// src/components/Quran/QuranSelectionModals.jsx
import React from 'react';
import { Book, UserCheck, X, Check, Languages } from 'lucide-react';
import { UI } from '@/theme/styles.js';
import { toArabicIndic } from '@/utils/quranUtils';

export default function QuranSelectionModals({
  showSurahModal = false,
  onCloseSurahModal,
  filteredSurahs = [],
  selectedSurah = 1,
  onSelectSurah,
  searchSurahQuery = '',
  onChangeSearchSurah,
  formatSurahName,
  showReciterModal = false,
  onCloseReciterModal,
  reciters = [],
  selectedReciter,
  onSelectReciter,
  isRtl = true,
  t
}) {
  const safeT = typeof t === 'function' ? t : (_, fallback) => fallback;

  const handleCloseSurah = () => {
    onChangeSearchSurah?.('');
    onCloseSurahModal?.();
  };

  return (
    <>
      {/* نافذة اختيار السورة */}
      {showSurahModal && (
        <div className="fixed inset-0 z-50 bg-semantic-bgPage/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card-surface border border-semantic-borderCard w-full max-w-md max-h-[80vh] rounded-2xl flex flex-col overflow-hidden shadow-main">
            <div className="p-4 border-b border-semantic-borderCard flex items-center justify-between">
              <h3 className="font-bold text-semantic-textPrimary text-sm flex items-center gap-2">
                <Book className="w-4 h-4 text-semantic-success" />
                <span>{safeT('quran.surahIndex', 'فهرس السور')}</span>
              </h3>
              <button
                type="button"
                onClick={handleCloseSurah}
                className="text-semantic-textMuted hover:text-semantic-textPrimary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 bg-semantic-surfaceSecondary border-b border-semantic-borderCard">
              <input
                type="text"
                placeholder={safeT('quran.searchSurahPlaceholder', 'ابحث عن سورة...')}
                value={searchSurahQuery}
                onChange={(e) => onChangeSearchSurah?.(e.target.value)}
                className={UI.input}
              />
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredSurahs.map((surah) => (
                <button
                  key={surah.number}
                  type="button"
                  onClick={() => {
                    onSelectSurah?.(surah.number);
                    handleCloseSurah();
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
                      {typeof formatSurahName === 'function'
                        ? formatSurahName(surah.number, surah.name, surah.englishName)
                        : surah.name}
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
                <span>{safeT('quran.selectReciterTitle', 'اختر القارئ والرواية')}</span>
              </h3>
              <button
                type="button"
                onClick={onCloseReciterModal}
                className="text-semantic-textMuted hover:text-semantic-textPrimary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {reciters.map((reciter) => (
                <button
                  key={reciter.id}
                  type="button"
                  onClick={() => {
                    onSelectReciter?.(reciter);
                    onCloseReciterModal?.();
                  }}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border text-start transition cursor-pointer ${
                    reciter.id === selectedReciter?.id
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
                          : safeT(reciter.rewayaKey, reciter.rewaya_en || reciter.rewaya)}
                      </span>
                    </div>
                  </div>
                  {reciter.id === selectedReciter?.id && (
                    <Check className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
