import { useState, useEffect } from 'react';
import { MessageSquare, Star, Check, Trash2, Send } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import AdminLayout from './AdminLayout';

const AdminFeedback = () => {
  const [feedback, setFeedback] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyId, setReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  useEffect(() => { loadFeedback(); }, []);

  const loadFeedback = async () => {
    const { data } = await supabase.from('feedback').select('*').order('created_at', { ascending: false });
    setFeedback(data || []);
    setLoading(false);
  };

  const handleResolve = async (id: string) => {
    await supabase.from('feedback').update({ is_resolved: true }).eq('id', id);
    toast.success('Marked as resolved');
    loadFeedback();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('feedback').delete().eq('id', id);
    toast.success('Feedback deleted');
    loadFeedback();
  };

  const handleReply = async (id: string) => {
    if (!replyText.trim()) return;
    await supabase.from('feedback').update({ admin_response: replyText, is_resolved: true }).eq('id', id);
    toast.success('Response sent');
    setReplyId(null);
    setReplyText('');
    loadFeedback();
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Feedback</h1>
          <p className="text-sm text-muted-foreground">{feedback.length} total submissions</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        ) : feedback.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No feedback yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {feedback.map(f => (
              <div key={f.id} className={`rounded-xl bg-card border p-5 shadow-sm ${f.is_resolved ? 'border-accent/30' : 'border-border'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-foreground">{f.user_name}</p>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${f.user_type === 'customer' ? 'bg-primary/15 text-primary' : 'bg-accent/15 text-accent'}`}>
                        {f.user_type.toUpperCase()}
                      </span>
                      {f.is_resolved && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent/15 text-accent">RESOLVED</span>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 mb-2">
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className={`h-3.5 w-3.5 ${i < f.rating ? 'text-yellow-500 fill-yellow-500' : 'text-muted-foreground/30'}`} />
                      ))}
                    </div>
                    <p className="text-sm text-foreground">{f.message}</p>
                    {f.admin_response && (
                      <div className="mt-3 p-3 rounded-lg bg-primary/5 border border-primary/10">
                        <p className="text-xs font-semibold text-primary mb-1">Admin Response</p>
                        <p className="text-sm text-foreground">{f.admin_response}</p>
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground mt-2">
                      {new Date(f.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {!f.is_resolved && (
                      <button onClick={() => handleResolve(f.id)} className="p-2 rounded-lg hover:bg-accent/10 text-accent" title="Mark resolved">
                        <Check className="h-4 w-4" />
                      </button>
                    )}
                    <button onClick={() => { setReplyId(replyId === f.id ? null : f.id); setReplyText(''); }} className="p-2 rounded-lg hover:bg-primary/10 text-primary" title="Reply">
                      <Send className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(f.id)} className="p-2 rounded-lg hover:bg-destructive/10 text-destructive" title="Delete">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {replyId === f.id && (
                  <div className="mt-3 flex gap-2">
                    <input
                      className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      placeholder="Type your response..."
                      value={replyText}
                      onChange={e => setReplyText(e.target.value)}
                      autoFocus
                    />
                    <button
                      onClick={() => handleReply(f.id)}
                      className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium"
                    >
                      Send
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminFeedback;
