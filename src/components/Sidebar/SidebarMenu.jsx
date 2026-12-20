// src/components/Sidebar/SidebarMenu.jsx
import React, { useMemo, useCallback } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

const tr = (t, key, fallback) =>
  typeof t === 'function' ? t(key, fallback) : fallback;

export default function SidebarMenu({
  filteredMenuSections = [],
  openSectionId,
  toggleSection,
  searchQuery = '',
  activeTab,
  setActiveTab,
  isMobile,
  setSidebarOpen,
  t,
  getText: propGetText,
  isRtl = true
}) {
  const getText = useCallback((val) => {
    if (typeof propGetText === 'function') {
      const res = propGetText(val);
      if (res) return res;
    }
    if (val === null || val === undefined) return '';
    if (typeof val === 'string' || typeof val === 'number') return String(val);
    if (typeof val === 'object') {
      const extracted = isRtl
        ? (val.ar || val.ur || val.en || val.fr || val.tr || val.id)
        : (val.en || val.fr || val.tr || val.id || val.ar || val.ur);
      if (extracted && typeof extracted !== 'object') return String(extracted);

      const firstVal = Object.values(val).find((v) => v && typeof v !== 'object');
      if (firstVal) return String(firstVal);
    }
    return '';
  }, [propGetText, isRtl]);

  const currentActiveKey = useMemo(() => {
    if (!activeTab || typeof activeTab !== 'string') return '';
    return activeTab.split('/')[0].trim();
  }, [activeTab]);

  return (
    <nav className="flex flex-col gap-1.5 w-full flex-1" dir={isRtl ? 'rtl' : 'ltr'}>
      {filteredMenuSections && filteredMenuSections.length > 0 ? (
        filteredMenuSections.map((section) => {
          const isExpanded = searchQuery.trim().length > 0 || openSectionId === section.id;
          const sectionTitle = getText(section.title);

          return (
            <div key={section.id} className="mb-1 w-full">
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => toggleSection && toggleSection(section.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border-0 text-[12.5px] font-bold cursor-pointer transition-all duration-200 select-none ${
                  isExpanded
                    ? 'bg-white/5 text-semantic-textPrimary border-b border-semantic-borderCard'
                    : 'bg-transparent text-semantic-textSecondary hover:text-semantic-textPrimary hover:bg-white/5'
                }`}
              >
                <span className="tracking-wide text-start leading-relaxed py-0.5 inline-block truncate">
                  {sectionTitle}
                </span>
                {isExpanded ? (
                  <ChevronUp size={15} className="text-semantic-textPrimary shrink-0" />
                ) : (
                  <ChevronDown size={15} className="text-semantic-textMuted shrink-0" />
                )}
              </button>

              {isExpanded && (
                <div
                  className="flex flex-col gap-1 mt-1.5"
                  style={{
                    paddingRight: isRtl ? '8px' : '0px',
                    paddingLeft: isRtl ? '0px' : '8px'
                  }}
                >
                  {section.items && section.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = currentActiveKey === item.id;
                    const itemLabel = getText(item.label);

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (setActiveTab) setActiveTab(item.id);
                          if (isMobile && typeof setSidebarOpen === 'function') {
                            setSidebarOpen(false);
                          }
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 text-xs text-start cursor-pointer active:scale-[0.98] select-none ${
                          isActive
                            ? 'bg-gradient-to-r from-primary-btnStart to-primary-btnEnd text-semantic-textPrimary font-bold shadow-lg shadow-primary-glow/20 border border-white/20'
                            : 'bg-transparent text-semantic-textSecondary hover:bg-white/5 hover:text-semantic-textPrimary font-medium'
                        }`}
                      >
                        {Icon && (
                          <Icon
                            size={17}
                            className={`shrink-0 transition-colors duration-200 ${
                              isActive ? 'text-semantic-textPrimary' : 'text-semantic-textSecondary'
                            }`}
                          />
                        )}
                        <span className="text-[13px] leading-relaxed py-0.5 inline-block truncate">
                          {itemLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })
      ) : (
        <div className="text-center py-4 px-3 text-semantic-textSecondary text-xs bg-semantic-surfaceInput/60 rounded-xl border border-semantic-borderCard">
          <span className="leading-relaxed py-0.5 inline-block">
            {tr(t, 'common.no_search_results', 'لا توجد نتائج تطابق بحثك')}
          </span>
        </div>
      )}
    </nav>
  );
}
