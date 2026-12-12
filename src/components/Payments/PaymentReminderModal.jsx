import React from 'react';
import { useTranslation } from 'react-i18next';
import { Sparkles, Building2, Target, Send } from 'lucide-react';
import { UI } from '@/theme/styles';
import Input from '@/components/UI/Input';
import Modal from '@/components/UI/Modal';

export default function PaymentReminderModal({
  open,
  onClose,
  activeDir = 'rtl',
  waTone = 'encouraging',
  onToneChange,
  waChannelsList = [],
  waChannel = 'whatsapp',
  onChannelChange,
  waMessage = '',
  onMessageChange,
  onSend
}) {
  const { t } = useTranslation();

  const getSendLabel = () => {
    if (waChannel === 'telegram') {
      return t('payments.channels.sendTelegram', 'إرسال عبر تليجرام');
    }
    if (waChannel === 'email') {
      return t('payments.channels.sendEmail', 'إرسال عبر البريد الإلكتروني');
    }
    if (waChannel === 'copy') {
      return t('payments.channels.copyMessage', 'نسخ الرسالة');
    }
    return t('payments.whatsapp.send', 'إرسال عبر واتساب');
  };

  const toneItems = [
    {
      id: 'encouraging',
      label: t('payments.whatsapp.tones.friendly', 'ودية'),
      icon: Sparkles
    },
    {
      id: 'official',
      label: t('payments.whatsapp.tones.official', 'رسمية'),
      icon: Building2
    },
    {
      id: 'direct',
      label: t('payments.whatsapp.tones.direct', 'مباشرة'),
      icon: Target
    }
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('payments.whatsapp.title', 'مراجعة نص الإشعار')}
    >
      <div dir={activeDir} className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {toneItems.map((tItem) => {
            const IconComponent = tItem.icon;
            const isSelected = waTone === tItem.id;
            return (
              <button
                key={tItem.id}
                type="button"
                onClick={() => onToneChange(tItem.id)}
                className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-semantic-successBg text-semantic-success border-semantic-successBorder'
                    : 'bg-semantic-surfaceInput text-semantic-textSecondary border-semantic-borderInput hover:border-semantic-borderHover'
                }`}
              >
                <IconComponent size={16} />
                <span>{tItem.label}</span>
              </button>
            );
          })}
        </div>

        <div>
          <label className="block text-xs font-semibold text-semantic-actionPrimary mb-1.5">
            {t('payments.channels.selectChannel', 'قناة التواصل')}
          </label>
          <div className="flex gap-2 flex-wrap">
            {waChannelsList.map((ch) => {
              const isSelected = waChannel === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onChannelChange(ch.id)}
                  className={`py-1.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-semantic-actionPrimary text-semantic-textPrimary border-semantic-actionPrimary'
                      : 'bg-semantic-surfaceInput text-semantic-textSecondary border-semantic-borderInput hover:border-semantic-borderHover'
                  }`}
                >
                  {ch.label}
                </button>
              );
            })}
          </div>
        </div>

        <Input
          as="textarea"
          value={waMessage}
          onChange={(e) => onMessageChange(e.target.value)}
          rows={6}
          style={{ lineHeight: 1.6 }}
        />

        <div className="flex items-center gap-2.5">
          <button type="button" onClick={onSend} className={`${UI.btnEmerald} flex-1`}>
            <Send size={16} />
            <span>{getSendLabel()}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className={`${UI.btnSecondary} w-auto px-5`}
          >
            {t('common.cancel', 'إلغاء')}
          </button>
        </div>
      </div>
    </Modal>
  );
        }
