// src/lib/notificationService.js
import { supabase } from './supabase';
import { NOTIFICATION_TYPES } from '../constants/notificationConstants.js';

const normalizeMetadata = (metadata) =>
  metadata && typeof metadata === 'object' && !Array.isArray(metadata) ? metadata : {};

const buildNotificationRecord = ({
  userId,
  academyId = null,
  notificationType = NOTIFICATION_TYPES.GENERAL,
  titleKey,
  messageKey = null,
  metadata = {},
  actionUrl = null,
  entityType = null,
  entityId = null,
  createdAt = new Date().toISOString()
}) => ({
  user_id: userId,
  academy_id: academyId || null,
  notification_type: notificationType || NOTIFICATION_TYPES.GENERAL,
  title: { key: titleKey },
  message: messageKey ? { key: messageKey } : null,
  metadata: normalizeMetadata(metadata),
  action_url: actionUrl || null,
  entity_type: entityType || null,
  entity_id: entityId || null,
  is_read: false,
  created_at: createdAt
});

/**
 * دالة موحدة لإرسال إشعار فردي يطابق بنية جدول notifications
 */
export async function sendNotification({
  userId,
  academyId = null,
  notificationType = NOTIFICATION_TYPES.GENERAL,
  titleKey,
  messageKey,
  metadata = {},
  actionUrl = null,
  entityType = null,
  entityId = null
}) {
  if (!userId || !titleKey) {
    console.error('🚨 Notification Error: Missing required fields');
    return { success: false, error: 'Missing required parameters' };
  }

  try {
    const payload = buildNotificationRecord({
      userId,
      academyId,
      notificationType,
      titleKey,
      messageKey,
      metadata,
      actionUrl,
      entityType,
      entityId
    });

    const { data, error } = await supabase
      .from('notifications')
      .insert([payload])
      .select()
      .single();

    if (error) throw error;

    return { success: true, data };
  } catch (err) {
    const message = err?.message || 'Unknown notification error';
    console.error('🚨 Error sending notification:', message);
    return { success: false, error: message };
  }
}

/**
 * دالة إرسال تنبيهات جماعية
 */
export async function sendBulkNotification({
  userIds = [],
  academyId = null,
  notificationType = NOTIFICATION_TYPES.ANNOUNCEMENT,
  titleKey,
  messageKey,
  metadata = {},
  actionUrl = null
}) {
  const uniqueUserIds = Array.isArray(userIds)
    ? [...new Set(userIds.filter(Boolean))]
    : [];

  if (!uniqueUserIds.length || !titleKey) {
    return { success: false, error: 'Missing required parameters' };
  }

  try {
    const now = new Date().toISOString();
    const records = uniqueUserIds.map((id) =>
      buildNotificationRecord({
        userId: id,
        academyId,
        notificationType,
        titleKey,
        messageKey,
        metadata,
        actionUrl,
        createdAt: now
      })
    );

    const { data, error } = await supabase
      .from('notifications')
      .insert(records)
      .select('id');

    if (error) throw error;
    return { success: true, data: data || [], count: data?.length ?? records.length };
  } catch (err) {
    const message = err?.message || 'Unknown bulk notification error';
    console.error('🚨 Error sending bulk notifications:', message);
    return { success: false, error: message };
  }
}
