import { useState, useEffect } from 'react';
import { Moon, Sun, Shield, Info, Users, Loader2 } from 'lucide-react';
import { APP_CONFIG } from '@/lib/config';
import { useThemeMode } from '@/contexts/ThemeContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import AdminLayout from './AdminLayout';

const AdminSettings = () => {
  const { mode, toggleMode } = useThemeMode();
  const [customerEnabled, setCustomerEnabled] = useState(false);
  const [loadingSetting, setLoadingSetting] = useState(true);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    const fetchSetting = async () => {
      const { data } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'customer_section_enabled')
        .maybeSingle();
      setCustomerEnabled(data?.value === 'true');
      setLoadingSetting(false);
    };
    fetchSetting();
  }, []);

  const toggleCustomerSection = async () => {
    setToggling(true);
    const newValue = !customerEnabled;
    const { error } = await supabase
      .from('platform_settings')
      .update({ value: String(newValue), updated_at: new Date().toISOString() })
      .eq('key', 'customer_section_enabled');

    if (error) {
      toast.error('Failed to update setting');
    } else {
      setCustomerEnabled(newValue);
      toast.success(newValue ? 'Customer section enabled! 🎉' : 'Customer section disabled');
    }
    setToggling(false);
  };

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-2xl">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Settings</h1>
          <p className="text-sm text-muted-foreground">Admin panel configuration</p>
        </div>

        {/* Customer Section Toggle */}
        <button
          onClick={toggleCustomerSection}
          disabled={loadingSetting || toggling}
          className="w-full rounded-xl bg-card border border-border p-4 flex items-center justify-between shadow-sm disabled:opacity-60"
        >
          <div className="flex items-center gap-3">
            <Users className={`h-5 w-5 ${customerEnabled ? 'text-accent' : 'text-muted-foreground'}`} />
            <div className="text-left">
              <p className="font-semibold text-foreground">Customer Section</p>
              <p className="text-xs text-muted-foreground">
                {customerEnabled ? 'Customers can register & browse stores' : 'Only shopkeeper registration is active'}
              </p>
            </div>
          </div>
          {toggling ? (
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          ) : (
            <div className={`w-12 h-7 rounded-full relative transition-colors ${customerEnabled ? 'bg-accent' : 'bg-muted'}`}>
              <div className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${customerEnabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </div>
          )}
        </button>

        {/* Dark Mode */}
        <button
          onClick={toggleMode}
          className="w-full rounded-xl bg-card border border-border p-4 flex items-center justify-between shadow-sm"
        >
          <div className="flex items-center gap-3">
            {mode === 'dark' ? <Moon className="h-5 w-5 text-primary" /> : <Sun className="h-5 w-5 text-amber-500" />}
            <div className="text-left">
              <p className="font-semibold text-foreground">Dark Mode</p>
              <p className="text-xs text-muted-foreground">{mode === 'dark' ? 'Dark theme active' : 'Light theme active'}</p>
            </div>
          </div>
          <div className={`w-12 h-7 rounded-full relative transition-colors ${mode === 'dark' ? 'bg-primary' : 'bg-muted'}`}>
            <div className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${mode === 'dark' ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </div>
        </button>

        {/* Admin Info */}
        <div className="rounded-xl bg-card border border-border p-5 shadow-sm space-y-3">
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" /> Admin Access
          </h3>
          <div className="space-y-2 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Authorized Phone</p>
              <p className="font-medium text-foreground">{APP_CONFIG.ADMIN_PHONE}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Authorized Email</p>
              <p className="font-medium text-foreground">{APP_CONFIG.ADMIN_EMAIL}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-primary/5 border border-primary/20 p-4 flex gap-3">
          <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          <div className="text-sm text-foreground">
            <p className="font-medium mb-1">Security Notice</p>
            <p className="text-muted-foreground">Admin access is restricted to the authorized phone number and email above. Session is persisted locally until manual logout.</p>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminSettings;
