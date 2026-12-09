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

  // تجميع الآيات حسب رقم السطر في صفحة المصحف (15 سطراً كما في مصحف المدينة)
  const mushafLines = useMemo(() => {
    const linesMap = new Map();
    for (let line = 1; line <= 15; line += 1) {
      linesMap.set(line, []);
    }

    (pageAyahs || []).forEach((ayah) => {
      const rawLine = Number(ayah.lineNumber || ayah.line_number);
      const targetLine = rawLine >= 1 && rawLine <= 15 ? rawLine : 1;
      const surahNum = ayah.surah?.number;
      const cleaned = cleanAyahText(ayah.text, ayah.numberInSurah, surahNum);
      linesMap.get(targetLine).push({
        key: `${ayah.number}-${targetLine}`,
        text: cleaned,
        numberInSurah: ayah.numberInSurah,
        surahName: ayah.surah?.name || ''
      });
    });

    return Array.from(linesMap.entries()).map(([lineNumber, items]) => ({
      lineNumber,
      items
    }));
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

      <Card className="relative rounded-2xl overflow-hidden border border-semantic-borderCard shadow-main bg-semantic-surfaceInput p-2.5 sm:p-4 max-w-xl w-full flex flex-col items-center justify-center">
        {loadingPage ? (
          <div className="flex flex-col items-center justify-center gap-2 text-semantic-textSecondary py-14">
            <Loader2 className="w-7 h-7 animate-spin text-semantic-actionPrimary" />
            <span className="text-xs font-semibold">
              {safeT('quran.loadingPage', 'جاري تحميل صفحة المصحف...')}
            </span>
          </div>
        ) : pageError || pageAyahs.length === 0 ? (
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
            className="w-full rounded-xl border-2 border-semantic-borderHover bg-semantic-surfaceCard p-3 sm:p-5 flex flex-col gap-3"
            dir="rtl"
          >
            {/* ترويسة صفحة المصحف (الجزء ورقم الصفحة) */}
            <div className="flex items-center justify-between text-xs font-bold text-semantic-textSecondary pb-2 border-b border-semantic-borderCard">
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

            {/* 15 سطراً بتوزيع صفحة المصحف */}
            <div className="flex flex-col divide-y divide-semantic-borderCard/40">
              {mushafLines.map((line) => (
                <div
                  key={line.lineNumber}
                  className="min-h-[38px] sm:min-h-[42px] flex items-center justify-center text-center px-1 py-1.5"
                >
                  {line.items.length > 0 ? (
                    <div
                      className="w-full text-semantic-textPrimary text-lg sm:text-xl leading-[2.4] tracking-normal"
                      style={{ fontFamily: "'Amiri Quran', serif" }}
                    >
                      {line.items.map((item) => (
                        <React.Fragment key={item.key}>
                          <span>{item.text}</span>
                          <span
                            className="inline-block mx-1 text-semantic-success text-xs sm:text-sm select-none font-sans"
                            dir="ltr"
                          >
                            ﴿{isRtl ? toArabicIndic(item.numberInSurah) : item.numberInSurah}﴾
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[11px] text-semantic-textMuted select-none">—</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <div className="flex items-center justify-between w-full max-w-xl px-2 text-xs text-semantic-textSecondary">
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
