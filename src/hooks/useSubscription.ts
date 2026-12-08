import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useTranslation } from 'react-i18next';

export type SubscriptionStatus = 'trial' | 'active' | 'pending_verification' | 'unpaid' | 'canceled' | 'past_due' | string;
export type PlanDuration = 'monthly' | 'yearly' | string;

export interface SaasSubscription {
  id: string;
  academy_id: string;
  payer_id: string;
  plan_duration: PlanDuration;
  status: SubscriptionStatus;
  trial_ends_at?: string | null;
  expires_at: string;
  starts_at: string;
  cancel_at_period_end: boolean;
  canceled_at?: string | null;
  payment_gateway?: string | null;
  gateway_subscription_id?: string | null;
  gateway_customer_id?: string | null;
  created_at: string;
  updated_at: string;
  price: number;
  currency: string;
  metadata: Record<string, any>;
  last_payment_attempt_at?: string | null;
}

export interface UseSubscriptionReturn {
  subscription: SaasSubscription | null;
  isActive: boolean;
  isPending: boolean;
  isExpired: boolean;
  isTrial: boolean;
  daysRemaining: number;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useSubscription(explicitAcademyId?: string | null): UseSubscriptionReturn {
  const { t } = useTranslation();
  const [subscription, setSubscription] = useState<SaasSubscription | null>(null);
  const [academyId, setAcademyId] = useState<string | null>(explicitAcademyId || null);
  const [computedData, setComputedData] = useState({
    isActive: false,
    isTrial: false,
    daysRemaining: 0,
    status: 'trial',
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // 1. جلب academy_id إذا لم يتم تمريره
  useEffect(() => {
    if (explicitAcademyId) {
      setAcademyId(explicitAcademyId);
      return;
    }

    let isSubscribed = true;

    async function resolveAcademyId() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: profile } = await supabase
          .from('profiles')
          .select('academy_id')
          .eq('id', user.id)
          .maybeSingle();

        if (profile?.academy_id && isSubscribed) {
          setAcademyId(profile.academy_id);
        }
      } catch (err) {
        console.error('🚨 Error resolving academy_id:', err);
      }
    }

    resolveAcademyId();

    return () => {
      isSubscribed = false;
    };
  }, [explicitAcademyId]);

  // 2. دالة جلب بيانات الاشتراك والأكاديمية
  const fetchSubscription = useCallback(async () => {
    if (!academyId) {
      setSubscription(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [subRes, academyRes] = await Promise.all([
        supabase
          .from('saas_subscriptions')
          .select('*')
          .eq('academy_id', academyId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('academies')
          .select('is_active')
          .eq('id', academyId)
          .maybeSingle(),
      ]);

      if (subRes.error) throw subRes.error;

      const subData = subRes.data as SaasSubscription | null;
      const academyIsActive = academyRes.data?.is_active !== false;

      let computed: any = null;
      try {
        const { data: rpcData } = await supabase
          .rpc('get_academy_subscription_status', { target_academy_id: academyId });
        computed = Array.isArray(rpcData) && rpcData.length > 0 ? rpcData[0] : null;
      } catch {
        computed = null;
      }

      setSubscription(subData);

      const now = new Date();
      const isTrialStatus = subData?.status === 'trial';
      const targetExpiryStr = isTrialStatus
        ? (subData?.trial_ends_at || subData?.expires_at)
        : (subData?.expires_at || subData?.trial_ends_at);

      let calcDays = 0;
      let hasValidTime = false;

      if (targetExpiryStr) {
        const expiryDate = new Date(targetExpiryStr);
        const diffTime = expiryDate.getTime() - now.getTime();
        calcDays = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
        hasValidTime = diffTime > 0;
      }

      const calcIsActive = academyIsActive && (subData?.status === 'active' ? hasValidTime || !targetExpiryStr : hasValidTime);

      const finalIsActive = computed ? Boolean(computed.is_active) && academyIsActive : calcIsActive;
      const finalIsTrial = computed ? Boolean(computed.is_trial) : (isTrialStatus && hasValidTime);

      setComputedData({
        isActive: finalIsActive,
        isTrial: finalIsTrial,
        daysRemaining: computed ? Number(computed.days_remaining) || 0 : calcDays,
        status: computed?.status || subData?.status || (finalIsActive ? 'active' : 'trial'),
      });
    } catch (err: any) {
      console.error('🚨 Error fetching subscription:', err);
      const fallbackMsg = t('subscription.errors.fetchFailed', 'فشل جلب بيانات الاشتراك');
      setError(err?.message || fallbackMsg);
    } finally {
      setLoading(false);
    }
  }, [academyId, t]);

  // 3. الاشتراك بالبث المباشر (Realtime) في قناة فريدة قبل subscribe()
  useEffect(() => {
    if (!academyId || !supabase || typeof supabase.channel !== 'function') {
      setSubscription(null);
      setLoading(false);
      return;
    }

    fetchSubscription();

    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      const channelName = `sub_realtime_${academyId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'saas_subscriptions',
            filter: `academy_id=eq.${academyId}`,
          },
          () => {
            fetchSubscription();
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'academies',
            filter: `id=eq.${academyId}`,
          },
          () => {
            fetchSubscription();
          }
        )
        .subscribe();
    } catch (err) {
      console.error('🚨 Realtime subscription error:', err);
    }

    return () => {
      if (channel && typeof supabase.removeChannel === 'function') {
        try {
          supabase.removeChannel(channel);
        } catch (err) {
          console.error('🚨 Error removing realtime channel:', err);
        }
      }
    };
  }, [academyId, fetchSubscription]);

  const isPending = Boolean(
    subscription?.status === 'pending_verification' ||
    subscription?.status === 'unpaid' ||
    subscription?.status === 'past_due'
  );

  const isExpired = !computedData.isActive && !computedData.isTrial && !isPending;

  return {
    subscription,
    isActive: computedData.isActive,
    isPending,
    isExpired,
    isTrial: computedData.isTrial,
    daysRemaining: computedData.daysRemaining,
    loading,
    error,
    refetch: fetchSubscription,
  };
}

export default useSubscription;
