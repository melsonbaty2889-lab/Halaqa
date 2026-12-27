/* src/components/Notifications/ChannelSelector.jsx */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { MessageSquare, Mail, Bell } from 'lucide-react';
import { NOTIFICATION_CHANNELS } from '@/constants/notificationConstants';

export default function ChannelSelector({ selectedChannels = [], onToggle }) {
  const { t } = useTranslation();

  const channelOptions = [
    {
      id: NOTIFICATION_CHANNELS.WHATSAPP,
      label: 'WhatsApp',
      icon: <MessageSquare size={14} className="text-semantic-success shrink-0" />,
    },
    {
      id: NOTIFICATION_CHANNELS.EMAIL,
      label: 'Email',
      icon: <Mail size={14} className="text-semantic-actionPrimary shrink-0" />,
    },
    {
      id: NOTIFICATION_CHANNELS.APP,
      label: t('comm.app_notice', 'إشعار التطبيق'),
      icon: <Bell size={14} className="text-semantic-textSecondary shrink-0" />,
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
      {channelOptions.map((ch) => {
        const active = selectedChannels.includes(ch.id);
        return (
          <button
            key={ch.id}
            type="button"
            onClick={() => onToggle(ch.id)}
            className={`min-w-0 px-2 py-2 rounded-xl border text-[11px] sm:text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              active
                ? 'bg-semantic-success/10 border-semantic-success text-semantic-success font-bold'
                : 'bg-semantic-surfaceInput border-semantic-borderInput text-semantic-textSecondary hover:border-semantic-borderHover hover:text-semantic-textPrimary'
            }`}
          >
            {ch.icon}
            <span className="truncate">{ch.label}</span>
          </button>
        );
      })}
    </div>
  );
}
