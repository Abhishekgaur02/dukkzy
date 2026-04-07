import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Phone, MapPin, ArrowLeft, ArrowRight, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';

const CustomerLoginPage = () => {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [locationStatus, setLocationStatus] = useState<'idle' | 'loading' | 'granted' | 'denied'>('idle');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation not supported');
      setLocationStatus('denied');
      return;
    }
    setLocationStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocationStatus('granted');
        toast.success('Location detected! 📍');
      },
      () => {
        setLocationStatus('denied');
        toast.error('Location denied. You can still browse stores manually.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleContinue = () => {
    if (!name.trim()) { toast.error('Please enter your name'); return; }
    if (phone.length < 10) { toast.error('Enter valid 10-digit phone number'); return; }

    // Save customer info to sessionStorage
    const customer = { name: name.trim(), phone, coords };
    sessionStorage.setItem('customer_info', JSON.stringify(customer));
    toast.success(`Welcome, ${name}! 🎉`);
    navigate('/discover');
  };

  const formatPhone = (v: string) => v.replace(/[^0-9]/g, '').slice(0, 10);

  const inputClass = "w-full rounded-xl border border-input bg-card px-4 py-3.5 text-base focus:outline-none focus:ring-2 focus:ring-ring transition-all";

  return (
    <div className="customer-theme min-h-[100dvh] flex flex-col items-center justify-center bg-background p-6">
      <div className="w-full max-w-sm space-y-6">
        {/* Back */}
        <button onClick={() => navigate('/')} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        {/* Header */}
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary shadow-lg">
            <ShoppingBag className="h-8 w-8 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Welcome, Customer!</h1>
          <p className="text-sm text-muted-foreground mt-1">Find nearby stores & order instantly</p>
        </div>

        {/* Form */}
        <div className="space-y-4">
          <div className="relative">
            <User className="absolute left-3 top-3.5 h-5 w-5 text-muted-foreground" />
            <input
              className={inputClass + " pl-11"}
              placeholder="Your Name"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>

          <div className="relative">
            <Phone className="absolute left-3 top-3.5 h-5 w-5 text-muted-foreground" />
            <input
              className={inputClass + " pl-11"}
              placeholder="Phone Number (10 digits)"
              value={phone}
              onChange={e => setPhone(formatPhone(e.target.value))}
              type="tel"
              maxLength={10}
            />
            {phone.length === 10 && (
              <span className="absolute right-3 top-3.5 text-accent text-sm">✓</span>
            )}
          </div>

          {/* Location */}
          <button
            onClick={requestLocation}
            disabled={locationStatus === 'loading' || locationStatus === 'granted'}
            className={`w-full rounded-xl border-2 border-dashed p-4 flex items-center gap-3 transition-all ${
              locationStatus === 'granted'
                ? 'border-accent bg-accent/5 text-accent'
                : locationStatus === 'denied'
                ? 'border-destructive/30 bg-destructive/5 text-destructive'
                : 'border-border bg-card text-muted-foreground hover:border-primary/50'
            }`}
          >
            <MapPin className="h-5 w-5 shrink-0" />
            <div className="text-left text-sm">
              {locationStatus === 'idle' && <span>Tap to share location for nearby stores</span>}
              {locationStatus === 'loading' && (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  Detecting location...
                </span>
              )}
              {locationStatus === 'granted' && <span className="font-medium">📍 Location detected!</span>}
              {locationStatus === 'denied' && <span>Location denied — you can browse manually</span>}
            </div>
          </button>

          <button
            onClick={handleContinue}
            className="w-full rounded-xl bg-primary py-3.5 text-lg font-semibold text-primary-foreground active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            Find Nearby Stores <ArrowRight className="h-5 w-5" />
          </button>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          No account needed — just enter your details to start ordering
        </p>
      </div>
    </div>
  );
};

export default CustomerLoginPage;
