import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, ShoppingBag, ArrowRight, Lock, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

import { APP_CONFIG } from '@/lib/config';

const LoginPage = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<'input' | 'otp' | 'admin-setup' | 'admin-login'>('input');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (localStorage.getItem('ds_admin_session')) {
      navigate('/admin', { replace: true });
      return;
    }
    const userPhone = localStorage.getItem('ds_user_phone');
    const userRole = localStorage.getItem('ds_user_role');
    if (userPhone && userRole) {
      navigate(userRole === 'shopkeeper' ? '/dashboard' : '/customer-home', { replace: true });
    }
  }, [navigate]);

  const formatPhone = (value: string) => value.replace(/[^0-9]/g, '').slice(0, 10);
  const isAdminPhone = (p: string) => p === APP_CONFIG.ADMIN_PHONE;
  const getAdminPassword = () => localStorage.getItem('ds_admin_password');
  const hasAdminPassword = () => !!getAdminPassword();

  const handleSendOtp = () => {
    if (phone.length < 10) { toast.error('Enter valid 10-digit phone number'); return; }
    const code = String(Math.floor(1000 + Math.random() * 9000));
    setGeneratedOtp(code);
    toast.success(`OTP sent: ${code}`, { description: 'In production, this would be sent via SMS' });
    setStep('otp');
  };

  const handleVerifyOtp = async () => {
    if (otp !== generatedOtp) { toast.error('Wrong OTP. Please try again.'); return; }
    setLoading(true);

    // Admin phone
    if (isAdminPhone(phone)) {
      if (!hasAdminPassword()) { setStep('admin-setup'); setLoading(false); return; }
      setStep('admin-login'); setLoading(false); return;
    }

    // Check user_profiles in DB
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('phone', phone)
      .maybeSingle();

    localStorage.setItem('ds_user_phone', phone);

    if (profile) {
      // Returning user — restore full session
      localStorage.setItem('ds_user_role', profile.role);
      if (profile.name) localStorage.setItem('ds_customer_name', profile.name);

      if (profile.role === 'shopkeeper' && profile.store_id) {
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
        toast.success(`Welcome back! 🎉`);
        navigate('/dashboard', { replace: true });
      } else if (profile.role === 'customer') {
        if (profile.latitude && profile.longitude) {
          sessionStorage.setItem('customer_info', JSON.stringify({
            name: profile.name, phone,
            coords: { lat: profile.latitude, lng: profile.longitude },
          }));
        }
        toast.success(`Welcome back, ${profile.name || 'there'}! 🎉`);
        navigate('/customer-home', { replace: true });
      }
      setLoading(false);
      return;
    }

    // Legacy: check stores table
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

      const shopUser = {
        id: existingStore.id, phone, password: 'otp-login',
        shopName: existingStore.shop_name, shopId: existingStore.shop_id,
        storeCapacity: 2000, createdAt: new Date().toISOString(),
      };
      localStorage.setItem('aishop_currentUser', JSON.stringify(shopUser));
      localStorage.setItem('aishop_rememberLogin', 'true');

      // Create profile for legacy user
      await supabase.from('user_profiles').insert({
        phone, role: 'shopkeeper',
        name: existingStore.shop_name,
        store_id: existingStore.id,
      });

      toast.success(`Welcome back, ${existingStore.shop_name}! 🎉`);
      navigate('/dashboard', { replace: true });
      setLoading(false);
      return;
    }

    // New user — default to customer flow
    localStorage.setItem('ds_user_role', 'customer');
    toast.success('Login successful! 🎉');
    navigate('/customer-setup', { replace: true });
    setLoading(false);
  };

  const handleAdminSetup = () => {
    if (password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    if (password !== confirmPassword) { toast.error('Passwords do not match'); return; }
    setLoading(true);
    setTimeout(() => {
      localStorage.setItem('ds_admin_password', password);
      localStorage.setItem('ds_admin_phone', phone || '');
      localStorage.setItem('ds_admin_session', 'true');
      toast.success('Admin account created! Welcome 🛡️');
      navigate('/admin', { replace: true });
      setLoading(false);
    }, 500);
  };

  const handleAdminLogin = () => {
    if (!password) { toast.error('Enter your password'); return; }
    if (password !== getAdminPassword()) { toast.error('Incorrect password'); return; }
    setLoading(true);
    setTimeout(() => {
      localStorage.setItem('ds_admin_phone', phone || '');
      localStorage.setItem('ds_admin_session', 'true');
      toast.success('Welcome back, Admin! 🛡️');
      navigate('/admin', { replace: true });
      setLoading(false);
    }, 500);
  };

  const inputClass = "w-full rounded-2xl border-2 border-border bg-card px-4 py-4 text-base font-medium focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all";

  return (
    <div className="h-[100dvh] flex flex-col bg-gradient-to-b from-[hsl(250,20%,98%)] to-white">
      {/* Header */}
      <div className="flex-shrink-0 pt-16 pb-8 px-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-primary/5 blur-3xl" />
        </div>
        <div className="relative z-10">
          <div className="mx-auto mb-4 h-20 w-20 rounded-3xl bg-gradient-to-br from-primary to-[hsl(280,70%,45%)] flex items-center justify-center shadow-xl shadow-primary/25">
            <ShoppingBag className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold text-foreground tracking-tight">{APP_CONFIG.APP_NAME}</h1>
          <p className="text-muted-foreground text-sm mt-1">AI-powered local shopping platform</p>
        </div>
      </div>

      {/* Form */}
      <div className="flex-1 px-6 pb-8 flex flex-col">
        <div className="max-w-sm w-full mx-auto flex-1 flex flex-col justify-center space-y-6">

          {/* Phone Input */}
          {step === 'input' && (
            <>
              <div>
                <h2 className="text-xl font-bold text-foreground mb-1">Welcome!</h2>
                <p className="text-sm text-muted-foreground">Enter your mobile number to continue</p>
              </div>
              <div className="space-y-4">
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-muted-foreground">
                    <span className="text-sm font-medium">+91</span>
                    <div className="w-px h-5 bg-border" />
                  </div>
                  <input
                    className={`${inputClass} pl-16 tracking-wider text-lg`}
                    placeholder="Enter mobile number"
                    value={phone}
                    onChange={e => setPhone(formatPhone(e.target.value))}
                    type="tel"
                    maxLength={10}
                    autoFocus
                  />
                  {phone.length === 10 && (
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-accent text-lg">✓</span>
                  )}
                </div>
                <button
                  className="w-full rounded-2xl bg-primary py-4 text-lg font-bold text-primary-foreground active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-40 shadow-lg shadow-primary/25"
                  onClick={handleSendOtp}
                  disabled={phone.length < 10}
                >
                  Continue <ArrowRight className="h-5 w-5" />
                </button>
              </div>
              <p className="text-center text-xs text-muted-foreground">
                By continuing, you agree to our Terms & Privacy Policy
              </p>
            </>
          )}

          {/* OTP Verification */}
          {step === 'otp' && (
            <>
              <div>
                <button onClick={() => { setStep('input'); setOtp(''); }} className="text-sm text-primary font-medium mb-3 flex items-center gap-1">
                  ← Change number
                </button>
                <h2 className="text-xl font-bold text-foreground mb-1">Verify OTP</h2>
                <p className="text-sm text-muted-foreground">Sent to +91 {phone}</p>
              </div>
              <div className="space-y-4">
                <input
                  className={`${inputClass} text-2xl font-bold text-center tracking-[0.5em]`}
                  placeholder="• • • •"
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
                  maxLength={4}
                  autoFocus
                />
                <button
                  className="w-full rounded-2xl bg-primary py-4 text-lg font-bold text-primary-foreground active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-40 shadow-lg shadow-primary/25"
                  onClick={handleVerifyOtp}
                  disabled={otp.length < 4 || loading}
                >
                  {loading ? (
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  ) : (
                    <><ShieldCheck className="h-5 w-5" /> Verify & Continue</>
                  )}
                </button>
                <button
                  className="w-full text-center text-sm text-primary font-medium"
                  onClick={() => {
                    const code = String(Math.floor(1000 + Math.random() * 9000));
                    setGeneratedOtp(code);
                    toast.info(`New OTP: ${code}`);
                  }}
                >
                  Resend OTP
                </button>
              </div>
            </>
          )}

          {/* Admin Setup */}
          {step === 'admin-setup' && (
            <>
              <div>
                <button onClick={() => { setStep('input'); setPassword(''); setConfirmPassword(''); }} className="text-sm text-primary font-medium mb-3 flex items-center gap-1">← Back</button>
                <div className="mx-auto mb-3 h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <ShieldCheck className="h-7 w-7 text-primary" />
                </div>
                <h2 className="text-xl font-bold text-foreground mb-1">Create Admin Password</h2>
                <p className="text-sm text-muted-foreground">Set a secure password for your admin account</p>
              </div>
              <div className="space-y-4">
                <div className="relative">
                  <input className={inputClass} placeholder="Create password" value={password} onChange={e => setPassword(e.target.value)} type={showPassword ? 'text' : 'password'} autoFocus />
                  <button onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                <input className={inputClass} placeholder="Confirm password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} type={showPassword ? 'text' : 'password'} />
                {password && (
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <div className={`h-1.5 flex-1 rounded-full ${password.length >= 6 ? 'bg-accent' : 'bg-muted'}`} />
                      <div className={`h-1.5 flex-1 rounded-full ${password.length >= 8 ? 'bg-accent' : 'bg-muted'}`} />
                      <div className={`h-1.5 flex-1 rounded-full ${/[A-Z]/.test(password) && /[0-9]/.test(password) ? 'bg-accent' : 'bg-muted'}`} />
                    </div>
                    <p className="text-[11px] text-muted-foreground">Min 6 characters</p>
                  </div>
                )}
                <button
                  className="w-full rounded-2xl bg-primary py-4 text-lg font-bold text-primary-foreground active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-40 shadow-lg shadow-primary/25"
                  onClick={handleAdminSetup}
                  disabled={password.length < 6 || password !== confirmPassword || loading}
                >
                  {loading ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <><Lock className="h-5 w-5" /> Create Admin Account</>}
                </button>
              </div>
            </>
          )}

          {/* Admin Login */}
          {step === 'admin-login' && (
            <>
              <div>
                <button onClick={() => { setStep('input'); setPassword(''); }} className="text-sm text-primary font-medium mb-3 flex items-center gap-1">← Back</button>
                <div className="mx-auto mb-3 h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <ShieldCheck className="h-7 w-7 text-primary" />
                </div>
                <h2 className="text-xl font-bold text-foreground mb-1">Admin Login</h2>
                <p className="text-sm text-muted-foreground">Enter your admin password to continue</p>
              </div>
              <div className="space-y-4">
                <div className="relative">
                  <input className={inputClass} placeholder="Enter password" value={password} onChange={e => setPassword(e.target.value)} type={showPassword ? 'text' : 'password'} autoFocus onKeyDown={e => e.key === 'Enter' && handleAdminLogin()} />
                  <button onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                <button
                  className="w-full rounded-2xl bg-primary py-4 text-lg font-bold text-primary-foreground active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-40 shadow-lg shadow-primary/25"
                  onClick={handleAdminLogin}
                  disabled={!password || loading}
                >
                  {loading ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <><Lock className="h-5 w-5" /> Login</>}
                </button>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  );
};

export default LoginPage;
