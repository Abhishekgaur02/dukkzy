import { useState, useEffect } from 'react';
import { Bell, X, AlertTriangle, Info, CheckCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface Props {
  userPhone: string;
  userType: 'customer' | 'shopkeeper';
}

const NotificationBell = ({ userPhone, userType }: Props) => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000); // poll every 30s
    return () => clearInterval(interval);
  }, [userPhone, userType]);

  const loadNotifications = async () => {
    // Get notifications targeted at this user
    const recipientTypes = ['all'];
    if (userType === 'customer') recipientTypes.push('all_customers');
    if (userType === 'shopkeeper') recipientTypes.push('all_retailers');

    const { data } = await supabase
      .from('admin_notifications')
      .select('*')
      .or(`recipient_type.in.(${recipientTypes.join(',')}),and(recipient_type.eq.specific,recipient_phone.eq.${userPhone})`)
      .order('created_at', { ascending: false })
      .limit(20);

    const notifs = data || [];
    setNotifications(notifs);

    // Check unread from localStorage
    const readIds: string[] = JSON.parse(localStorage.getItem('ds_read_notifications') || '[]');
    setUnread(notifs.filter(n => !readIds.includes(n.id)).length);
  };

  const markAllRead = () => {
    const readIds = notifications.map(n => n.id);
    localStorage.setItem('ds_read_notifications', JSON.stringify(readIds));
    setUnread(0);
  };

  const handleOpen = () => {
    setOpen(!open);
    if (!open) markAllRead();
  };

  const typeIcon = (t: string) => {
    if (t === 'warning') return <AlertTriangle className="h-4 w-4 text-warning shrink-0" />;
    if (t === 'success') return <CheckCircle className="h-4 w-4 text-accent shrink-0" />;
    return <Info className="h-4 w-4 text-primary shrink-0" />;
  };

  const typeBorder = (t: string) => {
    if (t === 'warning') return 'border-l-warning';
    if (t === 'success') return 'border-l-accent';
    return 'border-l-primary';
  };

  return (
    <div className="relative">
      <button onClick={handleOpen} className="relative p-2 rounded-xl hover:bg-muted transition-colors">
        <Bell className="h-5 w-5 text-foreground" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 h-5 w-5 rounded-full bg-destructive text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-12 z-50 w-80 max-h-96 overflow-y-auto rounded-xl bg-card border border-border shadow-xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border sticky top-0 bg-card z-10">
              <h3 className="font-semibold text-sm text-foreground">Notifications</h3>
              <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>

            {notifications.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Bell className="h-8 w-8 mx-auto mb-2 opacity-30" />
                <p className="text-xs">No notifications yet</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {notifications.map(n => (
                  <div key={n.id} className={`px-4 py-3 border-l-4 ${typeBorder(n.notification_type)}`}>
                    <div className="flex items-start gap-2">
                      {typeIcon(n.notification_type)}
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground text-sm">{n.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
                        <p className="text-[10px] text-muted-foreground mt-1">
                          {new Date(n.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default NotificationBell;
