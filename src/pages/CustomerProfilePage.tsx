import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Phone, Package, ChevronRight, Moon, Sun, LogOut, Settings, Globe, ShoppingBag, MapPin, MessageSquare } from 'lucide-react';
import { useThemeMode } from '@/contexts/ThemeContext';
import { supabase } from '@/integrations/supabase/client';
import FeedbackForm from '@/components/FeedbackForm';

const CustomerProfilePage = () => {
  const navigate = useNavigate();
  const { mode, toggleMode } = useThemeMode();
  const customerName = localStorage.getItem('ds_customer_name') || 'Guest';
  const customerPhone = localStorage.getItem('ds_user_phone') || '';
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'orders' | 'settings'>('orders');
  const [showFeedback, setShowFeedback] = useState(false);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    if (!customerPhone) { setLoading(false); return; }
    const { data } = await supabase
      .from('customer_orders')
      .select('*')
      .eq('customer_phone', customerPhone)
      .order('created_at', { ascending: false })
      .limit(50);
    setOrders(data || []);
    setLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('ds_user_phone');
    localStorage.removeItem('ds_user_role');
    localStorage.removeItem('ds_customer_name');
    sessionStorage.removeItem('customer_info');
    navigate('/', { replace: true });
  };

  const statusColor = (s: string) => {
    if (s === 'delivered') return 'bg-accent/15 text-accent';
    if (s === 'pending') return 'bg-warning/15 text-warning';
    if (s === 'rejected') return 'bg-destructive/15 text-destructive';
    if (s === 'preparing') return 'bg-info/15 text-info';
    return 'bg-primary/15 text-primary';
  };

  const statusIcon = (s: string) => {
    if (s === 'delivered') return '✅';
    if (s === 'pending') return '⏳';
    if (s === 'rejected') return '❌';
    if (s === 'preparing') return '👨‍🍳';
    if (s === 'ready') return '📦';
    return '🔄';
  };

  return (
    <div className="customer-theme h-[100dvh] flex flex-col bg-background">
      {/* Header with profile */}
      <div className="shrink-0 bg-gradient-to-br from-primary to-[hsl(280,70%,40%)] text-white px-4 pt-6 pb-6">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border-2 border-white/30">
            <User className="h-8 w-8" />
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-bold">{customerName}</h1>
            <p className="text-sm opacity-80 flex items-center gap-1">
              <Phone className="h-3 w-3" /> {customerPhone || 'Not set'}
            </p>
          </div>
        </div>

        {/* Stats row */}
        <div className="flex gap-3 mt-4">
          <div className="flex-1 rounded-xl bg-white/15 backdrop-blur-sm p-3 text-center">
            <p className="text-lg font-bold">{orders.length}</p>
            <p className="text-[10px] opacity-80">Total Orders</p>
          </div>
          <div className="flex-1 rounded-xl bg-white/15 backdrop-blur-sm p-3 text-center">
            <p className="text-lg font-bold">{orders.filter(o => o.status === 'delivered').length}</p>
            <p className="text-[10px] opacity-80">Delivered</p>
          </div>
          <div className="flex-1 rounded-xl bg-white/15 backdrop-blur-sm p-3 text-center">
            <p className="text-lg font-bold">{orders.filter(o => o.status === 'pending').length}</p>
            <p className="text-[10px] opacity-80">Active</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="shrink-0 flex border-b border-border bg-card">
        <button
          onClick={() => setActiveTab('orders')}
          className={`flex-1 py-3 text-sm font-semibold text-center relative transition-colors ${
            activeTab === 'orders' ? 'text-primary' : 'text-muted-foreground'
          }`}
        >
          <Package className="h-4 w-4 inline mr-1.5" />
          Order History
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

      {/* Content */}
      <div className="flex-1 overflow-y-auto pb-20">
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
                <p className="font-semibold text-foreground">No orders yet</p>
                <p className="text-sm text-muted-foreground mt-1">Browse stores and place your first order!</p>
                <button
                  onClick={() => navigate('/customer-home')}
                  className="mt-4 px-6 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-medium"
                >
                  Browse Stores
                </button>
              </div>
            ) : (
              orders.map(order => (
                <button
                  key={order.id}
                  onClick={() => navigate(`/track/${order.id}`)}
                  className="w-full rounded-2xl bg-card border border-border p-4 text-left shadow-sm active:scale-[0.99] transition-transform"
                >
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-bold text-foreground text-sm">
                      {statusIcon(order.status)} Order #{order.id.slice(0, 8)}
                    </p>
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${statusColor(order.status)}`}>
                      {order.status.toUpperCase()}
                    </span>
                  </div>
                  {order.delivery_address && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mb-1">
                      <MapPin className="h-3 w-3" /> {order.delivery_address}
                    </p>
                  )}
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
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
          <div className="p-4 space-y-3">
            {/* Dark Mode */}
            <button
              onClick={toggleMode}
              className="w-full rounded-2xl bg-card border border-border p-4 flex items-center justify-between shadow-sm"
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

            {/* Account Info */}
            <div className="rounded-2xl bg-card border border-border p-4 shadow-sm space-y-3">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <User className="h-5 w-5 text-primary" /> Account Details
              </h3>
              <div>
                <p className="text-xs text-muted-foreground">Name</p>
                <p className="font-medium text-foreground">{customerName}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Phone</p>
                <p className="font-medium text-foreground">{customerPhone || 'Not set'}</p>
              </div>
            </div>

            {/* Feedback */}
            <button
              onClick={() => setShowFeedback(true)}
              className="w-full rounded-2xl bg-card border border-border p-4 flex items-center gap-3 shadow-sm active:scale-[0.99] transition-transform"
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
              className="w-full rounded-2xl border border-destructive py-3.5 text-destructive font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              <LogOut className="h-5 w-5" /> Logout
            </button>
          </div>
        )}
      </div>

      {showFeedback && (
        <FeedbackForm
          userName={customerName}
          userType="customer"
          onClose={() => setShowFeedback(false)}
        />
      )}

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-card shadow-[0_-2px_10px_rgba(0,0,0,0.05)] safe-area-bottom">
        <div className="mx-auto flex max-w-lg items-center justify-around">
          <button onClick={() => navigate('/customer-home')} className="flex flex-col items-center gap-0.5 px-3 py-2.5 text-[11px] font-medium text-muted-foreground">
            <ShoppingBag className="h-5 w-5" />
            Home
          </button>
          <button onClick={() => navigate('/search-products')} className="flex flex-col items-center gap-0.5 px-3 py-2.5 text-[11px] font-medium text-muted-foreground">
            <Globe className="h-5 w-5" />
            Search
          </button>
          <button className="flex flex-col items-center gap-0.5 px-3 py-2.5 text-[11px] font-medium text-primary relative">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-primary" />
            <User className="h-5 w-5 stroke-[2.5]" />
            Profile
          </button>
        </div>
      </nav>
    </div>
  );
};

export default CustomerProfilePage;
