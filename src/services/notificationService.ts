import { supabase } from '@/integrations/supabase/client';

interface OrderNotificationData {
  orderId: string;
  storeName: string;
  ownerPhone: string;
  customerName: string;
  customerPhone: string;
  address: string;
  items: { product_name: string; quantity: number; price: number; total: number }[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  preferredTime?: string;
}

function buildWhatsAppMessage(data: OrderNotificationData): string {
  const itemLines = data.items
    .map(i => `• ${i.product_name} ×${i.quantity} = ₹${i.total}`)
    .join('\n');

  return (
    `🆕 *New Order on ${data.storeName}!*\n\n` +
    `📋 *Order ID:* ${data.orderId.slice(0, 8)}\n` +
    `👤 *Customer:* ${data.customerName}\n` +
    `📞 *Phone:* ${data.customerPhone}\n` +
    `${data.address ? `📍 *Address:* ${data.address}\n` : ''}` +
    `${data.preferredTime ? `🕐 *Time:* ${data.preferredTime}\n` : ''}` +
    `\n*Items:*\n${itemLines}\n\n` +
    `━━━━━━━━━━━━━━━━\n` +
    `📦 Subtotal: ₹${data.subtotal}\n` +
    `${data.deliveryCharge > 0 ? `🚚 Delivery: ₹${data.deliveryCharge}\n` : ''}` +
    `💰 *Total: ₹${data.total}*\n` +
    `━━━━━━━━━━━━━━━━\n\n` +
    `Please open the app to accept/reject this order. 🙏`
  );
}

/**
 * Sends both in-app notification + opens WhatsApp for the shop owner
 */
export async function notifyShopOwner(data: OrderNotificationData) {
  // 1. In-app notification via admin_notifications table
  try {
    await supabase.from('admin_notifications').insert({
      title: `🆕 New Order #${data.orderId.slice(0, 8)}`,
      message: `${data.customerName} placed an order of ₹${data.total} (${data.items.length} items)`,
      notification_type: 'order',
      recipient_type: 'shopkeeper',
      recipient_phone: data.ownerPhone,
      recipient_name: data.storeName,
      is_read: false,
    });
  } catch (err) {
    console.error('Failed to send in-app notification:', err);
  }

  // 2. Open WhatsApp with pre-filled message
  const phone = data.ownerPhone.replace(/[^0-9]/g, '');
  const phoneNumber = phone.startsWith('91') ? phone : `91${phone}`;
  const msg = encodeURIComponent(buildWhatsAppMessage(data));
  window.open(`https://wa.me/${phoneNumber}?text=${msg}`, '_blank');
}
