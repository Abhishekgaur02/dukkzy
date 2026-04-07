import { useState, useEffect } from 'react';
import { Send, Search, Users, Store, Bell, AlertTriangle, Info, CheckCircle, Trash2, User } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from './AdminLayout';
import { toast } from 'sonner';

type RecipientType = 'all' | 'all_customers' | 'all_retailers' | 'specific';
type NotificationType = 'info' | 'warning' | 'success';

const AdminMessages = () => {
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  // Form
  const [recipientType, setRecipientType] = useState<RecipientType>('all');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [notificationType, setNotificationType] = useState<NotificationType>('info');

  // Lists for specific targeting
  const [customers, setCustomers] = useState<{ phone: string; name: string }[]>([]);
  const [retailers, setRetailers] = useState<{ phone: string; name: string }[]>([]);
  const [searchPerson, setSearchPerson] = useState('');
  const [showPicker, setShowPicker] = useState(false);

  useEffect(() => {
    loadMessages();
    loadPeople();
  }, []);

  const loadMessages = async () => {
    const { data } = await supabase
      .from('admin_notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    setMessages(data || []);
    setLoading(false);
  };

  const loadPeople = async () => {
    const [ordersRes, storesRes] = await Promise.all([
      supabase.from('customer_orders').select('customer_phone, customer_name'),
      supabase.from('stores').select('owner_phone, shop_name'),
    ]);

    const custMap = new Map<string, string>();
    (ordersRes.data || []).forEach(o => custMap.set(o.customer_phone, o.customer_name));
    setCustomers(Array.from(custMap.entries()).map(([phone, name]) => ({ phone, name })));

    setRetailers((storesRes.data || []).map(s => ({ phone: s.owner_phone, name: s.shop_name })));
  };

  const handleSend = async () => {
    if (!title.trim() || !message.trim()) {
      toast.error('Title and message are required');
      return;
    }
    if (recipientType === 'specific' && !recipientPhone) {
      toast.error('Select a recipient');
      return;
    }

    setSending(true);

    const baseNotif = {
      title: title.trim(),
      message: message.trim(),
      notification_type: notificationType,
      is_read: false,
    };

    try {
      if (recipientType === 'specific') {
        await supabase.from('admin_notifications').insert({
          ...baseNotif,
          recipient_type: 'specific',
          recipient_phone: recipientPhone,
          recipient_name: recipientName,
        });
      } else {
        await supabase.from('admin_notifications').insert({
          ...baseNotif,
          recipient_type: recipientType,
          recipient_phone: null,
          recipient_name: null,
        });
      }

      toast.success('Message sent successfully! 🔔');
      setTitle('');
      setMessage('');
      setRecipientPhone('');
      setRecipientName('');
      setRecipientType('all');
      loadMessages();
    } catch {
      toast.error('Failed to send message');
    }
    setSending(false);
  };

  const handleDelete = async (id: string) => {
    await supabase.from('admin_notifications').delete().eq('id', id);
    setMessages(prev => prev.filter(m => m.id !== id));
    toast.success('Message deleted');
  };

  const allPeople = [...customers.map(c => ({ ...c, type: 'customer' })), ...retailers.map(r => ({ ...r, type: 'retailer' }))];
  const filteredPeople = allPeople.filter(p =>
    p.name.toLowerCase().includes(searchPerson.toLowerCase()) || p.phone.includes(searchPerson)
  );

  const typeIcon = (t: string) => {
    if (t === 'warning') return <AlertTriangle className="h-4 w-4 text-warning" />;
    if (t === 'success') return <CheckCircle className="h-4 w-4 text-accent" />;
    return <Info className="h-4 w-4 text-primary" />;
  };

  const recipientLabel = (m: any) => {
    if (m.recipient_type === 'all') return '📢 Everyone';
    if (m.recipient_type === 'all_customers') return '👥 All Customers';
    if (m.recipient_type === 'all_retailers') return '🏪 All Retailers';
    return `👤 ${m.recipient_name || m.recipient_phone}`;
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Messages & Notifications</h1>
          <p className="text-sm text-muted-foreground">Send messages, warnings & alerts to users</p>
        </div>

        {/* Send Message Form */}
        <div className="rounded-xl bg-card border border-border p-5 shadow-sm space-y-4">
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            <Send className="h-4 w-4 text-primary" /> Send New Message
          </h3>

          {/* Recipient Type */}
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Send To</label>
            <div className="flex flex-wrap gap-2">
              {[
                { value: 'all', label: 'Everyone', icon: Bell },
                { value: 'all_customers', label: 'All Customers', icon: Users },
                { value: 'all_retailers', label: 'All Retailers', icon: Store },
                { value: 'specific', label: 'Specific Person', icon: User },
              ].map(opt => (
                <button
                  key={opt.value}
                  onClick={() => { setRecipientType(opt.value as RecipientType); setShowPicker(opt.value === 'specific'); }}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                    recipientType === opt.value
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border text-muted-foreground hover:bg-muted'
                  }`}
                >
                  <opt.icon className="h-3.5 w-3.5" /> {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Person Picker */}
          {recipientType === 'specific' && (
            <div className="space-y-2">
              {recipientPhone ? (
                <div className="flex items-center gap-2 bg-primary/10 text-primary rounded-lg px-3 py-2 text-sm font-medium">
                  <User className="h-4 w-4" />
                  {recipientName} ({recipientPhone})
                  <button onClick={() => { setRecipientPhone(''); setRecipientName(''); }} className="ml-auto text-primary/60 hover:text-primary">✕</button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <input
                      className="w-full rounded-lg border border-border bg-background pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      placeholder="Search by name or phone..."
                      value={searchPerson}
                      onChange={e => setSearchPerson(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <div className="max-h-40 overflow-y-auto rounded-lg border border-border divide-y divide-border">
                    {filteredPeople.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-3">No users found</p>
                    ) : (
                      filteredPeople.map(p => (
                        <button
                          key={p.phone}
                          onClick={() => { setRecipientPhone(p.phone); setRecipientName(p.name); setSearchPerson(''); }}
                          className="w-full flex items-center gap-3 px-3 py-2 text-sm hover:bg-muted transition-colors text-left"
                        >
                          <div className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold ${p.type === 'customer' ? 'bg-blue-100 text-blue-600' : 'bg-emerald-100 text-emerald-600'}`}>
                            {p.type === 'customer' ? '👤' : '🏪'}
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{p.name}</p>
                            <p className="text-xs text-muted-foreground">{p.phone} • {p.type}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Message Type */}
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Type</label>
            <div className="flex gap-2">
              {[
                { value: 'info', label: 'Info', color: 'border-primary bg-primary/10 text-primary' },
                { value: 'warning', label: 'Warning', color: 'border-warning bg-warning/10 text-warning' },
                { value: 'success', label: 'Good News', color: 'border-accent bg-accent/10 text-accent' },
              ].map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setNotificationType(opt.value as NotificationType)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    notificationType === opt.value ? opt.color : 'border-border text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Title & Message */}
          <input
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder="Message title..."
            value={title}
            onChange={e => setTitle(e.target.value)}
          />
          <textarea
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            rows={3}
            placeholder="Write your message here..."
            value={message}
            onChange={e => setMessage(e.target.value)}
          />

          <button
            onClick={handleSend}
            disabled={sending || !title.trim() || !message.trim()}
            className="w-full sm:w-auto rounded-lg bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground flex items-center justify-center gap-2 disabled:opacity-40 transition-all active:scale-[0.98]"
          >
            {sending ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <Send className="h-4 w-4" />}
            Send Message
          </button>
        </div>

        {/* Message History */}
        <div>
          <h3 className="font-semibold text-foreground mb-3">Sent Messages</h3>
          {loading ? (
            <div className="flex justify-center py-10">
              <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              <Bell className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No messages sent yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map(m => (
                <div key={m.id} className="rounded-xl bg-card border border-border p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {typeIcon(m.notification_type)}
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground text-sm">{m.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{m.message}</p>
                        <div className="flex items-center gap-3 mt-2 text-[11px] text-muted-foreground">
                          <span>{recipientLabel(m)}</span>
                          <span>•</span>
                          <span>{new Date(m.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </div>
                    </div>
                    <button onClick={() => handleDelete(m.id)} className="text-muted-foreground hover:text-destructive transition-colors shrink-0">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminMessages;
