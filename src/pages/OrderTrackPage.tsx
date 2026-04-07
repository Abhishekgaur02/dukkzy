import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Package, Check, ChefHat, Truck, Clock } from 'lucide-react';
import { getOrderById } from '@/lib/storeSync';
import { supabase } from '@/integrations/supabase/client';

const steps = [
  { key: 'pending', label: 'Order Placed', icon: Clock },
  { key: 'accepted', label: 'Accepted', icon: Check },
  { key: 'preparing', label: 'Preparing', icon: ChefHat },
  { key: 'ready', label: 'Ready', icon: Package },
  { key: 'delivered', label: 'Delivered', icon: Truck },
];

const OrderTrackPage = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (orderId) loadOrder();
  }, [orderId]);

  // Realtime updates
  useEffect(() => {
    if (!orderId) return;
    const channel = supabase
      .channel(`track-${orderId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'customer_orders', filter: `id=eq.${orderId}` }, () => {
        loadOrder();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [orderId]);

  const loadOrder = async () => {
    if (!orderId) return;
    setLoading(true);
    const data = await getOrderById(orderId);
    setOrder(data);
    setLoading(false);
  };

  const currentStep = steps.findIndex(s => s.key === order?.status);
  const isRejected = order?.status === 'rejected';

  if (loading) {
    return (
      <div className="h-[100dvh] flex items-center justify-center bg-background">
        <div className="animate-spin h-10 w-10 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="customer-theme h-[100dvh] flex items-center justify-center bg-background p-6">
        <div className="text-center space-y-3">
          <Package className="h-16 w-16 text-muted-foreground mx-auto" />
          <h1 className="text-xl font-bold text-foreground">Order Not Found</h1>
          <button onClick={() => navigate('/customer-home')} className="px-6 py-3 bg-primary text-primary-foreground rounded-xl">
            Browse Stores
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="customer-theme h-[100dvh] flex flex-col bg-background">
      <div className="bg-primary text-primary-foreground px-4 py-3 flex items-center gap-3 shrink-0">
        <button onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5" /></button>
        <h1 className="font-bold text-lg">Track Order</h1>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Status Timeline */}
        {isRejected ? (
          <div className="stat-card text-center space-y-2">
            <p className="text-3xl">😔</p>
            <p className="font-bold text-destructive">Order Rejected</p>
            <p className="text-sm text-muted-foreground">Sorry, the store couldn't fulfill your order at this time.</p>
          </div>
        ) : (
          <div className="stat-card p-6">
            <h2 className="font-bold text-foreground mb-4">Order Status</h2>
            <div className="space-y-0">
              {steps.map((step, i) => {
                const Icon = step.icon;
                const isComplete = i <= currentStep;
                const isCurrent = i === currentStep;
                return (
                  <div key={step.key} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        isComplete ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'
                      } ${isCurrent ? 'ring-2 ring-accent ring-offset-2 ring-offset-background' : ''}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      {i < steps.length - 1 && (
                        <div className={`w-0.5 h-8 ${i < currentStep ? 'bg-accent' : 'bg-muted'}`} />
                      )}
                    </div>
                    <div className="pb-6">
                      <p className={`font-medium text-sm ${isComplete ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {step.label}
                      </p>
                      {isCurrent && (
                        <p className="text-xs text-accent font-medium mt-0.5">← Current</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Order Details */}
        <div className="stat-card space-y-3">
          <h2 className="font-bold text-foreground">Order Details</h2>
          <div className="text-sm space-y-1">
            <p><span className="text-muted-foreground">Order ID:</span> {order.id.slice(0, 8)}</p>
            <p><span className="text-muted-foreground">Name:</span> {order.customer_name}</p>
            <p><span className="text-muted-foreground">Phone:</span> {order.customer_phone}</p>
            {order.delivery_address && <p><span className="text-muted-foreground">Address:</span> {order.delivery_address}</p>}
            {order.preferred_time && <p><span className="text-muted-foreground">Time:</span> {order.preferred_time}</p>}
          </div>
        </div>

        {/* Items */}
        <div className="stat-card space-y-3">
          <h2 className="font-bold text-foreground">Items</h2>
          {(order.customer_order_items || []).map((item: any) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span>{item.product_name} × {item.quantity}</span>
              <span className="font-medium">₹{item.total}</span>
            </div>
          ))}
          <div className="border-t border-border pt-2 flex justify-between font-bold">
            <span>Total</span>
            <span>₹{order.total_amount}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderTrackPage;
