import { useState, useEffect } from 'react';
import { X, Minus, Plus, ShoppingBag, Truck, CheckCircle2, MessageCircle, Share2 } from 'lucide-react';
import { placeOrder } from '@/lib/storeSync';
import { notifyShopOwner } from '@/services/notificationService';
import { toast } from 'sonner';

interface CartItem {
  product: any;
  quantity: number;
}

interface CartPanelProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: string, qty: number) => void;
  store: any;
  deliveryCharge?: number;
}

const CartPanel = ({ open, onClose, items, onUpdateQty, store, deliveryCharge = 0 }: CartPanelProps) => {
  const [step, setStep] = useState<'cart' | 'details' | 'success'>('cart');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [placing, setPlacing] = useState(false);
  const [orderId, setOrderId] = useState('');

  // Auto-fill customer details from localStorage
  useEffect(() => {
    if (open && step === 'details') {
      if (!name) setName(localStorage.getItem('ds_customer_name') || '');
      if (!phone) setPhone(localStorage.getItem('ds_user_phone') || '');
    }
  }, [open, step]);

  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const total = subtotal + deliveryCharge;

  const buildWhatsAppMessage = (oid: string) => {
    const itemLines = items.map(i => `• ${i.product.name} × ${i.quantity} = ₹${i.product.price * i.quantity}`).join('\n');
    return encodeURIComponent(
      `🛒 *New Order from ${store.shop_name}*\n\n` +
      `📋 *Order ID:* ${oid.slice(0, 8)}\n` +
      `👤 *Customer:* ${name}\n` +
      `📞 *Phone:* ${phone}\n` +
      `${address ? `📍 *Address:* ${address}\n` : ''}` +
      `\n*Items:*\n${itemLines}\n\n` +
      `💰 Subtotal: ₹${subtotal}\n` +
      `${deliveryCharge > 0 ? `🚚 Delivery: ₹${deliveryCharge}\n` : ''}` +
      `*Total: ₹${total}*\n\n` +
      `Thank you! 🙏`
    );
  };

  const openWhatsApp = (oid: string) => {
    const ownerPhone = store.owner_phone?.replace(/[^0-9]/g, '') || '';
    const phoneNumber = ownerPhone.startsWith('91') ? ownerPhone : `91${ownerPhone}`;
    const msg = buildWhatsAppMessage(oid);
    window.open(`https://wa.me/${phoneNumber}?text=${msg}`, '_blank');
  };

  const shareOrder = (oid: string) => {
    const itemLines = items.map(i => `• ${i.product.name} × ${i.quantity} = ₹${i.product.price * i.quantity}`).join('\n');
    const text = `Order #${oid.slice(0, 8)} from ${store.shop_name}\n${itemLines}\nTotal: ₹${total}`;
    if (navigator.share) {
      navigator.share({ title: `Order from ${store.shop_name}`, text }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
      toast.success('Order details copied!');
    }
  };

  const handlePlaceOrder = async () => {
    if (!name.trim() || !phone.trim()) {
      toast.error('Please fill name and phone number');
      return;
    }
    setPlacing(true);
    try {
      const result = await placeOrder({
        store_id: store.id,
        customer_name: name,
        customer_phone: phone,
        delivery_address: address,
        preferred_time: '',
        total_amount: total,
        subtotal,
        delivery_charge: deliveryCharge,
        items: items.map(i => ({
          product_id: i.product.id,
          product_name: i.product.name,
          quantity: i.quantity,
          price: i.product.price,
          total: i.product.price * i.quantity,
        })),
      });
      if (result) {
        setOrderId(result.id);
        setStep('success');
        toast.success('Order placed successfully!');
        if (store.owner_phone) {
          notifyShopOwner({
            orderId: result.id,
            storeName: store.shop_name || 'Store',
            ownerPhone: store.owner_phone,
            customerName: name,
            customerPhone: phone,
            address,
            items: items.map(i => ({
              product_name: i.product.name,
              quantity: i.quantity,
              price: i.product.price,
              total: i.product.price * i.quantity,
            })),
            subtotal,
            deliveryCharge,
            total,
          });
        }
      } else {
        toast.error('Failed to place order');
      }
    } catch {
      toast.error('Something went wrong');
    }
    setPlacing(false);
  };

  const handleClose = () => {
    if (step === 'success') {
      setStep('cart');
      setName('');
      setPhone('');
      setAddress('');
      items.forEach(i => onUpdateQty(i.product.id, 0));
    }
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={handleClose} />

      <div className="relative bg-card rounded-t-3xl max-h-[85dvh] flex flex-col animate-in slide-in-from-bottom duration-300 safe-area-bottom">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold text-foreground">
              {step === 'cart' ? 'Your Cart' : step === 'details' ? 'Order Details' : 'Order Confirmed!'}
            </h2>
          </div>
          <button onClick={handleClose} className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center">
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {step === 'success' ? (
            <div className="text-center py-6 space-y-4">
              <div className="h-20 w-20 rounded-full bg-accent/10 flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-10 w-10 text-accent" />
              </div>
              <h3 className="text-xl font-bold text-foreground">Order Sent!</h3>
              <p className="text-sm text-muted-foreground">Your order has been sent to <strong>{store.shop_name}</strong>. They will confirm it shortly.</p>
              <div className="bg-secondary rounded-xl p-3 text-xs text-muted-foreground">
                Order ID: <span className="font-mono font-bold text-foreground">{orderId.slice(0, 8)}</span>
              </div>

              {/* WhatsApp & Share buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => openWhatsApp(orderId)}
                  className="flex-1 py-3 bg-[hsl(142,70%,45%)] text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 active:scale-95 transition-transform shadow-lg"
                >
                  <MessageCircle className="h-5 w-5" />
                  Send via WhatsApp
                </button>
                <button
                  onClick={() => shareOrder(orderId)}
                  className="py-3 px-4 bg-secondary text-secondary-foreground rounded-xl text-sm font-medium border border-border flex items-center justify-center active:scale-95 transition-transform"
                >
                  <Share2 className="h-5 w-5" />
                </button>
              </div>
              <p className="text-[10px] text-muted-foreground">Tap WhatsApp to notify the shopkeeper instantly</p>
            </div>
          ) : step === 'details' ? (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Your Name *</label>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="Enter your name" className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Phone Number *</label>
                <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 XXXXXXXXXX" type="tel" className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Delivery Address</label>
                <textarea value={address} onChange={e => setAddress(e.target.value)} placeholder="Enter delivery address (optional)" rows={2} className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
              </div>

              {/* Order Summary */}
              <div className="bg-secondary/50 rounded-xl p-3 space-y-2">
                <p className="text-xs font-bold text-foreground">Order Summary</p>
                {items.map(i => (
                  <div key={i.product.id} className="flex justify-between text-xs text-muted-foreground">
                    <span>{i.product.name} × {i.quantity}</span>
                    <span>₹{i.product.price * i.quantity}</span>
                  </div>
                ))}
                <div className="border-t border-border pt-2 flex justify-between text-xs">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-semibold text-foreground">₹{subtotal}</span>
                </div>
                {deliveryCharge > 0 && (
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Delivery</span>
                    <span className="font-semibold text-foreground">₹{deliveryCharge}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-foreground">
                  <span>Total</span>
                  <span>₹{total}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {items.length === 0 ? (
                <div className="text-center py-12">
                  <ShoppingBag className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">Your cart is empty</p>
                  <p className="text-xs text-muted-foreground mt-1">Add items from the store</p>
                </div>
              ) : (
                items.map(item => (
                  <div key={item.product.id} className="flex items-center gap-3 bg-secondary/50 rounded-xl p-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{item.product.name}</p>
                      <p className="text-xs text-muted-foreground">₹{item.product.price} each</p>
                    </div>
                    <div className="flex items-center gap-1.5 bg-primary rounded-lg overflow-hidden shrink-0">
                      <button onClick={() => onUpdateQty(item.product.id, item.quantity - 1)} className="px-2 py-1.5 text-primary-foreground">
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="text-xs font-bold text-primary-foreground min-w-[16px] text-center">{item.quantity}</span>
                      <button onClick={() => onUpdateQty(item.product.id, item.quantity + 1)} className="px-2 py-1.5 text-primary-foreground">
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-foreground shrink-0">₹{item.product.price * item.quantity}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {step !== 'success' && items.length > 0 && (
          <div className="p-4 border-t border-border shrink-0 space-y-2">
            {deliveryCharge > 0 && step === 'cart' && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Truck className="h-3 w-3" />
                <span>Delivery charge: ₹{deliveryCharge}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{items.reduce((s, i) => s + i.quantity, 0)} items</p>
                <p className="text-lg font-bold text-foreground">₹{total}</p>
              </div>
              {step === 'cart' ? (
                <button onClick={() => setStep('details')} className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-bold text-sm active:scale-95 transition-transform shadow-lg shadow-primary/20">
                  Proceed to Order
                </button>
              ) : (
                <div className="flex gap-2">
                  <button onClick={() => setStep('cart')} className="px-4 py-3 bg-secondary text-secondary-foreground rounded-xl text-sm font-medium border border-border">
                    Back
                  </button>
                  <button onClick={handlePlaceOrder} disabled={placing} className="px-6 py-3 bg-accent text-accent-foreground rounded-xl font-bold text-sm active:scale-95 transition-transform shadow-lg shadow-accent/20 disabled:opacity-50">
                    {placing ? 'Placing...' : 'Place Order'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartPanel;
