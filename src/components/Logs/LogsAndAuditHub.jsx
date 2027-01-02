/* src/components/Logs/LogsAndAuditHub.jsx */
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { UI } from '@/theme/styles';
import RealtimeAudit from './RealtimeAudit';
import ActivityAuditLogs from './ActivityAuditLogs';

export default function LogsAndAuditHub({
  session,
  userRole,
  isRtl = true,
  initialSubTab = 'audit',
}) {
  const { t } = useTranslation();
  const [activeSubTab, setActiveSubTab] = useState(initialSubTab);

  useEffect(() => {
    setActiveSubTab(initialSubTab);
  }, [initialSubTab]);

  return (
    <div className="space-y-4 font-cairo" dir={isRtl ? 'rtl' : 'ltr'}>
      <div
        className={`${UI.segmentedTabs} w-fit p-1 rounded-xl border border-semantic-borderCard backdrop-blur-md bg-semantic-surfaceCard/60`}
      >
        <button
          type="button"
          onClick={() => setActiveSubTab('audit')}
          className={`${UI.segmentedTab} ${
            activeSubTab === 'audit'
              ? 'bg-semantic-actionPrimary text-semantic-textPrimary shadow-main'
              : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
          }`}
        >
          {t('logs.auditTabTitle', 'سجل العمليات والتعديلات')}
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('activity')}
          className={`${UI.segmentedTab} ${
            activeSubTab === 'activity'
              ? 'bg-semantic-actionPrimary text-semantic-textPrimary shadow-main'
              : 'text-semantic-textSecondary hover:text-semantic-textPrimary'
          }`}
        >
          {t('logs.activityTabTitle', 'سجل الأنشطة العامة')}
        </button>
      </div>

      {activeSubTab === 'audit' ? (
        <RealtimeAudit session={session} userRole={userRole} />
      ) : (
        <ActivityAuditLogs session={session} userRole={userRole} isRtl={isRtl} />
      )}
    </div>
  );
}
