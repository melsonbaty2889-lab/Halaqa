import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useTranslation } from 'react-i18next';
import {
  SUPPORTED_NOTIFICATION_LOCALES,
  normalizeNotificationLocale,
} from '@/constants/notificationConstants';

export interface NotificationItem {
  id: string;
  academy_id?: string;
  user_id: string;
  title: Record<string, string> | string;
  message: Record<string, string> | string;
  is_read: boolean;
  notification_type: string;
  action_url?: string;
  entity_type?: string;
  entity_id?: string;
  created_at: string;
  read_at?: string;
}

export function useNotifications(userId?: string | null, academyId?: string | null) {
  const { i18n } = useTranslation();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const isMounted = useRef<boolean>(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // فك نص الترجمة من حقل jsonb مع دعم اللغات المعتمدة للأكاديميات
  const formatText = useCallback(
    (data: any) => {
      if (!data) return '';
      if (typeof data === 'string') return data;
      if (typeof data !== 'object') return String(data);

      const activeLocale = normalizeNotificationLocale(i18n.language, 'ar');
      const fallbackOrder = [
        activeLocale,
        i18n.language,
        'ar',
        'en',
        ...SUPPORTED_NOTIFICATION_LOCALES,
      ];

      for (const key of fallbackOrder) {
        if (key && typeof data[key] === 'string' && data[key].trim() !== '') {
          return data[key];
        }
      }

      const firstString = Object.values(data).find(
        (val) => typeof val === 'string' && val.trim() !== ''
      );
      return typeof firstString === 'string' ? firstString : '';
    },
    [i18n.language]
  );

  // جلب الإشعارات الخاصة بالمستخدم
  const fetchNotifications = useCallback(async () => {
    if (!userId) {
      if (isMounted.current) {
        setNotifications([]);
        setUnreadCount(0);
        setLoading(false);
      }
      return;
    }

    if (isMounted.current) setLoading(true);

    try {
      let query = supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (academyId) {
        query = query.eq('academy_id', academyId);
      }

      const { data, error } = await query;
      if (error) throw error;

      if (data && isMounted.current) {
        const notifs = data as NotificationItem[];
        setNotifications(notifs);
        setUnreadCount(notifs.filter((n) => !n.is_read).length);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      if (isMounted.current) setLoading(false);
    }
  }, [userId, academyId]);

  // تحديد إشعار محدد كـ "تمت القراءة"
  const markAsRead = useCallback(async (notificationId: string) => {
    let previousNotifs: NotificationItem[] = [];

    setNotifications((prev) => {
      previousNotifs = prev;
      return prev.map((item) =>
        item.id === notificationId
          ? { ...item, is_read: true, read_at: new Date().toISOString() }
          : item
      );
    });
    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true, read_at: now })
        .eq('id', notificationId);

      if (error) throw error;
    } catch (err) {
      console.error('Error marking notification as read:', err);
      if (isMounted.current && previousNotifs.length > 0) {
        setNotifications(previousNotifs);
        setUnreadCount(previousNotifs.filter((n) => !n.is_read).length);
      }
    }
  }, []);

  // تحديد كل الإشعارات كـ "تمت القراءة"
  const markAllAsRead = useCallback(async () => {
    if (!userId) return;

    let previousNotifs: NotificationItem[] = [];
    const now = new Date().toISOString();

    setNotifications((prev) => {
      previousNotifs = prev;
      return prev.map((item) => ({ ...item, is_read: true, read_at: now }));
    });
    setUnreadCount(0);

    try {
      let query = supabase
        .from('notifications')
        .update({ is_read: true, read_at: now })
        .eq('user_id', userId)
        .eq('is_read', false);

      if (academyId) {
        query = query.eq('academy_id', academyId);
      }

      const { error } = await query;
      if (error) throw error;
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
      if (isMounted.current && previousNotifs.length > 0) {
        setNotifications(previousNotifs);
        setUnreadCount(previousNotifs.filter((n) => !n.is_read).length);
      }
    }
  }, [userId, academyId]);

  // الاشتراك بالبث المباشر (Realtime)
  useEffect(() => {
    fetchNotifications();

    if (!userId) return;

    let channel: ReturnType<typeof supabase.channel> | null = null;

    try {
      const channelName = `notifications_${userId}_${Date.now()}`;
      channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${userId}`,
          },
          (payload) => {
            const newNotif = payload.new as NotificationItem;
            if (academyId && newNotif.academy_id && newNotif.academy_id !== academyId) return;

            setNotifications((prev) => [newNotif, ...prev]);
            if (!newNotif.is_read) {
              setUnreadCount((prev) => prev + 1);
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${userId}`,
          },
          (payload) => {
            const updatedNotif = payload.new as NotificationItem;
            setNotifications((prev) => {
              const updatedList = prev.map((item) =>
                item.id === updatedNotif.id ? updatedNotif : item
              );
              setUnreadCount(updatedList.filter((n) => !n.is_read).length);
              return updatedList;
            });
          }
        )
        .subscribe();
    } catch (err) {
      console.error('Error subscribing to notifications channel:', err);
    }

    return () => {
      if (channel && supabase && typeof supabase.removeChannel === 'function') {
        supabase.removeChannel(channel);
      }
    };
  }, [userId, academyId, fetchNotifications]);

  return {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    formatText,
  };
}

export default useNotifications;
