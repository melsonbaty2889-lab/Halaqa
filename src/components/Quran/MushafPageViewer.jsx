// src/components/Quran/MushafPageViewer.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import { Card, Btn } from '@/components/UI';
import { toArabicIndic, cleanAyahText } from '@/utils/quranUtils';

export default function MushafPageViewer({
  selectedPage = 1,
  onChangePage,
  isRtl = true,
  t
}) {
  const [pageAyahs, setPageAyahs] = useState([]);
  const [loadingPage, setLoadingPage] = useState(true);
  const [pageError, setPageError] = useState(false);

  const safeT = typeof t === 'function' ? t : (_, fallback) => fallback;

  useEffect(() => {
    let active = true;
    setLoadingPage(true);
    setPageError(false);

    fetch(`https://api.alquran.cloud/v1/page/${selectedPage}/quran-uthmani`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data?.code === 200 && Array.isArray(data.data?.ayahs)) {
          setPageAyahs(data.data.ayahs);
        } else {
          setPageError(true);
        }
        setLoadingPage(false);
      })
      .catch(() => {
        if (!active) return;
        setPageError(true);
        setLoadingPage(false);
      });

    return () => {
      active = false;
    };
  }, [selectedPage]);

  const preparedAyahs = useMemo(() => {
    return (pageAyahs || []).map((ayah) => {
      const surahNum = ayah.surah?.number;
      return {
        key: ayah.number,
        text: cleanAyahText(ayah.text, ayah.numberInSurah, surahNum),
        numberInSurah: ayah.numberInSurah
      };
    });
  }, [pageAyahs]);

  const juzNumber = pageAyahs[0]?.juz || Math.min(30, Math.max(1, Math.ceil(selectedPage / 20)));

  return (
    <div className="flex flex-col items-center justify-center gap-4 w-full">
      <div className="text-[11px] text-semantic-textSecondary text-center">
        {safeT(
          'quran.mushafReferenceNote',
          'المرجع المعتمد: مصحف المدينة المنورة (مجمع الملك فهد لطباعة المصحف الشريف)'
        )}
      </div>

      <Card className="relative rounded-2xl overflow-hidden border border-semantic-borderCard shadow-main bg-semantic-surfaceInput p-3 sm:p-5 max-w-2xl w-full flex flex-col items-center justify-center">
        {loadingPage ? (
          <div className="flex flex-col items-center justify-center gap-2 text-semantic-textSecondary py-14">
            <Loader2 className="w-7 h-7 animate-spin text-semantic-actionPrimary" />
            <span className="text-xs font-semibold">
              {safeT('quran.loadingPage', 'جاري تحميل صفحة المصحف...')}
            </span>
          </div>
        ) : pageError || preparedAyahs.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 text-center p-6 w-full">
            <p className="text-xs text-semantic-danger font-bold m-0">
              {safeT('quran.pageLoadError', 'تعذر تحميل صفحة المصحف حالياً.')}
            </p>
            <Btn
              type="button"
              variant="secondary"
              onClick={() => onChangePage?.(selectedPage)}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold"
            >
              {safeT('quran.retryPage', 'إعادة المحاولة')}
            </Btn>
          </div>
        ) : (
          <div
            className="w-full rounded-xl border border-semantic-borderHover bg-semantic-surfaceCard p-4 sm:p-6 flex flex-col gap-4"
            dir="rtl"
          >
            <div className="flex items-center justify-between text-xs font-bold text-semantic-textSecondary pb-2.5 border-b border-semantic-borderCard">
              <span>
                {safeT('quran.juzLabel', 'الجزء')}:{' '}
                <strong className="text-semantic-success">
                  {isRtl ? toArabicIndic(juzNumber) : juzNumber}
                </strong>
              </span>
              <span>
                {safeT('quran.pageShort', 'ص')}{' '}
                <strong className="text-semantic-actionPrimary">
                  {isRtl ? toArabicIndic(selectedPage) : selectedPage}
                </strong>
              </span>
            </div>

            <div
              className="w-full text-start text-semantic-textPrimary text-lg sm:text-xl leading-[3] tracking-normal"
              style={{
                fontFamily: "'Amiri Quran', serif",
                wordSpacing: '0.16em'
              }}
            >
              {preparedAyahs.map((item) => (
                <React.Fragment key={item.key}>
                  <span>{item.text}</span>
                  <span
                    className="inline-block mx-1.5 text-semantic-success text-xs sm:text-sm select-none font-sans"
                    dir="ltr"
                  >
                    ﴿{isRtl ? toArabicIndic(item.numberInSurah) : item.numberInSurah}﴾
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>
        )}
      </Card>

      <div className="flex items-center justify-between w-full max-w-2xl px-2 text-xs text-semantic-textSecondary">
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
