// src/components/Quran/MushafPageViewer.jsx
import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Card, Btn } from '@/components/UI';
import { toArabicIndic, getMushafPageSources, cleanAyahText } from '@/utils/quranUtils';

export default function MushafPageViewer({
  selectedPage = 1,
  onChangePage,
  isRtl = true,
  t
}) {
  const [pageSourceIndex, setPageSourceIndex] = useState(0);
  const [pageLoading, setPageLoading] = useState(true);
  const [pageError, setPageError] = useState(false);
  const [fallbackPageAyahs, setFallbackPageAyahs] = useState([]);
  const [loadingFallbackPage, setLoadingFallbackPage] = useState(false);

  const safeT = typeof t === 'function' ? t : (_, fallback) => fallback;

  useEffect(() => {
    setPageSourceIndex(0);
    setPageLoading(true);
    setPageError(false);
    setFallbackPageAyahs([]);
  }, [selectedPage]);

  useEffect(() => {
    if (!pageError) return;
    let active = true;
    setLoadingFallbackPage(true);

    fetch(`https://api.alquran.cloud/v1/page/${selectedPage}/quran-uthmani`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data?.code === 200 && Array.isArray(data.data?.ayahs)) {
          setFallbackPageAyahs(data.data.ayahs);
        }
        setLoadingFallbackPage(false);
      })
      .catch(() => {
        if (active) setLoadingFallbackPage(false);
      });

    return () => {
      active = false;
    };
  }, [pageError, selectedPage]);

  const pageSources = getMushafPageSources(selectedPage);
  const currentPageSrc = pageSources[pageSourceIndex] || pageSources[0];

  const handleRetryPage = () => {
    setPageError(false);
    setPageLoading(true);
    setFallbackPageAyahs([]);
    setPageSourceIndex(0);
  };

  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <div className="text-[11px] text-semantic-textSecondary text-center">
        {safeT(
          'quran.mushafReferenceNote',
          'المرجع المعتمد: مصحف المدينة المنورة (مجمع الملك فهد لطباعة المصحف الشريف)'
        )}
      </div>

      <Card className="relative rounded-2xl overflow-hidden border border-semantic-borderCard shadow-main bg-semantic-surfaceInput p-2 max-w-lg w-full min-h-[260px] flex flex-col items-center justify-center">
        {pageLoading && !pageError && (
          <div className="flex flex-col items-center justify-center gap-2 text-semantic-textSecondary py-10">
            <Loader2 className="w-7 h-7 animate-spin text-semantic-actionPrimary" />
            <span className="text-xs font-semibold">
              {safeT('quran.loadingPage', 'جاري تحميل صفحة المصحف...')}
            </span>
          </div>
        )}

        {pageError ? (
          <div className="flex flex-col items-center justify-center gap-3 text-center p-4 w-full">
            <p className="text-xs text-semantic-danger font-bold m-0">
              {safeT('quran.pageLoadError', 'تعذر تحميل صورة الصفحة حالياً.')}
            </p>
            <Btn
              type="button"
              variant="secondary"
              onClick={handleRetryPage}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold"
            >
              {safeT('quran.retryPage', 'إعادة المحاولة')}
            </Btn>

            {loadingFallbackPage ? (
              <div className="flex items-center gap-2 text-xs text-semantic-textSecondary py-4">
                <Loader2 className="w-4 h-4 animate-spin text-semantic-actionPrimary" />
                <span>
                  {safeT('quran.loadingPageTextFallback', 'جاري عرض نص الصفحة كبديل...')}
                </span>
              </div>
            ) : fallbackPageAyahs.length > 0 ? (
              <div className="w-full space-y-2 mt-1">
                <div className="text-[11px] font-semibold text-semantic-textSecondary">
                  {safeT('quran.pageTextFallbackLabel', 'العرض النصي البديل للصفحة')}
                </div>
                <div
                  className="w-full text-justify text-semantic-textPrimary text-xl leading-[2.4] p-3 rounded-xl bg-semantic-surfaceSecondary/60 border border-semantic-borderCard"
                  style={{ fontFamily: "'Amiri Quran', serif" }}
                  dir="rtl"
                >
                  {fallbackPageAyahs.map((ayah) => {
                    const surahNum = ayah.surah?.number;
                    const cleaned = cleanAyahText(ayah.text, ayah.numberInSurah, surahNum);
                    return (
                      <React.Fragment key={ayah.number}>
                        <span>{cleaned}</span>
                        <span
                          className="inline-block mx-1 text-semantic-success text-sm select-none font-sans"
                          dir="ltr"
                        >
                          ﴿{isRtl ? toArabicIndic(ayah.numberInSurah) : ayah.numberInSurah}﴾
                        </span>
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <img
            key={`${selectedPage}-${pageSourceIndex}`}
            src={currentPageSrc}
            alt={safeT('quran.pageAlt', 'صفحة المصحف {{page}}', { page: selectedPage })}
            className={`w-full h-auto object-contain rounded-lg ${pageLoading ? 'hidden' : 'block'}`}
            onLoad={() => setPageLoading(false)}
            onError={() => {
              if (pageSourceIndex + 1 < pageSources.length) {
                setPageSourceIndex((prev) => prev + 1);
              } else {
                setPageLoading(false);
                setPageError(true);
              }
            }}
          />
        )}
      </Card>

      <div className="flex items-center justify-between w-full max-w-lg px-2 text-xs text-semantic-textSecondary">
        <Btn
          type="button"
          variant="secondary"
          disabled={selectedPage <= 1}
          onClick={() => onChangePage?.(Math.max(1, selectedPage - 1))}
          className="px-3 py-1.5 rounded-lg disabled:opacity-30"
        >
          {safeT('quran.prevPage', 'الصفحة السابقة')}
        </Btn>

        <span className="font-bold text-semantic-actionPrimary">
          {isRtl
            ? `صفحة ${toArabicIndic(selectedPage)}`
            : safeT('quran.pageNumber', 'صفحة {{page}}', { page: selectedPage })}
        </span>

        <Btn
          type="button"
          variant="secondary"
          disabled={selectedPage >= 604}
          onClick={() => onChangePage?.(Math.min(604, selectedPage + 1))}
          className="px-3 py-1.5 rounded-lg disabled:opacity-30"
        >
          {safeT('quran.nextPage', 'الصفحة التالية')}
        </Btn>
      </div>
    </div>
  );
}
