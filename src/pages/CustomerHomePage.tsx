import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Store, MapPin, Truck, ArrowRight, ShoppingBag, ScanLine, Star, Clock, Settings } from 'lucide-react';
import NotificationBell from '@/components/NotificationBell';
import { getActiveStores } from '@/lib/storeSync';

const CustomerHomePage = () => {
  const navigate = useNavigate();
  const [stores, setStores] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [customerCoords, setCustomerCoords] = useState<{ lat: number; lng: number } | null>(null);
  const customerName = localStorage.getItem('ds_customer_name') || '';

  useEffect(() => {
    const info = sessionStorage.getItem('customer_info');
    if (info) {
      const parsed = JSON.parse(info);
      if (parsed.coords) setCustomerCoords(parsed.coords);
    }
    loadStores();
  }, []);

  const getDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const loadStores = async () => {
    setLoading(true);
    const data = await getActiveStores();
    setStores(data);
    setLoading(false);
  };

  const storesWithDistance = stores.map(s => {
    let distance: number | undefined;
    if (customerCoords && s.latitude && s.longitude && s.latitude !== 0 && s.longitude !== 0) {
      distance = getDistance(customerCoords.lat, customerCoords.lng, s.latitude, s.longitude);
    }
    return { ...s, distance };
  });

  // Show all stores if no location, otherwise sort by distance (no hard cutoff)
  const filtered = storesWithDistance
    .filter(s => {
      if (!search) return true;
      return s.shop_name.toLowerCase().includes(search.toLowerCase()) ||
        s.shop_id.toLowerCase().includes(search.toLowerCase()) ||
        (s.address && s.address.toLowerCase().includes(search.toLowerCase()));
    })
    .sort((a, b) => {
      if (a.distance !== undefined && b.distance !== undefined) return a.distance - b.distance;
      if (a.distance !== undefined) return -1;
      if (b.distance !== undefined) return 1;
      return 0;
    });

  const handleLogout = () => {
    localStorage.removeItem('ds_user_phone');
    localStorage.removeItem('ds_user_role');
    localStorage.removeItem('ds_customer_name');
    sessionStorage.removeItem('customer_info');
    navigate('/', { replace: true });
  };

  return (
    <div className="customer-theme h-[100dvh] flex flex-col bg-background">
      {/* Header */}
      <div className="shrink-0 bg-gradient-to-br from-primary to-[hsl(280,70%,40%)] text-white px-4 pt-5 pb-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-xs opacity-80">Hi, {customerName || 'Guest'}! 👋</p>
            <h1 className="text-xl font-bold">Dukkzy</h1>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell userPhone={localStorage.getItem('ds_user_phone') || ''} userType="customer" />
            <button onClick={() => navigate('/customer-profile')} className="p-2 rounded-xl bg-white/10">
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 opacity-50" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search products like Maggi, Milk, Bread..."
            className="w-full rounded-2xl bg-white pl-11 pr-4 py-3.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-white/30 shadow-lg"
            onFocus={() => navigate('/search-products')}
          />
        </div>

        {/* Quick actions */}
        <div className="flex gap-2">
          <button
            onClick={() => navigate('/search-products')}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-white/15 backdrop-blur-sm py-2.5 text-xs font-medium"
          >
            <ShoppingBag className="h-3.5 w-3.5" /> Search Products
          </button>
          <button
            onClick={() => {
              const code = prompt('Enter Store ID:');
              if (code) navigate(`/store/${code}`);
            }}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-white/15 backdrop-blur-sm py-2.5 text-xs font-medium"
          >
            <ScanLine className="h-3.5 w-3.5" /> Enter Store Code
          </button>
        </div>
      </div>

      {/* Location info */}
      {customerCoords && (
        <div className="px-4 py-2.5 bg-accent/10 border-b border-border flex items-center gap-2 text-xs text-accent shrink-0">
          <MapPin className="h-3 w-3" />
          <span>Sorted by distance • {filtered.length} store{filtered.length !== 1 ? 's' : ''} found</span>
        </div>
      )}
      {!customerCoords && stores.length > 0 && (
        <div className="px-4 py-2.5 bg-primary/5 border-b border-border flex items-center gap-2 text-xs text-muted-foreground shrink-0">
          <MapPin className="h-3 w-3" />
          <span>Enable location for distance sorting • {filtered.length} store{filtered.length !== 1 ? 's' : ''} found</span>
        </div>
      )}

      {/* Section title */}
      <div className="px-4 pt-4 pb-2 shrink-0">
        <h2 className="text-base font-bold text-foreground">
          {customerCoords ? 'Nearby Stores' : 'All Stores'}
        </h2>
      </div>

      {/* Store List */}
      <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-3">
        {loading ? (
          <div className="text-center py-10">
            <div className="animate-spin h-8 w-8 border-3 border-primary border-t-transparent rounded-full mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">Finding nearby stores...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-10">
            <Store className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-foreground font-medium">No stores found nearby</p>
            <p className="text-sm text-muted-foreground mt-1">Try searching by store name or ID</p>
          </div>
        ) : (
          filtered.map(store => (
            <button
              key={store.id}
              onClick={() => navigate(`/store/${store.shop_id}`)}
              className="w-full rounded-2xl bg-card border border-border p-4 flex items-center gap-3 text-left shadow-sm hover:shadow-md active:scale-[0.99] transition-all"
            >
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center shrink-0">
                <Store className="h-7 w-7 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-foreground truncate text-base">{store.shop_name}</p>
                <div className="flex items-center gap-3 mt-1">
                  {store.distance !== undefined && (
                    <span className="text-xs text-accent flex items-center gap-0.5 font-semibold">
                      <MapPin className="h-3 w-3" />
                      {store.distance < 1 ? `${Math.round(store.distance * 1000)}m` : `${store.distance.toFixed(1)}km`}
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                    <Star className="h-3 w-3 fill-warning text-warning" /> 4.2
                  </span>
                  <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                    <Clock className="h-3 w-3" /> 15 min
                  </span>
                </div>
                {store.is_delivery_available && (
                  <span className="text-[11px] text-accent flex items-center gap-0.5 mt-1">
                    <Truck className="h-3 w-3" /> Free delivery
                  </span>
                )}
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground shrink-0" />
            </button>
          ))
        )}
      </div>
    </div>
  );
};

export default CustomerHomePage;
