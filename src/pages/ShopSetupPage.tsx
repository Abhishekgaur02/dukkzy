import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Store, User, MapPin, ArrowRight, Tag, Loader2, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

const categories = ['Kirana / General', 'Grocery', 'Dairy & Milk', 'Fruits & Vegetables', 'Medical / Pharmacy', 'Electronics', 'Bakery', 'Other'];

const generateShopId = (name: string): string => {
  const slug = name.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim().replace(/\s+/g, '-').slice(0, 20);
  const rand = Math.floor(100 + Math.random() * 900);
  return `${slug}-${rand}`;
};

const ShopSetupPage = () => {
  const navigate = useNavigate();
  const phone = localStorage.getItem('ds_user_phone') || '';
  const [ownerName, setOwnerName] = useState('');
  const [shopName, setShopName] = useState('');
  const [address, setAddress] = useState('');
  const [category, setCategory] = useState('');
  const [email, setEmail] = useState('');
  const [locating, setLocating] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [saving, setSaving] = useState(false);

  const detectLocation = () => {
    if (!navigator.geolocation) { toast.error('Location not supported'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        toast.success('Location detected!');
        setLocating(false);
      },
      () => { toast.error('Location denied'); setLocating(false); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async () => {
    if (!ownerName.trim() || !shopName.trim() || !address.trim()) { toast.error('Please fill all required fields including address'); return; }
    if (!coords) { toast.error('Please detect your GPS location'); return; }
    setSaving(true);

    const shopId = generateShopId(shopName);
    const storeId = crypto.randomUUID();

    // Save locally first (offline-first approach)
    localStorage.setItem('ds_shop_id', shopId);
    localStorage.setItem('ds_store_id', storeId);
    localStorage.setItem('ds_shop_name', shopName.trim());
    localStorage.setItem('ds_owner_name', ownerName.trim());
    localStorage.setItem('ds_user_role', 'shopkeeper');

    const shopUser = {
      id: storeId,
      phone,
      password: 'otp-login',
      shopName: shopName.trim(),
      shopId,
      storeCapacity: 2000,
      createdAt: new Date().toISOString(),
    };
    const users = JSON.parse(localStorage.getItem('aishop_users') || '[]');
    users.push(shopUser);
    localStorage.setItem('aishop_users', JSON.stringify(users));
    localStorage.setItem('aishop_currentUser', JSON.stringify(shopUser));
    localStorage.setItem('aishop_rememberLogin', 'true');

    // Try to save to cloud with retry (non-blocking)
    let cloudSuccess = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      const { error } = await supabase.from('stores').insert({
        id: storeId,
        shop_name: shopName.trim(),
        owner_phone: phone,
        shop_id: shopId,
        address: address.trim() || null,
        latitude: coords?.lat || null,
        longitude: coords?.lng || null,
        is_active: true,
        is_delivery_available: false,
      });
      if (!error) { cloudSuccess = true; break; }
      console.error(`Store insert attempt ${attempt + 1} failed:`, error);
      if (attempt < 2) await new Promise(r => setTimeout(r, 1500 * (attempt + 1)));
    }

    if (cloudSuccess) {
      // Also save user profile
      await supabase.from('user_profiles').upsert({
        phone,
        role: 'shopkeeper',
        name: ownerName.trim(),
        store_id: storeId,
        latitude: coords?.lat || null,
        longitude: coords?.lng || null,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'phone' });
    } else {
      // Mark for later sync
      localStorage.setItem('ds_pending_store_sync', JSON.stringify({
        id: storeId, shop_name: shopName.trim(), owner_phone: phone,
        shop_id: shopId, address: address.trim(),
        latitude: coords?.lat, longitude: coords?.lng,
      }));
      toast.info('Shop saved locally. It will sync to cloud when internet is stable.');
    }

    toast.success(`Shop registered! ID: ${shopId}`);
    navigate('/dashboard', { replace: true });
    setSaving(false);
  };

  return (
    <div className="shopkeeper-theme h-[100dvh] flex flex-col bg-background overflow-y-auto">
      <div className="flex-shrink-0 bg-primary text-primary-foreground px-6 pt-12 pb-6">
        <h1 className="text-2xl font-bold">Set up your shop</h1>
        <p className="text-sm opacity-80 mt-1">Tell us about your business</p>
      </div>

      <div className="flex-1 px-6 py-6 space-y-5">
        {/* Owner Name */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
            <User className="h-4 w-4 text-primary" /> Owner Name *
          </label>
          <input
            className="w-full rounded-xl border-2 border-border bg-card px-4 py-3 text-base focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
            placeholder="Enter owner name"
            value={ownerName}
            onChange={e => setOwnerName(e.target.value)}
          />
        </div>

        {/* Shop Name */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
            <Store className="h-4 w-4 text-primary" /> Shop Name *
          </label>
          <input
            className="w-full rounded-xl border-2 border-border bg-card px-4 py-3 text-base focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
            placeholder="e.g., Sharma Kirana Store"
            value={shopName}
            onChange={e => setShopName(e.target.value)}
          />
        </div>

        {/* Shop Address */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-primary" /> Shop Address *
          </label>
          <input
            className="w-full rounded-xl border-2 border-border bg-card px-4 py-3 text-base focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
            placeholder="Full shop address (locality, area, city)"
            value={address}
            onChange={e => setAddress(e.target.value)}
          />
        </div>

        {/* Email / Gmail */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
            <Mail className="h-4 w-4 text-primary" /> Email / Gmail
          </label>
          <input
            className="w-full rounded-xl border-2 border-border bg-card px-4 py-3 text-base focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
            placeholder="e.g., owner@gmail.com (optional)"
            value={email}
            onChange={e => setEmail(e.target.value)}
            type="email"
          />
        </div>

        {/* Category */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
            <Tag className="h-4 w-4 text-primary" /> Shop Category
          </label>
          <div className="flex flex-wrap gap-2">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${
                  category === cat
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-card text-foreground border-border hover:border-primary/50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Location */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-foreground flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-primary" /> GPS Location *
          </label>
          <button
            onClick={detectLocation}
            disabled={locating}
            className="w-full rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 py-3 text-sm font-medium text-primary flex items-center justify-center gap-2 hover:bg-primary/10 transition-colors disabled:opacity-50"
          >
            {locating ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Detecting...</>
            ) : coords ? (
              <><MapPin className="h-4 w-4" /> Location detected ✓</>
            ) : (
              <><MapPin className="h-4 w-4" /> Detect my location</>
            )}
          </button>
        </div>

        {/* Submit */}
        <button
          className="w-full rounded-2xl bg-primary py-4 text-lg font-bold text-primary-foreground active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-40 shadow-lg shadow-primary/25 mt-4"
          onClick={handleSubmit}
          disabled={!ownerName.trim() || !shopName.trim() || !address.trim() || !coords || saving}
        >
          {saving ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <>Create Shop <ArrowRight className="h-5 w-5" /></>
          )}
        </button>
      </div>
    </div>
  );
};

export default ShopSetupPage;
