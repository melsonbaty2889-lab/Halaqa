import { supabase } from './supabase';

/**
 * تسجيل مدير أكاديمية جديد بأسلوب آمن عبر الدالة RPC
 */
export const registerAcademyAdmin = async ({
  userId,
  email,
  fullNameAr,
  fullNameEn,
  academyNameAr,
  academyNameEn,
  academySlug,
  tokenHash,
}) => {
  const { data, error } = await supabase.rpc('register_academy_admin', {
    p_user_id: userId,
    p_email: email,
    p_full_name: { ar: fullNameAr, en: fullNameEn },
    p_academy_name: { ar: academyNameAr, en: academyNameEn },
    p_academy_slug: academySlug,
    p_token_hash: tokenHash,
  });

  if (error) {
    throw new Error(error.message || 'حدث خطأ أثناء إنشاء حساب المدير');
  }

  return data;
};

/**
 * مراجعة طلب اشتراك أكاديمية (اعتماد أو رفض) بواسطة السوبر أدمن
 */
export const reviewSaasSubscriptionRequest = async ({
  subscriptionId,
  action,
  rejectionReason = null,
}) => {
  const { data, error } = await supabase.rpc('review_saas_subscription_request', {
    p_subscription_id: subscriptionId,
    p_action: action,
    p_rejection_reason: rejectionReason,
  });

  if (error) {
    throw new Error(error.message || 'تعذر تنفيذ مراجعة طلب الاشتراك');
  }

  return data;
};

/**
 * اعتماد/تفعيل اشتراك أكاديمية مباشرة بواسطة السوبر أدمن
 */
export const approveAcademySubscriptionRpc = async ({
  academyId,
  planType,
  price = 0,
  paymentMethod = null,
  notes = null,
  couponId = null,
}) => {
  const { data, error } = await supabase.rpc('approve_academy_subscription', {
    p_academy_id: academyId,
    p_plan_type: planType,
    p_price: price,
    p_payment_method: paymentMethod,
    p_notes: notes,
    p_coupon_id: couponId,
  });

  if (error) {
    throw new Error(error.message || 'تعذر اعتماد اشتراك الأكاديمية');
  }

  return data;
};

export default {
  registerAcademyAdmin,
  reviewSaasSubscriptionRequest,
  approveAcademySubscriptionRpc,
};
