import { useState } from 'react';
import { ArrowLeft, Crown, Zap, Shield, Check, X, Tag, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '@/components/AppLayout';
import { useSubscription, PLAN_FEATURES, PLAN_PRICES, PlanType } from '@/hooks/useSubscription';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const plans: { type: PlanType; name: string; icon: typeof Crown; color: string; bg: string; features: string[] }[] = [
  {
    type: 'basic', name: 'Basic', icon: Zap, color: 'text-info', bg: 'from-info/20 to-info/5',
    features: ['Inventory Management', 'Billing System', 'Lalaji AI Advisor', 'Advanced Reports'],
  },
  {
    type: 'pro', name: 'Pro', icon: Crown, color: 'text-warning', bg: 'from-warning/20 to-warning/5',
    features: ['Everything in Basic', 'QR Code Store', 'Online Ordering', 'Demand Predictions', 'Priority Support'],
  },
];

const allFeatures = [
  { key: 'inventory', label: 'Inventory Management' },
  { key: 'billing', label: 'Billing System' },
  { key: 'lalajiAI', label: 'Lalaji AI Advisor' },
  { key: 'qrStore', label: 'QR Code Store' },
  { key: 'onlineOrdering', label: 'Online Ordering' },
  { key: 'advancedReports', label: 'Advanced Reports' },
  { key: 'predictions', label: 'Demand Predictions' },
];

export default function SubscriptionPage() {
  const navigate = useNavigate();
  const { currentPlan, daysLeft, isExpired, storeId, phone, refetch } = useSubscription();
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState<{ amount: number; code: string; couponId: string } | null>(null);
  const [applying, setApplying] = useState(false);
  const [subscribing, setSubscribing] = useState<PlanType | null>(null);

  const applyCoupon = async (planPrice: number) => {
    if (!couponCode.trim()) return;
    setApplying(true);
    const { data } = await supabase
      .from('admin_coupons')
      .select('*')
      .eq('code', couponCode.toUpperCase().trim())
      .eq('is_active', true)
      .limit(1);

    if (!data || data.length === 0) {
      toast.error('Invalid or expired coupon');
      setApplying(false);
      return;
    }

    const coupon = data[0];
    const now = new Date();
    if (new Date(coupon.valid_from) > now || new Date(coupon.valid_until) < now) {
      toast.error('Coupon has expired');
      setApplying(false);
      return;
    }
    if (coupon.used_count >= coupon.max_uses) {
      toast.error('Coupon usage limit reached');
      setApplying(false);
      return;
    }

    // Check if already redeemed by this store
    const { data: redeemed } = await supabase
      .from('coupon_redemptions')
      .select('id')
      .eq('coupon_id', coupon.id)
      .eq('store_id', storeId)
      .limit(1);

    if (redeemed && redeemed.length > 0) {
      toast.error('You have already used this coupon');
      setApplying(false);
      return;
    }

    let discount = 0;
    if (coupon.discount_type === 'flat') {
      discount = coupon.discount_value;
    } else {
      discount = (planPrice * coupon.discount_value) / 100;
      if (coupon.max_discount && discount > coupon.max_discount) {
        discount = coupon.max_discount;
      }
    }
    discount = Math.min(discount, planPrice);

    setCouponDiscount({ amount: discount, code: coupon.code, couponId: coupon.id });
    toast.success(`Coupon applied! ₹${discount} off`);
    setApplying(false);
  };

  const handleSubscribe = async (planType: PlanType) => {
    setSubscribing(planType);
    const price = PLAN_PRICES[planType];
    const discount = couponDiscount?.amount || 0;
    const finalAmount = Math.max(0, price - discount);

    // Record subscription
    const { error } = await supabase.from('store_subscriptions').insert({
      store_id: storeId,
      owner_phone: phone,
      plan_type: planType,
      amount_paid: finalAmount,
      payment_status: 'completed',
      coupon_code: couponDiscount?.code || null,
      discount_amount: discount,
      is_active: true,
    } as any);

    if (error) {
      toast.error('Subscription failed. Try again.');
      setSubscribing(null);
      return;
    }

    // Record coupon redemption
    if (couponDiscount) {
      await supabase.from('coupon_redemptions').insert({
        coupon_id: couponDiscount.couponId,
        store_id: storeId,
        owner_phone: phone,
        discount_applied: discount,
      } as any);
      // Increment used_count
      await supabase.from('admin_coupons').update({ used_count: (await supabase.from('admin_coupons').select('used_count').eq('id', couponDiscount.couponId).single()).data?.used_count! + 1 } as any).eq('id', couponDiscount.couponId);
    }

    toast.success(`🎉 ${planType === 'pro' ? 'Pro' : 'Basic'} plan activated!`);
    await refetch();
    setSubscribing(null);
    setCouponDiscount(null);
    setCouponCode('');
  };

  return (
    <AppLayout>
      <div className="page-container">
        <div className="page-header flex items-center gap-3">
          <button onClick={() => navigate(-1)}><ArrowLeft className="h-6 w-6" /></button>
          <h1 className="text-xl font-bold">Subscription Plans</h1>
        </div>

        <div className="p-4 space-y-4">
          {/* Current Plan */}
          <div className="rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/10 to-primary/5 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Current Plan</p>
                <p className="text-2xl font-bold text-primary capitalize">{currentPlan}</p>
              </div>
              <Shield className="h-10 w-10 text-primary/40" />
            </div>
            {currentPlan !== 'free' && (
              <p className={`text-sm mt-2 ${isExpired ? 'text-destructive' : 'text-muted-foreground'}`}>
                {isExpired ? '⚠️ Plan expired! Renew to keep features.' : `${daysLeft} days remaining`}
              </p>
            )}
          </div>

          {/* Feature Comparison */}
          <div className="rounded-2xl border border-border bg-card p-4">
            <h3 className="font-semibold text-foreground mb-3">Feature Comparison</h3>
            <div className="grid grid-cols-4 gap-1 text-xs">
              <div className="font-medium text-muted-foreground">Feature</div>
              <div className="text-center font-medium">Free</div>
              <div className="text-center font-medium text-info">Basic</div>
              <div className="text-center font-medium text-warning">Pro</div>
              {allFeatures.map(f => (
                <>
                  <div key={f.key} className="py-1.5 text-foreground">{f.label}</div>
                  {(['free', 'basic', 'pro'] as PlanType[]).map(p => (
                    <div key={`${f.key}-${p}`} className="flex justify-center py-1.5">
                      {PLAN_FEATURES[p][f.key as keyof typeof PLAN_FEATURES['free']]
                        ? <Check className="h-4 w-4 text-accent" />
                        : <X className="h-4 w-4 text-muted-foreground/30" />}
                    </div>
                  ))}
                </>
              ))}
            </div>
          </div>

          {/* Coupon Code */}
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center gap-2 mb-3">
              <Tag className="h-5 w-5 text-accent" />
              <span className="font-semibold text-foreground">Have a Coupon?</span>
            </div>
            <div className="flex gap-2">
              <input
                className="flex-1 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground uppercase"
                placeholder="Enter coupon code"
                value={couponCode}
                onChange={e => setCouponCode(e.target.value)}
              />
              <button
                onClick={() => applyCoupon(PLAN_PRICES.pro)}
                disabled={applying || !couponCode.trim()}
                className="rounded-xl bg-accent px-4 py-2.5 text-accent-foreground text-sm font-medium disabled:opacity-50"
              >
                {applying ? '...' : 'Apply'}
              </button>
            </div>
            {couponDiscount && (
              <p className="text-sm text-accent mt-2 flex items-center gap-1">
                <Sparkles className="h-4 w-4" /> ₹{couponDiscount.amount} discount applied!
              </p>
            )}
          </div>

          {/* Plan Cards */}
          {plans.map(plan => {
            const price = PLAN_PRICES[plan.type];
            const discount = couponDiscount?.amount || 0;
            const finalPrice = Math.max(0, price - discount);
            const isCurrentPlan = currentPlan === plan.type && !isExpired;
            const Icon = plan.icon;

            return (
              <div key={plan.type} className={`rounded-2xl border-2 ${isCurrentPlan ? 'border-primary' : 'border-border'} bg-gradient-to-br ${plan.bg} p-5`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Icon className={`h-6 w-6 ${plan.color}`} />
                    <h3 className="text-lg font-bold text-foreground">{plan.name}</h3>
                  </div>
                  <div className="text-right">
                    {discount > 0 && <p className="text-xs text-muted-foreground line-through">₹{price}/mo</p>}
                    <p className="text-2xl font-bold text-foreground">₹{finalPrice}<span className="text-sm font-normal text-muted-foreground">/mo</span></p>
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  {plan.features.map(f => (
                    <div key={f} className="flex items-center gap-2 text-sm text-foreground">
                      <Check className="h-4 w-4 text-accent shrink-0" />
                      {f}
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => handleSubscribe(plan.type)}
                  disabled={isCurrentPlan || subscribing === plan.type}
                  className={`w-full rounded-xl py-3 font-semibold text-base transition-all ${
                    isCurrentPlan
                      ? 'bg-muted text-muted-foreground cursor-default'
                      : 'bg-primary text-primary-foreground active:scale-[0.98]'
                  }`}
                >
                  {subscribing === plan.type ? 'Processing...' : isCurrentPlan ? 'Current Plan' : `Subscribe — ₹${finalPrice}/mo`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
