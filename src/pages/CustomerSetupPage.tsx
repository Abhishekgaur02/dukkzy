import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, MapPin, ArrowRight, Loader2, Store } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

const CustomerSetupPage = () => {
  const navigate = useNavigate();
  const phone = localStorage.getItem('ds_user_phone') || '';
  const [name, setName] = useState('');
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState<'name' | 'location'>('name');

  const handleNameSubmit = () => {
    if (!name.trim()) { toast.error('Please enter your name'); return; }
    localStorage.setItem('ds_customer_name', name.trim());
    setStep('location');
  };

  const handleLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Location not supported on this device');
      finishSetup(null);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        sessionStorage.setItem('customer_info', JSON.stringify({ name, phone, coords }));
        finishSetup(coords);
      },
      () => {
        toast.error('Location denied. You can still browse stores.');
        finishSetup(null);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const finishSetup = async (coords: { lat: number; lng: number } | null) => {
    setLocating(false);
    setSaving(true);

    if (!coords) {
      sessionStorage.setItem('customer_info', JSON.stringify({ name, phone }));
    }

    // Save customer profile to database
    await supabase.from('user_profiles').upsert({
      phone,
      role: 'customer',
      name: name.trim(),
      latitude: coords?.lat || null,
      longitude: coords?.lng || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'phone' });

    setSaving(false);
    navigate('/customer-home', { replace: true });
  };

  return (
    <div className="customer-theme h-[100dvh] flex flex-col bg-background">
      <div className="flex-1 flex flex-col items-center justify-center px-6">
        <div className="w-full max-w-sm space-y-8">
          {step === 'name' && (
            <>
              <div className="text-center">
                <div className="mx-auto mb-4 h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <User className="h-8 w-8 text-primary" />
                </div>
                <h1 className="text-2xl font-bold text-foreground">What's your name?</h1>
                <p className="text-sm text-muted-foreground mt-1">So stores know who's ordering</p>
              </div>
              <div className="space-y-4">
                <input
                  className="w-full rounded-2xl border-2 border-border bg-card px-4 py-4 text-lg font-medium text-center focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                  placeholder="Enter your name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleNameSubmit()}
                  autoFocus
                />
                <p className="text-center text-sm text-muted-foreground">Phone: +91 {phone}</p>
                <button
                  className="w-full rounded-2xl bg-primary py-4 text-lg font-bold text-primary-foreground active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-40 shadow-lg shadow-primary/25"
                  onClick={handleNameSubmit}
                  disabled={!name.trim()}
                >
                  Continue <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            </>
          )}

          {step === 'location' && (
            <>
              <div className="text-center">
                <div className="mx-auto mb-4 h-16 w-16 rounded-2xl bg-accent/10 flex items-center justify-center">
                  <MapPin className="h-8 w-8 text-accent" />
                </div>
                <h1 className="text-2xl font-bold text-foreground">Enable location</h1>
                <p className="text-sm text-muted-foreground mt-1">To find stores near you within 2 km</p>
              </div>
              <div className="space-y-3">
                <button
                  className="w-full rounded-2xl bg-primary py-4 text-lg font-bold text-primary-foreground active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-40 shadow-lg shadow-primary/25"
                  onClick={handleLocation}
                  disabled={locating || saving}
                >
                  {locating ? (
                    <><Loader2 className="h-5 w-5 animate-spin" /> Detecting location...</>
                  ) : saving ? (
                    <><Loader2 className="h-5 w-5 animate-spin" /> Saving...</>
                  ) : (
                    <><MapPin className="h-5 w-5" /> Allow Location</>
                  )}
                </button>
                <button
                  className="w-full rounded-2xl border-2 border-border py-3 text-sm font-medium text-muted-foreground"
                  onClick={() => finishSetup(null)}
                  disabled={saving}
                >
                  Skip for now
                </button>
              </div>
            </>
          )}
        </div>

        {/* Switch to retailer */}
        <button
          onClick={() => {
            localStorage.setItem('ds_user_role', 'shopkeeper');
            navigate('/shop-setup', { replace: true });
          }}
          className="mt-6 flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
        >
          <Store className="h-4 w-4" />
          I'm a shopkeeper — Register my store instead
        </button>
      </div>
    </div>
  );
};

export default CustomerSetupPage;
