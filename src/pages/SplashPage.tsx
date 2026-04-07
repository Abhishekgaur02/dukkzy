import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { APP_CONFIG } from '@/lib/config';

const SplashPage = () => {
  const navigate = useNavigate();
  const [fadeIn, setFadeIn] = useState(false);
  const [slideUp, setSlideUp] = useState(false);

  useEffect(() => {
    setTimeout(() => setFadeIn(true), 100);
    setTimeout(() => setSlideUp(true), 600);

    const resolveSession = async () => {
      // 1. Admin session
      if (localStorage.getItem('ds_admin_session')) {
        setTimeout(() => navigate('/admin', { replace: true }), 1800);
        return;
      }

      // 2. Check local phone
      const phone = localStorage.getItem('ds_user_phone');
      if (!phone) {
        setTimeout(() => navigate('/login', { replace: true }), 2200);
        return;
      }

      // 3. Check local role first — this is the primary session indicator
      const localRole = localStorage.getItem('ds_user_role');

      // Helper: navigate based on local session data (used as fallback when DB fails)
      const navigateFromLocal = () => {
        if (localRole === 'shopkeeper' && localStorage.getItem('ds_store_id')) {
          setTimeout(() => navigate('/dashboard', { replace: true }), 1800);
          return true;
        }
        if (localRole === 'customer') {
          setTimeout(() => navigate('/customer-home', { replace: true }), 1800);
          return true;
        }
        return false;
      };

      // 4. Try to refresh session from DB (non-blocking — local data wins if DB fails)
      try {
        const { data: profile, error: profileError } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('phone', phone)
          .maybeSingle();

        if (profileError) throw profileError;

        if (profile) {
          // Restore local session from DB profile
          localStorage.setItem('ds_user_role', profile.role);
          if (profile.name) localStorage.setItem('ds_customer_name', profile.name);

          if (profile.role === 'shopkeeper' && profile.store_id) {
            try {
              const { data: store } = await supabase
                .from('stores')
                .select('id, shop_name, shop_id')
                .eq('id', profile.store_id)
                .maybeSingle();

              if (store) {
                localStorage.setItem('ds_store_id', store.id);
                localStorage.setItem('ds_shop_id', store.shop_id);
                localStorage.setItem('ds_shop_name', store.shop_name);
                localStorage.setItem('ds_owner_name', profile.name || '');

                const shopUser = {
                  id: store.id,
                  phone,
                  password: 'otp-login',
                  shopName: store.shop_name,
                  shopId: store.shop_id,
                  storeCapacity: 2000,
                  createdAt: profile.created_at,
                };
                localStorage.setItem('aishop_currentUser', JSON.stringify(shopUser));
                localStorage.setItem('aishop_rememberLogin', 'true');
              }
            } catch {
              // Store fetch failed — continue with local data
            }

            setTimeout(() => navigate('/dashboard', { replace: true }), 1800);
          } else if (profile.role === 'customer') {
            if (profile.latitude && profile.longitude) {
              sessionStorage.setItem('customer_info', JSON.stringify({
                name: profile.name,
                phone,
                coords: { lat: profile.latitude, lng: profile.longitude },
              }));
            }
            setTimeout(() => navigate('/customer-home', { replace: true }), 1800);
          } else {
            setTimeout(() => navigate('/select-role', { replace: true }), 1800);
          }
          return;
        }

        // No profile in DB — check stores table for legacy users
        const { data: existingStore } = await supabase
          .from('stores')
          .select('id, shop_name, shop_id')
          .eq('owner_phone', phone)
          .maybeSingle();

        if (existingStore) {
          localStorage.setItem('ds_user_role', 'shopkeeper');
          localStorage.setItem('ds_store_id', existingStore.id);
          localStorage.setItem('ds_shop_id', existingStore.shop_id);
          localStorage.setItem('ds_shop_name', existingStore.shop_name);
          setTimeout(() => navigate('/dashboard', { replace: true }), 1800);
          return;
        }
      } catch (err) {
        // DB calls failed — fall back to local session data
        console.warn('DB session check failed, using local data:', err);
        if (navigateFromLocal()) return;
      }

      // 5. Use local session data if available
      if (navigateFromLocal()) return;

      // 6. Phone exists but no role — send to login
      setTimeout(() => navigate('/login', { replace: true }), 2200);
    };

    resolveSession();
  }, [navigate]);

  return (
    <div className="h-[100dvh] flex flex-col items-center justify-center bg-gradient-to-br from-[hsl(263,70%,50%)] via-[hsl(263,70%,45%)] to-[hsl(280,70%,35%)] relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-[hsl(142,71%,45%)]/10 blur-3xl" />
        <div className="absolute top-1/3 right-10 w-32 h-32 rounded-full bg-white/5 blur-2xl" />
      </div>

      <div className={`relative z-10 flex flex-col items-center transition-all duration-700 ${fadeIn ? 'opacity-100 scale-100' : 'opacity-0 scale-90'}`}>
        <div className="mb-6 h-24 w-24 rounded-3xl bg-white/15 backdrop-blur-sm flex items-center justify-center shadow-2xl border border-white/20">
          <ShoppingBag className="h-12 w-12 text-white" />
        </div>
        <h1 className="text-4xl font-extrabold text-white tracking-tight mb-2">{APP_CONFIG.APP_NAME}</h1>
        <p className={`text-white/70 text-sm font-medium transition-all duration-500 delay-300 ${slideUp ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          AI-powered local shopping platform
        </p>
      </div>

      <div className={`absolute bottom-16 transition-all duration-500 delay-700 ${slideUp ? 'opacity-100' : 'opacity-0'}`}>
        <div className="flex gap-1.5">
          <div className="w-2 h-2 rounded-full bg-white/50 animate-bounce" />
          <div className="w-2 h-2 rounded-full bg-white/50 animate-bounce" style={{ animationDelay: '0.15s' }} />
          <div className="w-2 h-2 rounded-full bg-white/50 animate-bounce" style={{ animationDelay: '0.3s' }} />
        </div>
      </div>

      <p className={`absolute bottom-6 text-white/30 text-xs transition-all duration-500 delay-500 ${slideUp ? 'opacity-100' : 'opacity-0'}`}>
        Empowering local kirana stores
      </p>
    </div>
  );
};

export default SplashPage;
