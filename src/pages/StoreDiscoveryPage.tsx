import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Store, MapPin, Truck, ArrowRight, ShoppingBag, ScanLine } from 'lucide-react';
import { getActiveStores } from '@/lib/storeSync';

const StoreDiscoveryPage = () => {
  const navigate = useNavigate();
  const [stores, setStores] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [customerCoords, setCustomerCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [customerName, setCustomerName] = useState('');

  useEffect(() => {
    const info = sessionStorage.getItem('customer_info');
    if (info) {
      const parsed = JSON.parse(info);
      if (parsed.coords) setCustomerCoords(parsed.coords);
      if (parsed.name) setCustomerName(parsed.name);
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

  // Show all stores, sorted by distance when available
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

  return (
    <div className="customer-theme h-[100dvh] flex flex-col bg-background">
      {/* Header */}
      <div className="bg-primary text-primary-foreground px-4 py-4 shrink-0">
        {customerName && (
          <p className="text-xs opacity-80 mb-1">Hi, {customerName}! 👋</p>
        )}
        <h1 className="text-xl font-bold mb-3">🏪 Nearby Stores</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 opacity-60" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search store name or ID..."
            className="w-full rounded-xl bg-primary-foreground/20 pl-10 pr-4 py-2.5 text-sm placeholder:opacity-60 focus:outline-none focus:ring-2 focus:ring-primary-foreground/30"
          />
        </div>
        {/* Quick actions */}
        <div className="flex gap-2 mt-3">
          <button
            onClick={() => navigate('/search-products')}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-primary-foreground/15 py-2 text-xs font-medium"
          >
            <ShoppingBag className="h-3.5 w-3.5" /> Search Products
          </button>
          <button
            onClick={() => {
              const code = prompt('Enter Store ID (e.g. SK10452):');
              if (code) navigate(`/store/${code}`);
            }}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-primary-foreground/15 py-2 text-xs font-medium"
          >
            <ScanLine className="h-3.5 w-3.5" /> Enter Store Code
          </button>
        </div>
      </div>

      {/* Info bar */}
      {customerCoords && (
        <div className="px-4 py-2 bg-accent/10 border-b border-border flex items-center gap-2 text-xs text-accent shrink-0">
          <MapPin className="h-3 w-3" />
          <span>Sorted by distance • {filtered.length} store{filtered.length !== 1 ? 's' : ''} found</span>
        </div>
      )}
      {!customerCoords && stores.length > 0 && (
        <div className="px-4 py-2 bg-primary/5 border-b border-border flex items-center gap-2 text-xs text-muted-foreground shrink-0">
          <MapPin className="h-3 w-3" />
          <span>All stores • {filtered.length} found</span>
        </div>
      )}

      {/* Store List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading ? (
          <div className="text-center py-10 text-muted-foreground">Loading stores...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-10">
            <Store className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No stores found nearby</p>
            <p className="text-sm text-muted-foreground mt-1">Try searching by store name or ID</p>
            {customerCoords && (
              <button
                onClick={() => setSearch('')}
                className="mt-3 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium"
              >
                Show all stores
              </button>
            )}
          </div>
        ) : (
          filtered.map(store => (
            <button
              key={store.id}
              onClick={() => navigate(`/shop/${store.shop_id}`)}
              className="w-full stat-card flex items-center gap-3 text-left"
            >
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Store className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-foreground truncate">{store.shop_name}</p>
                <p className="text-xs text-muted-foreground">ID: {store.shop_id}</p>
                <div className="flex items-center gap-3 mt-1">
                  {store.distance !== undefined && (
                    <span className="text-xs text-accent flex items-center gap-0.5 font-medium">
                      <MapPin className="h-3 w-3" />
                      {store.distance < 1 ? `${Math.round(store.distance * 1000)}m` : `${store.distance.toFixed(1)}km`}
                    </span>
                  )}
                  {store.address && (
                    <span className="text-xs text-muted-foreground truncate">{store.address}</span>
                  )}
                  {store.is_delivery_available && (
                    <span className="text-xs text-accent flex items-center gap-0.5">
                      <Truck className="h-3 w-3" /> Delivery
                    </span>
                  )}
                </div>
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground shrink-0" />
            </button>
          ))
        )}
      </div>

      {/* Bottom nav */}
      <div className="px-4 py-3 border-t border-border bg-card safe-area-bottom shrink-0 text-center">
        <p className="text-sm text-muted-foreground">
          Are you a shop owner?{' '}
          <button onClick={() => navigate('/')} className="text-primary font-medium">
            Login here
          </button>
        </p>
      </div>
    </div>
  );
};

export default StoreDiscoveryPage;
