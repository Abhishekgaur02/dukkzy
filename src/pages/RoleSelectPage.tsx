import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Store, ShoppingBag, Sparkles, ArrowRight, BarChart3, Package, MapPin, Truck, Bot, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const RoleSelectPage = () => {
  const navigate = useNavigate();
  const [customerEnabled, setCustomerEnabled] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkCustomerSection = async () => {
      const { data } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'customer_section_enabled')
        .maybeSingle();
      setCustomerEnabled(data?.value === 'true');
      setLoading(false);
    };
    checkCustomerSection();
  }, []);

  const selectRole = (role: 'customer' | 'shopkeeper') => {
    localStorage.setItem('ds_user_role', role);
    if (role === 'customer') {
      navigate('/customer-setup', { replace: true });
    } else {
      navigate('/shop-setup', { replace: true });
    }
  };

  // If customer section is disabled, auto-select shopkeeper
  useEffect(() => {
    if (!loading && !customerEnabled) {
      selectRole('shopkeeper');
    }
  }, [loading, customerEnabled]);

  if (loading || !customerEnabled) {
    return (
      <div className="h-[100dvh] flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-[100dvh] flex flex-col items-center justify-center bg-background p-6">
      {/* Header */}
      <div className="text-center mb-10">
        <div className="mx-auto mb-4 h-16 w-16 rounded-2xl bg-gradient-to-br from-primary to-[hsl(280,70%,45%)] flex items-center justify-center shadow-lg shadow-primary/20">
          <ShoppingBag className="h-8 w-8 text-white" />
        </div>
        <h1 className="text-2xl font-extrabold text-foreground tracking-tight">How will you use Dukkzy?</h1>
        <p className="text-muted-foreground text-sm mt-1">Choose your experience</p>
      </div>

      {/* Role Cards */}
      <div className="w-full max-w-sm space-y-4">
        {/* Customer Card */}
        <button
          onClick={() => selectRole('customer')}
          className="w-full rounded-2xl border-2 border-[hsl(263,70%,50%)]/15 bg-card p-5 text-left shadow-md hover:shadow-xl hover:border-[hsl(263,70%,50%)]/30 active:scale-[0.98] transition-all group"
        >
          <div className="flex items-start gap-4">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-[hsl(263,70%,50%)] to-[hsl(263,70%,40%)] flex items-center justify-center shrink-0 shadow-md shadow-[hsl(263,70%,50%)]/20">
              <ShoppingBag className="h-7 w-7 text-white" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                Customer
                <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-[hsl(263,70%,50%)]" />
              </h2>
              <p className="text-sm text-muted-foreground mt-1">Browse nearby stores and order products</p>
              <div className="flex gap-2 mt-3">
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-[hsl(263,70%,50%)]/10 text-[hsl(263,70%,50%)] font-medium flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> Nearby
                </span>
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-[hsl(142,71%,45%)]/10 text-[hsl(142,71%,45%)] font-medium flex items-center gap-1">
                  <Truck className="h-3 w-3" /> Delivery
                </span>
              </div>
            </div>
          </div>
        </button>

        {/* Shopkeeper Card */}
        <button
          onClick={() => selectRole('shopkeeper')}
          className="w-full rounded-2xl border-2 border-[hsl(221,83%,53%)]/15 bg-card p-5 text-left shadow-md hover:shadow-xl hover:border-[hsl(221,83%,53%)]/30 active:scale-[0.98] transition-all group"
        >
          <div className="flex items-start gap-4">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-[hsl(221,83%,53%)] to-[hsl(221,83%,43%)] flex items-center justify-center shrink-0 shadow-md shadow-[hsl(221,83%,53%)]/20">
              <Store className="h-7 w-7 text-white" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                Shopkeeper / Retailer
                <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-[hsl(221,83%,53%)]" />
              </h2>
              <p className="text-sm text-muted-foreground mt-1">Manage inventory and receive orders</p>
              <div className="flex gap-2 mt-3">
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-[hsl(221,83%,53%)]/10 text-[hsl(221,83%,53%)] font-medium flex items-center gap-1">
                  <Package className="h-3 w-3" /> Inventory
                </span>
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-[hsl(25,95%,53%)]/10 text-[hsl(25,95%,53%)] font-medium flex items-center gap-1">
                  <Bot className="h-3 w-3" /> AI Assistant
                </span>
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-[hsl(38,92%,50%)]/10 text-[hsl(38,92%,50%)] font-medium flex items-center gap-1">
                  <BarChart3 className="h-3 w-3" /> Analytics
                </span>
              </div>
            </div>
          </div>
        </button>
      </div>

      {/* Footer */}
      <div className="mt-10 text-center">
        <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <Sparkles className="h-3 w-3" />
          <span>Powered by AI • Supporting local kirana stores</span>
        </div>
      </div>
    </div>
  );
};

export default RoleSelectPage;
