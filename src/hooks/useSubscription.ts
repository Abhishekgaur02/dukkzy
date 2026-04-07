import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export type PlanType = 'free' | 'basic' | 'pro';

export interface Subscription {
  id: string;
  store_id: string;
  owner_phone: string;
  plan_type: PlanType;
  amount_paid: number;
  payment_status: string;
  starts_at: string;
  expires_at: string;
  is_active: boolean;
  coupon_code: string | null;
  discount_amount: number;
}

export interface PlanFeatures {
  inventory: boolean;
  billing: boolean;
  lalajiAI: boolean;
  qrStore: boolean;
  onlineOrdering: boolean;
  advancedReports: boolean;
  predictions: boolean;
}

export const PLAN_FEATURES: Record<PlanType, PlanFeatures> = {
  free: { inventory: true, billing: true, lalajiAI: false, qrStore: false, onlineOrdering: false, advancedReports: false, predictions: false },
  basic: { inventory: true, billing: true, lalajiAI: true, qrStore: false, onlineOrdering: false, advancedReports: true, predictions: false },
  pro: { inventory: true, billing: true, lalajiAI: true, qrStore: true, onlineOrdering: true, advancedReports: true, predictions: true },
};

export const PLAN_PRICES: Record<PlanType, number> = { free: 0, basic: 50, pro: 150 };

export function useSubscription() {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);

  const storeId = localStorage.getItem('ds_store_id') || '';
  const phone = localStorage.getItem('ds_user_phone') || '';

  const fetchSubscription = useCallback(async () => {
    if (!storeId) { setLoading(false); return; }
    const { data } = await supabase
      .from('store_subscriptions')
      .select('*')
      .eq('store_id', storeId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1);

    if (data && data.length > 0) {
      const sub = data[0] as unknown as Subscription;
      // Check expiry
      if (new Date(sub.expires_at) < new Date()) {
        sub.is_active = false;
        sub.plan_type = 'free' as PlanType;
      }
      setSubscription(sub);
    }
    setLoading(false);
  }, [storeId]);

  useEffect(() => { fetchSubscription(); }, [fetchSubscription]);

  const currentPlan: PlanType = subscription?.is_active ? (subscription.plan_type as PlanType) : 'free';
  const features = PLAN_FEATURES[currentPlan];
  const isExpired = subscription ? new Date(subscription.expires_at) < new Date() : false;
  const daysLeft = subscription ? Math.max(0, Math.ceil((new Date(subscription.expires_at).getTime() - Date.now()) / 86400000)) : 0;

  const hasFeature = (feature: keyof PlanFeatures) => features[feature];

  return { subscription, loading, currentPlan, features, isExpired, daysLeft, hasFeature, refetch: fetchSubscription, storeId, phone };
}
