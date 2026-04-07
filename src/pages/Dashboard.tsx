import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { ShoppingCart, Package, Users, BarChart3, TrendingUp, AlertTriangle, IndianRupee, Settings, Plus, Lightbulb, Heart, ArrowUpRight, ArrowDownRight, Crown } from 'lucide-react';
import { useSubscription } from '@/hooks/useSubscription';
import NotificationBell from '@/components/NotificationBell';
import { getTodayTotal, getTodayProfit, getProducts, getLowStockProducts, getTotalUdhar, getBusinessHealthScore, getDailyAdvice, getHighestProfitProduct } from '@/lib/store';
import AppLayout from '@/components/AppLayout';
import { supabase } from '@/integrations/supabase/client';

const Dashboard = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  // Auto-sync pending store registration
  useEffect(() => {
    const pending = localStorage.getItem('ds_pending_store_sync');
    if (!pending) return;
    const storeData = JSON.parse(pending);
    supabase.from('stores').upsert(storeData, { onConflict: 'id' }).then(({ error }) => {
      if (!error) {
        localStorage.removeItem('ds_pending_store_sync');
        const phone = localStorage.getItem('ds_user_phone');
        if (phone) {
          supabase.from('user_profiles').upsert({
            phone, role: 'shopkeeper', name: localStorage.getItem('ds_owner_name') || '',
            store_id: storeData.id, latitude: storeData.latitude, longitude: storeData.longitude,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'phone' });
        }
        console.log('Pending store synced to cloud');
      }
    });
  }, []);

  const shopName = user?.shopName || localStorage.getItem('ds_shop_name') || 'My Shop';
  const shopId = user?.shopId || localStorage.getItem('ds_shop_id') || '';
  const todaySales = getTodayTotal();
  const todayProfit = getTodayProfit();
  const totalProducts = getProducts().length;
  const lowStock = getLowStockProducts();
  const totalUdhar = getTotalUdhar();
  const health = getBusinessHealthScore();
  const advice = getDailyAdvice();
  const topProfit = getHighestProfitProduct();
  const { currentPlan, daysLeft, isExpired } = useSubscription();

  const stats = [
    { label: t('dash.todaySales'), value: `₹${todaySales.toLocaleString('en-IN')}`, icon: IndianRupee, color: 'text-primary', bg: 'bg-primary/10' },
    { label: "Today's Profit", value: `₹${todayProfit.toLocaleString('en-IN')}`, icon: TrendingUp, color: 'text-accent', bg: 'bg-accent/10' },
    { label: t('dash.totalItems'), value: totalProducts, icon: Package, color: 'text-info', bg: 'bg-info/10' },
    { label: t('dash.lowStock'), value: lowStock.length, icon: AlertTriangle, color: 'text-warning', bg: 'bg-warning/10' },
    { label: t('dash.totalUdhar'), value: `₹${totalUdhar.toLocaleString('en-IN')}`, icon: Users, color: 'text-destructive', bg: 'bg-destructive/10' },
  ];

  const quickActions = [
    { label: t('dash.createBill'), icon: ShoppingCart, path: '/bill', bg: 'bg-primary' },
    { label: 'Add Product', icon: Plus, path: '/inventory', bg: 'bg-info' },
    { label: t('dash.inventory'), icon: Package, path: '/inventory', bg: 'bg-accent' },
    { label: t('dash.udhar'), icon: Users, path: '/udhar', bg: 'bg-warning' },
    { label: t('dash.reports'), icon: BarChart3, path: '/reports', bg: 'bg-destructive' },
    { label: 'Prediction', icon: TrendingUp, path: '/prediction', bg: 'bg-info' },
  ];

  const healthColor = health.score >= 70 ? 'text-accent' : health.score >= 40 ? 'text-warning' : 'text-destructive';
  const healthBg = health.score >= 70 ? 'bg-accent' : health.score >= 40 ? 'bg-warning' : 'bg-destructive';

  return (
    <AppLayout>
      <div className="page-container">
        <div className="page-header">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold">{shopName}</h1>
              <p className="text-sm opacity-80">ID: {shopId}</p>
            </div>
            <div className="flex items-center gap-3">
              <NotificationBell userPhone={localStorage.getItem('ds_user_phone') || ''} userType="shopkeeper" />
              <div className="text-right">
                <p className="text-2xl font-bold">₹{todaySales.toLocaleString('en-IN')}</p>
                <p className="text-xs opacity-80">{t('dash.todaySales')}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-4">
          {/* Subscription Banner */}
          <button onClick={() => navigate('/subscription')} className="w-full rounded-2xl border border-warning/30 bg-gradient-to-r from-warning/10 to-primary/10 p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Crown className="h-6 w-6 text-warning" />
              <div className="text-left">
                <p className="font-semibold text-foreground capitalize">{currentPlan} Plan</p>
                <p className="text-xs text-muted-foreground">
                  {currentPlan === 'free' ? 'Upgrade for more features' : isExpired ? '⚠️ Plan expired!' : `${daysLeft} days left`}
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-primary">{currentPlan === 'free' ? 'Upgrade →' : 'Manage →'}</span>
          </button>

          {/* Business Health Score */}
          <div className="stat-card">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Heart className={`h-5 w-5 ${healthColor}`} />
                <span className="font-semibold text-foreground">Business Health</span>
              </div>
              <span className={`text-2xl font-bold ${healthColor}`}>{health.score}/100</span>
            </div>
            <div className="h-2.5 rounded-full bg-secondary overflow-hidden mb-3">
              <div className={`h-full rounded-full ${healthBg} transition-all`} style={{ width: `${health.score}%` }} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {health.factors.map(f => (
                <div key={f.label} className="flex items-center gap-2 text-sm">
                  <div className={`h-2 w-2 rounded-full shrink-0 ${f.status === 'good' ? 'bg-accent' : f.status === 'warn' ? 'bg-warning' : 'bg-destructive'}`} />
                  <span className="text-muted-foreground truncate">{f.detail}</span>
                </div>
              ))}
            </div>
          </div>

          {/* AI Daily Advice */}
          {advice.length > 0 && (
            <div className="rounded-2xl border border-info/30 bg-info/5 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="h-5 w-5 text-info" />
                <span className="font-semibold text-foreground">AI Advice</span>
              </div>
              {advice.map((a, i) => (
                <p key={i} className="text-sm text-muted-foreground py-1 border-b border-info/10 last:border-0">{a}</p>
              ))}
            </div>
          )}

          {/* Highest Profit Product */}
          {topProfit && topProfit.profit > 0 && (
            <div className="rounded-2xl border border-accent/30 bg-accent/5 p-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Top Profit This Week</p>
                <p className="font-bold text-foreground">{topProfit.name}</p>
                <p className="text-sm font-semibold text-accent">₹{topProfit.profit} earned</p>
              </div>
              <ArrowUpRight className="h-8 w-8 text-accent/40" />
            </div>
          )}

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-3">
            {stats.map(({ label, value, icon: Icon, color, bg }) => (
              <div key={label} className="stat-card flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${bg} shrink-0`}>
                  <Icon className={`h-5 w-5 ${color}`} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground truncate">{label}</p>
                  <p className={`text-lg font-bold ${color}`}>{value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Quick Actions */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground mb-2">Quick Actions</h2>
            <div className="grid grid-cols-3 gap-3">
              {quickActions.map(({ label, icon: Icon, path, bg }) => (
                <button key={label} className="btn-dashboard" onClick={() => navigate(path)}>
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${bg}`}>
                    <Icon className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <span className="text-xs font-medium text-foreground">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Low Stock Alert */}
          {lowStock.length > 0 && (
            <div className="rounded-2xl border border-warning/30 bg-warning/5 p-4">
              <h3 className="mb-2 font-semibold text-warning flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                {t('dash.lowStockAlert')}
              </h3>
              {lowStock.slice(0, 5).map(p => (
                <div key={p.id} className="flex justify-between text-sm py-1.5 border-b border-warning/10 last:border-0">
                  <span className="text-foreground">{p.name}</span>
                  <span className="font-medium text-warning">{p.quantity} {t('dash.left')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
};

export default Dashboard;
