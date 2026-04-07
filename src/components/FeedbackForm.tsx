import { useState } from 'react';
import { MessageSquare, Star, Send, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface FeedbackFormProps {
  userName: string;
  userType: 'customer' | 'shopkeeper';
  onClose: () => void;
}

export default function FeedbackForm({ userName, userType, onClose }: FeedbackFormProps) {
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState(5);
  const [sending, setSending] = useState(false);

  const handleSubmit = async () => {
    if (!message.trim()) { toast.error('Please enter your feedback'); return; }
    setSending(true);
    const { error } = await supabase.from('feedback').insert({
      user_name: userName,
      user_type: userType,
      message: message.trim(),
      rating,
    });
    if (error) {
      toast.error('Failed to submit feedback');
    } else {
      toast.success('Thank you for your feedback! 🙏');
      onClose();
    }
    setSending(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="w-full max-w-md bg-card rounded-t-2xl sm:rounded-2xl p-5 space-y-4 shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" /> Send Feedback
          </h3>
          <button onClick={onClose} className="text-muted-foreground"><X className="h-5 w-5" /></button>
        </div>

        {/* Rating */}
        <div>
          <p className="text-sm text-muted-foreground mb-2">Rate your experience</p>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map(n => (
              <button key={n} onClick={() => setRating(n)}>
                <Star className={`h-7 w-7 ${n <= rating ? 'text-yellow-500 fill-yellow-500' : 'text-muted-foreground/30'}`} />
              </button>
            ))}
          </div>
        </div>

        {/* Message */}
        <textarea
          className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          rows={4}
          placeholder="Tell us what you think..."
          value={message}
          onChange={e => setMessage(e.target.value)}
        />

        <button
          onClick={handleSubmit}
          disabled={sending}
          className="w-full rounded-xl bg-primary py-3 text-primary-foreground font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {sending ? <div className="h-5 w-5 animate-spin border-2 border-white border-t-transparent rounded-full" /> : <><Send className="h-4 w-4" /> Submit Feedback</>}
        </button>
      </div>
    </div>
  );
}
