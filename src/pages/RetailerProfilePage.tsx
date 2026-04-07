import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Phone, Store, Package, ChevronRight, Moon, Sun, LogOut, Settings, Globe, Upload, ShoppingBag, Save, MessageSquare, Truck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage, languageNames, Language } from '@/contexts/LanguageContext';
import { useThemeMode } from '@/contexts/ThemeContext';
import { getStoreCapacity, setStoreCapacity } from '@/lib/store';
import { getStoreOrders, syncStoreToCloud, syncProductsToCloud } from '@/lib/storeSync';
import { supabase } from '@/integrations/supabase/client';
import AppLayout from '@/components/AppLayout';
import StoreQRCode from '@/components/StoreQRCode';
import { toast } from 'sonner';
import FeedbackForm from '@/components/FeedbackForm';

const RetailerProfilePage = () => {
  const navigate = useNavigate();
  const { user, logout, updateUser } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const { mode, toggleMode } = useThemeMode();
  const [activeTab, setActiveTab] = useState<'qr' | 'orders' | 'settings'>('qr');
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [shopName, setShopName] = useState(user?.shopName || '');
  const [capacity, setCapacity] = useState(String(getStoreCapacity()));
  const [syncing, setSyncing] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [deliveryEnabled, setDeliveryEnabled] = useState(false);
  const [deliveryCharge, setDeliveryCharge] = useState('0');

  const languages = Object.entries(languageNames) as [Language, string][];

  useEffect(() => {
    if (user) {
      loadOrders();
      loadStoreSettings();
    }
  }, [user]);

  const loadStoreSettings = async () => {
    if (!user) return;
    const { data } = await supabase.from('stores').select('is_delivery_available, delivery_charge').eq('id', user.id).maybeSingle();
    if (data) {
      setDeliveryEnabled(!!data.is_delivery_available);
      setDeliveryCharge(String(data.delivery_charge || 0));
    }
  };

  const loadOrders = async () => {
    if (!user) return;
    setLoading(true);
    const data = await getStoreOrders(user.id);
    setOrders(data);
    setLoading(false);
  };

  const handleSave = () => {
    if (user) {
      updateUser({ ...user, shopName, storeCapacity: Number(capacity) });
      setStoreCapacity(Number(capacity));
      toast.success(t('set.saved'));
    }
  };

  const handleSyncToCloud = async () => {
    if (!user) return;
    setSyncing(true);
    try {
      await syncStoreToCloud(user);
      await syncProductsToCloud(user.id);
      toast.success('Store & products synced to cloud!');
    } catch {
      toast.error('Sync failed. Please try again.');
    }
    setSyncing(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const statusColor = (s: string) => {
    if (s === 'delivered') return 'bg-accent/15 text-accent';
    if (s === 'pending') return 'bg-warning/15 text-warning';
    if (s === 'rejected') return 'bg-destructive/15 text-destructive';
    return 'bg-info/15 text-info';
  };

  const pendingCount = orders.filter(o => o.status === 'pending').length;
  const deliveredCount = orders.filter(o => o.status === 'delivered').length;
  const totalRevenue = orders.filter(o => o.status !== 'rejected').reduce((s, o) => s + Number(o.total_amount), 0);

  const inputClass = "w-full rounded-xl border border-border bg-card px-4 py-3 text-base text-foreground focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <AppLayout>
      <div className="page-container">
        {/* Header */}
        <div className="bg-primary text-primary-foreground px-4 pt-5 pb-6">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-primary-foreground/20 flex items-center justify-center border-2 border-primary-foreground/30">
              <Store className="h-8 w-8" />
            </div>
            <div className="flex-1">
              <h1 className="text-xl font-bold">{user?.shopName || 'My Shop'}</h1>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="text-xs bg-primary-foreground/20 px-2 py-0.5 rounded-full font-mono tracking-wide">
                  🆔 {user?.shopId || localStorage.getItem('ds_shop_id') || 'N/A'}
                </span>
              </div>
              <p className="text-xs opacity-70 flex items-center gap-1 mt-1">
                <Phone className="h-3 w-3" /> {user?.phone || localStorage.getItem('ds_user_phone')}
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="flex gap-3 mt-4">
            <div className="flex-1 rounded-xl bg-primary-foreground/15 backdrop-blur-sm p-3 text-center">
              <p className="text-lg font-bold">{orders.length}</p>
              <p className="text-[10px] opacity-80">Total Orders</p>
            </div>
            <div className="flex-1 rounded-xl bg-primary-foreground/15 backdrop-blur-sm p-3 text-center">
              <p className="text-lg font-bold">{pendingCount}</p>
              <p className="text-[10px] opacity-80">Pending</p>
            </div>
            <div className="flex-1 rounded-xl bg-primary-foreground/15 backdrop-blur-sm p-3 text-center">
              <p className="text-lg font-bold">₹{totalRevenue.toLocaleString('en-IN')}</p>
              <p className="text-[10px] opacity-80">Revenue</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border bg-card sticky top-0 z-10">
          <button
            onClick={() => setActiveTab('qr')}
            className={`flex-1 py-3 text-sm font-semibold text-center relative transition-colors ${
              activeTab === 'qr' ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            🔗 QR & ID
            {activeTab === 'qr' && <div className="absolute bottom-0 left-1/4 right-1/4 h-0.5 bg-primary rounded-full" />}
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`flex-1 py-3 text-sm font-semibold text-center relative transition-colors ${
              activeTab === 'orders' ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            <Package className="h-4 w-4 inline mr-1.5" />
            Orders
            {pendingCount > 0 && (
              <span className="ml-1 bg-destructive text-destructive-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                {pendingCount}
              </span>
            )}
            {activeTab === 'orders' && <div className="absolute bottom-0 left-1/4 right-1/4 h-0.5 bg-primary rounded-full" />}
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex-1 py-3 text-sm font-semibold text-center relative transition-colors ${
              activeTab === 'settings' ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            <Settings className="h-4 w-4 inline mr-1.5" />
            Settings
            {activeTab === 'settings' && <div className="absolute bottom-0 left-1/4 right-1/4 h-0.5 bg-primary rounded-full" />}
          </button>
        </div>

        {/* QR & ID Tab */}
        {activeTab === 'qr' && (
          <div className="p-4 space-y-4">
            {/* Unique Shop ID Card */}
            <div className="stat-card space-y-2 text-center">
              <h3 className="font-bold text-foreground text-lg">🆔 Your Unique Shop ID</h3>
              <p className="text-2xl font-mono font-bold text-primary tracking-wider">
                {user?.shopId || localStorage.getItem('ds_shop_id') || 'N/A'}
              </p>
              <p className="text-xs text-muted-foreground">
                Share this ID with customers so they can find your store
              </p>
              <button
                onClick={() => {
                  const id = user?.shopId || localStorage.getItem('ds_shop_id') || '';
                  navigator.clipboard.writeText(id);
                  toast.success('Shop ID copied!');
                }}
                className="mx-auto px-4 py-2 rounded-lg bg-primary/10 text-primary text-sm font-medium"
              >
                📋 Copy Shop ID
              </button>
            </div>

            {/* QR Code */}
            {(user?.shopId || localStorage.getItem('ds_shop_id')) && (
              <StoreQRCode
                shopId={user?.shopId || localStorage.getItem('ds_shop_id')!}
                shopName={user?.shopName || localStorage.getItem('ds_shop_name') || 'My Shop'}
              />
            )}

            {/* Store Link */}
            <div className="stat-card space-y-2 text-center">
              <h3 className="font-semibold text-foreground">🌐 Your Store Link</h3>
              <p className="text-xs text-muted-foreground font-mono break-all bg-muted/50 rounded-lg p-3">
                {window.location.origin}/store/{user?.shopId || localStorage.getItem('ds_shop_id')}
              </p>
              <button
                onClick={() => {
                  const url = `${window.location.origin}/store/${user?.shopId || localStorage.getItem('ds_shop_id')}`;
                  navigator.clipboard.writeText(url);
                  toast.success('Store link copied!');
                }}
                className="mx-auto px-4 py-2 rounded-lg bg-accent/10 text-accent text-sm font-medium"
              >
                📋 Copy Store Link
              </button>
            </div>
          </div>
        )}

        {/* Content */}
        {activeTab === 'orders' && (
          <div className="p-4 space-y-3">
            {loading ? (
              <div className="text-center py-10">
                <div className="animate-spin h-7 w-7 border-2 border-primary border-t-transparent rounded-full mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">Loading orders...</p>
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingBag className="h-14 w-14 text-muted-foreground/40 mx-auto mb-3" />
                <p className="font-semibold text-foreground">No orders received yet</p>
                <p className="text-sm text-muted-foreground mt-1">Sync your store & share QR code to start receiving orders</p>
              </div>
            ) : (
              orders.map(order => (
                <button
                  key={order.id}
                  onClick={() => navigate('/orders')}
                  className="w-full rounded-2xl bg-card border border-border p-4 text-left shadow-sm active:scale-[0.99] transition-transform"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="font-bold text-foreground text-sm">{order.customer_name}</p>
                      <p className="text-xs text-muted-foreground">📱 {order.customer_phone}</p>
                    </div>
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${statusColor(order.status)}`}>
                      {order.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <div className="flex items-center gap-1">
                      <p className="text-sm font-bold text-primary">₹{order.total_amount}</p>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="p-4 space-y-4">
            {/* Dark Mode */}
            <button
              onClick={toggleMode}
              className="w-full stat-card flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                {mode === 'dark' ? <Moon className="h-5 w-5 text-primary" /> : <Sun className="h-5 w-5 text-warning" />}
                <div className="text-left">
                  <p className="font-semibold text-foreground">Dark Mode</p>
                  <p className="text-xs text-muted-foreground">{mode === 'dark' ? 'Dark theme active' : 'Light theme active'}</p>
                </div>
              </div>
              <div className={`w-12 h-7 rounded-full relative transition-colors ${mode === 'dark' ? 'bg-primary' : 'bg-muted'}`}>
                <div className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${mode === 'dark' ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </div>
            </button>

            {/* Language */}
            <div className="stat-card space-y-3">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <Globe className="h-5 w-5" /> {t('set.language')}
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {languages.map(([code, name]) => (
                  <button
                    key={code}
                    className={`rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                      language === code
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary text-secondary-foreground hover:bg-muted'
                    }`}
                    onClick={() => setLanguage(code)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>

            {/* Shop Details */}
            <div className="stat-card space-y-3">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <Store className="h-5 w-5" /> {t('set.shopDetails')}
              </h3>
              <div>
                <label className="text-sm text-muted-foreground">{t('set.shopName')}</label>
                <input className={inputClass} value={shopName} onChange={e => setShopName(e.target.value)} />
              </div>
              <div>
                <label className="text-sm text-muted-foreground">{t('set.shopId')}</label>
                <p className="text-lg font-bold text-foreground">{user?.shopId}</p>
              </div>
              <div>
                <label className="text-sm text-muted-foreground">Store Capacity</label>
                <input className={inputClass} type="number" value={capacity} onChange={e => setCapacity(e.target.value)} />
              </div>
            </div>

            {/* Delivery Settings */}
            <div className="stat-card space-y-3">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <Truck className="h-5 w-5" /> Delivery Settings
              </h3>
              <button
                onClick={async () => {
                  const newVal = !deliveryEnabled;
                  setDeliveryEnabled(newVal);
                  if (user) {
                    await supabase.from('stores').update({ is_delivery_available: newVal }).eq('id', user.id);
                  }
                }}
                className="w-full flex items-center justify-between"
              >
                <div className="text-left">
                  <p className="font-medium text-foreground text-sm">Enable Delivery</p>
                  <p className="text-xs text-muted-foreground">Allow customers to order for delivery</p>
                </div>
                <div className={`w-12 h-7 rounded-full relative transition-colors ${deliveryEnabled ? 'bg-primary' : 'bg-muted'}`}>
                  <div className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${deliveryEnabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </div>
              </button>
              {deliveryEnabled && (
                <div>
                  <label className="text-sm text-muted-foreground">Delivery Charge (₹)</label>
                  <input
                    className={inputClass}
                    type="number"
                    value={deliveryCharge}
                    onChange={e => setDeliveryCharge(e.target.value)}
                    onBlur={async () => {
                      if (user) {
                        await supabase.from('stores').update({ delivery_charge: Number(deliveryCharge) }).eq('id', user.id);
                        toast.success('Delivery charge updated!');
                      }
                    }}
                    placeholder="e.g. 20"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Set to 0 for free delivery</p>
                </div>
              )}
            </div>

            <button
              onClick={handleSave}
              className="w-full rounded-xl bg-primary py-3.5 text-lg font-semibold text-primary-foreground flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              <Save className="h-5 w-5" /> {t('set.saveSettings')}
            </button>

            {/* Cloud Sync & QR */}
            {user && (
              <>
                <div className="stat-card space-y-3">
                  <h3 className="font-semibold text-foreground flex items-center gap-2">
                    <Upload className="h-5 w-5" /> Online Ordering
                  </h3>
                  <button
                    onClick={handleSyncToCloud}
                    disabled={syncing}
                    className="w-full rounded-xl bg-accent py-3 text-accent-foreground font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Upload className={`h-5 w-5 ${syncing ? 'animate-spin' : ''}`} />
                    {syncing ? 'Syncing...' : 'Sync Store to Cloud'}
                  </button>
                </div>
                <StoreQRCode shopId={user.shopId} shopName={user.shopName} />
              </>
            )}

            {/* Feedback */}
            <button
              onClick={() => setShowFeedback(true)}
              className="w-full stat-card flex items-center gap-3 active:scale-[0.99] transition-transform"
            >
              <MessageSquare className="h-5 w-5 text-primary" />
              <div className="text-left flex-1">
                <p className="font-semibold text-foreground">Send Feedback</p>
                <p className="text-xs text-muted-foreground">Help us improve Dukkzy</p>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>

            {/* Logout */}
            <button
              onClick={handleLogout}
              className="w-full rounded-xl border border-destructive py-3.5 text-lg font-semibold text-destructive flex items-center justify-center gap-2"
            >
              <LogOut className="h-5 w-5" /> {t('set.logout')}
            </button>
          </div>
        )}
      </div>
      {showFeedback && (
        <FeedbackForm
          userName={user?.shopName || 'Retailer'}
          userType="shopkeeper"
          onClose={() => setShowFeedback(false)}
        />
      )}
    </AppLayout>
  );
};

export default RetailerProfilePage;
