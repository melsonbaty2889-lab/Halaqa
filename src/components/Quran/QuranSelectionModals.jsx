// src/components/Quran/QuranSelectionModals.jsx
import React from 'react';
import { Book, UserCheck, Check, Languages } from 'lucide-react';
import { Modal, Input } from '@/components/UI';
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
      <Modal
        isOpen={showSurahModal}
        onClose={handleCloseSurah}
        title={
          <span className="flex items-center gap-2 text-sm font-bold text-semantic-textPrimary">
            <Book className="w-4 h-4 text-semantic-success shrink-0" />
            <span>{safeT('quran.surahIndex', 'فهرس السور')}</span>
          </span>
        }
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        <div className="flex flex-col max-h-[65vh]">
          <div className="p-3 bg-semantic-surfaceSecondary border-b border-semantic-borderCard">
            <Input
              type="text"
              placeholder={safeT('quran.searchSurahPlaceholder', 'ابحث عن سورة...')}
              value={searchSurahQuery}
              onChange={(e) => onChangeSearchSurah?.(e.target.value)}
            />
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filteredSurahs.length === 0 ? (
              <div className="py-8 text-center text-xs text-semantic-textSecondary">
                {safeT('quran.noSurahResults', 'لا توجد سور مطابقة للبحث.')}
              </div>
            ) : (
              filteredSurahs.map((surah) => {
                const isSelected = surah.number === selectedSurah;
                return (
                  <button
                    key={surah.number}
                    type="button"
                    onClick={() => {
                      onSelectSurah?.(surah.number);
                      handleCloseSurah();
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-xl transition text-start cursor-pointer ${
                      isSelected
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
                    {isSelected && (
                      <Check className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showReciterModal}
        onClose={onCloseReciterModal}
        title={
          <span className="flex items-center gap-2 text-sm font-bold text-semantic-textPrimary">
            <UserCheck className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
            <span>{safeT('quran.selectReciterTitle', 'اختر القارئ والرواية')}</span>
          </span>
        }
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        <div className="max-h-[65vh] overflow-y-auto p-3 space-y-2">
          {reciters.map((reciter) => {
            const isSelected = reciter.id === selectedReciter?.id;
            return (
              <button
                key={reciter.id}
                type="button"
                onClick={() => {
                  onSelectReciter?.(reciter);
                  onCloseReciterModal?.();
                }}
                className={`w-full flex items-center justify-between p-3 rounded-xl border text-start transition cursor-pointer ${
                  isSelected
                    ? 'bg-semantic-surfaceSecondary border-semantic-actionPrimary/40 text-semantic-actionPrimary font-bold'
                    : 'bg-semantic-surfaceInput border-semantic-borderCard text-semantic-textPrimary hover:bg-semantic-surfaceSecondary'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">
                    {isRtl ? reciter.name : reciter.name_en}
                  </div>
                  <div className="text-[10px] text-semantic-success font-medium mt-0.5 flex items-center gap-1">
                    <Languages className="w-3 h-3 shrink-0" />
                    <span>
                      {isRtl
                        ? reciter.rewaya
                        : safeT(reciter.rewayaKey, reciter.rewaya_en || reciter.rewaya)}
                    </span>
                  </div>
                </div>
                {isSelected && (
                  <Check className="w-4 h-4 text-semantic-actionPrimary shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </Modal>
    </>
  );
}
