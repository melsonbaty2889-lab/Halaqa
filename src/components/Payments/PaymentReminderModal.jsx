import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Sparkles, Building2, Target, Send, Check } from 'lucide-react';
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
  onSend,
  sending = false
}) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (!open) setCopied(false);
  }, [open]);

  const handleActionClick = async () => {
    if (sending || !onSend) return;
    await onSend();
    if (waChannel === 'copy') {
      setCopied(true);
    }
  };

  const getSendLabel = () => {
    if (sending) {
      return t('payments.collectModal.saving', 'جاري الحفظ...');
    }
    if (waChannel === 'copy' && copied) {
      return t('payments.channels.copied', 'تم النسخ');
    }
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
                disabled={sending}
                onClick={() => onToneChange(tItem.id)}
                className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer ${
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
                  disabled={sending}
                  onClick={() => onChannelChange(ch.id)}
                  className={`py-1.5 px-3 rounded-xl border text-xs font-semibold disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer ${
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
          disabled={sending}
          value={waMessage}
          onChange={(e) => onMessageChange(e.target.value)}
          rows={8}
          className="resize-none min-h-[175px] text-xs sm:text-sm"
          style={{ lineHeight: 1.65 }}
        />

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={sending}
            onClick={handleActionClick}
            className={`${UI.btnEmerald} flex-1`}
          >
            {waChannel === 'copy' && copied ? <Check size={16} /> : <Send size={16} />}
            <span>{getSendLabel()}</span>
          </button>
          <button
            type="button"
            disabled={sending}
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
