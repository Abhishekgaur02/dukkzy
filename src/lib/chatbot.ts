import { getProducts, saveProducts, getTodayTotal, getTodaySales, getLowStockProducts, getTotalUdhar, getUdharCustomers, getUdharTransactions, saveUdharTransactions, getCustomerBalance, saveUdharCustomers, saveSales, getSales } from './store';
import { Product, Sale, SaleItem, UdharTransaction } from './types';
import { supabase } from '@/integrations/supabase/client';

export interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  timestamp: Date;
}

interface AIAction {
  action: string;
  product?: string;
  quantity?: number;
  customer?: string;
  amount?: number;
  message?: string;
  error?: string;
  category?: string;
  costPrice?: number;
  price?: number;
  minStockAlert?: number;
  items?: { product: string; quantity: number }[];
  isCredit?: boolean;
}

// ─── Call AI edge function ───
async function callAI(message: string): Promise<AIAction> {
  const { data, error } = await supabase.functions.invoke('shop-assistant', {
    body: { message },
  });

  if (error) {
    console.error('AI call error:', error);
    return { action: 'clarify', message: 'Sorry, I could not process that. Please try again.' };
  }

  if (data?.error) {
    return { action: 'clarify', message: data.error };
  }

  return data as AIAction;
}

// ─── Find product (fuzzy) ───
function findProduct(name: string) {
  const products = getProducts();
  const n = name.toLowerCase().trim();
  if (!n) return null;
  return products.find(p => p.name.toLowerCase() === n) ||
    products.find(p => p.name.toLowerCase().includes(n)) ||
    products.find(p => n.includes(p.name.toLowerCase()));
}

// ─── Find customer (fuzzy) ───
function findCustomer(name: string) {
  const customers = getUdharCustomers();
  const n = name.toLowerCase().trim();
  if (!n) return null;
  return customers.find(c => c.name.toLowerCase() === n) ||
    customers.find(c => c.name.toLowerCase().includes(n)) ||
    customers.find(c => n.includes(c.name.toLowerCase()));
}

// ─── Suggestion footer ───
function suggest(): string {
  return '\n\n💡 You can also try:\n• "add 20 Maggi"\n• "new product Chips ₹20"\n• "bill Maggi 5, Pepsi 3"\n• "udhar Ramesh 200"';
}

// ─── Execute the AI-extracted action ───
function executeAction(action: AIAction): string {
  switch (action.action) {
    case 'help':
      return `🤖 I can help you with:\n\n📦 **Inventory**\n• "add 20 Maggi" — add stock\n• "remove 5 Pepsi" — remove stock\n• "stock Maggi" — check stock\n• "new product Chips category Snacks price 20 cost 15 qty 50"\n• "update Maggi price 15"\n• "delete Biscuit XYZ"\n\n🧾 **Billing**\n• "bill Maggi 5, Pepsi 3" — create bill\n• "bill Maggi 5 udhar Ramesh" — credit bill\n\n📊 **Sales & Reports**\n• "sales today" / "profit today"\n• "report" / "summary"\n\n💰 **Udhar**\n• "udhar Ramesh 200"\n• "payment Ramesh 100"\n\n📉 **Alerts**\n• "low stock"`;

    case 'add_inventory': {
      if (!action.product) return '❌ Please specify product name.' + suggest();
      if (!action.quantity || action.quantity <= 0) return '❌ Please specify quantity.' + suggest();
      const product = findProduct(action.product);
      if (!product) return `❌ Product "${action.product}" not found in inventory. Use "new product ${action.product} price XX" to add it first.` + suggest();
      const products = getProducts();
      const idx = products.findIndex(p => p.id === product.id);
      products[idx].quantity += action.quantity;
      products[idx].updatedAt = new Date().toISOString();
      saveProducts(products);
      return `✅ **${product.name}** stock increased by ${action.quantity}\n📦 New quantity: ${products[idx].quantity} units` + suggest();
    }

    case 'remove_inventory': {
      if (!action.product) return '❌ Please specify product name.' + suggest();
      if (!action.quantity || action.quantity <= 0) return '❌ Please specify quantity.' + suggest();
      const product = findProduct(action.product);
      if (!product) return `❌ Product "${action.product}" not found in inventory.` + suggest();
      if (product.quantity < action.quantity) return `❌ Not enough stock. ${product.name} has only ${product.quantity} units.`;
      const products = getProducts();
      const idx = products.findIndex(p => p.id === product.id);
      products[idx].quantity -= action.quantity;
      products[idx].updatedAt = new Date().toISOString();
      saveProducts(products);
      return `✅ **${product.name}** stock decreased by ${action.quantity}\n📦 New quantity: ${products[idx].quantity} units` + suggest();
    }

    case 'check_stock': {
      if (!action.product) {
        const products = getProducts();
        if (products.length === 0) return '📦 No products in inventory yet. Use "new product [name] price [XX]" to add one.' + suggest();
        let response = `📦 **Inventory** (${products.length} products)\n`;
        products.slice(0, 10).forEach(p => {
          response += `\n• ${p.name}: ${p.quantity} units (₹${p.price})`;
        });
        if (products.length > 10) response += `\n\n...and ${products.length - 10} more`;
        return response + suggest();
      }
      const product = findProduct(action.product);
      if (!product) return `❌ Product "${action.product}" not found.` + suggest();
      return `📦 **${product.name}**\n• Quantity: ${product.quantity}\n• Selling Price: ₹${product.price}\n• Cost Price: ₹${product.costPrice}\n• Category: ${product.category}\n• Min Alert: ${product.minStockAlert}` + suggest();
    }

    case 'add_product': {
      if (!action.product) return '❌ Please specify product name.' + suggest();
      const existing = findProduct(action.product);
      if (existing) return `⚠️ **${existing.name}** already exists (stock: ${existing.quantity}). Use "add ${action.quantity || 10} ${existing.name}" to add stock.` + suggest();
      
      const sellingPrice = action.price || 10;
      const costPrice = action.costPrice || Math.round(sellingPrice * 0.8);
      const quantity = action.quantity || 1;
      const category = action.category || 'Other';
      
      const newProduct: Product = {
        id: Date.now().toString(),
        name: action.product,
        category,
        costPrice,
        price: sellingPrice,
        quantity,
        minStockAlert: 5,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      
      const products = getProducts();
      products.push(newProduct);
      saveProducts(products);
      
      return `✅ **${newProduct.name}** added to inventory!\n📦 Quantity: ${quantity}\n💰 Price: ₹${sellingPrice} (Cost: ₹${costPrice})\n🏷️ Category: ${category}` + suggest();
    }

    case 'update_product': {
      if (!action.product) return '❌ Please specify product name.' + suggest();
      const product = findProduct(action.product);
      if (!product) return `❌ Product "${action.product}" not found.` + suggest();
      
      const products = getProducts();
      const idx = products.findIndex(p => p.id === product.id);
      const changes: string[] = [];
      
      if (action.price != null) { products[idx].price = action.price; changes.push(`Price → ₹${action.price}`); }
      if (action.costPrice != null) { products[idx].costPrice = action.costPrice; changes.push(`Cost → ₹${action.costPrice}`); }
      if (action.category) { products[idx].category = action.category; changes.push(`Category → ${action.category}`); }
      if (action.minStockAlert != null) { products[idx].minStockAlert = action.minStockAlert; changes.push(`Min Alert → ${action.minStockAlert}`); }
      
      if (changes.length === 0) return `⚠️ No changes specified for ${product.name}. Try "update ${product.name} price 25"` + suggest();
      
      products[idx].updatedAt = new Date().toISOString();
      saveProducts(products);
      
      return `✅ **${product.name}** updated!\n${changes.map(c => `• ${c}`).join('\n')}` + suggest();
    }

    case 'delete_product': {
      if (!action.product) return '❌ Please specify product name.' + suggest();
      const product = findProduct(action.product);
      if (!product) return `❌ Product "${action.product}" not found.` + suggest();
      
      const products = getProducts().filter(p => p.id !== product.id);
      saveProducts(products);
      
      return `✅ **${product.name}** has been removed from inventory.` + suggest();
    }

    case 'create_bill': {
      if (!action.items || action.items.length === 0) return '❌ Please specify items for the bill.' + suggest();
      
      const saleItems: SaleItem[] = [];
      const errors: string[] = [];
      const products = getProducts();
      
      for (const item of action.items) {
        const product = findProduct(item.product);
        if (!product) { errors.push(`"${item.product}" not found`); continue; }
        const qty = item.quantity || 1;
        if (product.quantity < qty) { errors.push(`${product.name}: only ${product.quantity} in stock`); continue; }
        
        const pidx = products.findIndex(p => p.id === product.id);
        products[pidx].quantity -= qty;
        products[pidx].updatedAt = new Date().toISOString();
        
        saleItems.push({
          productId: product.id,
          productName: product.name,
          quantity: qty,
          price: product.price,
          costPrice: product.costPrice,
          total: product.price * qty,
          profit: (product.price - product.costPrice) * qty,
        });
      }
      
      if (saleItems.length === 0) return `❌ Could not create bill.\n${errors.map(e => `• ${e}`).join('\n')}` + suggest();
      
      const totalAmount = saleItems.reduce((s, i) => s + i.total, 0);
      const totalProfit = saleItems.reduce((s, i) => s + i.profit, 0);
      const isCredit = action.isCredit || false;
      
      // Handle credit customer
      let customerId: string | undefined;
      if (isCredit && action.customer) {
        let customer = findCustomer(action.customer);
        if (!customer) {
          customer = { id: Date.now().toString(), name: action.customer, phone: '', createdAt: new Date().toISOString() };
          const customers = getUdharCustomers();
          customers.push(customer);
          saveUdharCustomers(customers);
        }
        customerId = customer.id;
        
        // Add udhar transaction
        const txn: UdharTransaction = {
          id: (Date.now() + 1).toString(), customerId: customer.id, type: 'credit',
          amount: totalAmount, description: 'Bill via AI chat', date: new Date().toISOString(),
        };
        const txns = getUdharTransactions();
        txns.push(txn);
        saveUdharTransactions(txns);
      }
      
      const sale: Sale = {
        id: Date.now().toString(),
        items: saleItems,
        totalAmount,
        totalProfit,
        date: new Date().toISOString(),
        customerId,
        isCredit,
      };
      
      const sales = getSales();
      sales.push(sale);
      saveSales(sales);
      saveProducts(products);
      
      let response = `✅ **Bill Created!**\n\n`;
      saleItems.forEach(i => { response += `• ${i.productName} × ${i.quantity} = ₹${i.total}\n`; });
      response += `\n💰 **Total: ₹${totalAmount.toLocaleString('en-IN')}**`;
      if (isCredit && action.customer) response += `\n💳 Udhar added for **${action.customer}**`;
      if (errors.length > 0) response += `\n\n⚠️ Skipped: ${errors.join(', ')}`;
      
      return response + suggest();
    }

    case 'show_sales_today': {
      const todayTotal = getTodayTotal();
      const todaySales = getTodaySales();
      const productQty: Record<string, { name: string; qty: number; rev: number }> = {};
      todaySales.forEach(s => s.items.forEach(i => {
        if (!productQty[i.productId]) productQty[i.productId] = { name: i.productName, qty: 0, rev: 0 };
        productQty[i.productId].qty += i.quantity;
        productQty[i.productId].rev += i.total;
      }));
      const sorted = Object.values(productQty).sort((a, b) => b.qty - a.qty).slice(0, 3);
      let response = `📊 **Today's Sales**\n\n💰 Total: ₹${todayTotal.toLocaleString('en-IN')}\n🧾 Bills: ${todaySales.length}`;
      if (sorted.length > 0) {
        response += '\n\n🏆 Top Products:';
        sorted.forEach(p => { response += `\n• ${p.name}: ${p.qty} units (₹${p.rev.toLocaleString('en-IN')})`; });
      }
      return response + suggest();
    }

    case 'show_low_stock': {
      const low = getLowStockProducts();
      if (low.length === 0) return '✅ All products have sufficient stock!' + suggest();
      let response = `⚠️ **Low Stock Alert** (${low.length} items)\n`;
      low.slice(0, 10).forEach(p => { response += `\n• ${p.name}: ${p.quantity} remaining (min: ${p.minStockAlert})`; });
      return response + suggest();
    }

    case 'add_udhar': {
      if (!action.customer) return '❌ Please specify customer name.' + suggest();
      if (!action.amount || action.amount <= 0) return '❌ Please specify amount.' + suggest();
      let customer = findCustomer(action.customer);
      if (!customer) {
        customer = { id: Date.now().toString(), name: action.customer, phone: '', createdAt: new Date().toISOString() };
        const customers = getUdharCustomers();
        customers.push(customer);
        saveUdharCustomers(customers);
      }
      const txn: UdharTransaction = {
        id: Date.now().toString(), customerId: customer.id, type: 'credit',
        amount: action.amount, description: 'Added via AI chat', date: new Date().toISOString(),
      };
      const txns = getUdharTransactions();
      txns.push(txn);
      saveUdharTransactions(txns);
      const newBalance = getCustomerBalance(customer.id);
      return `✅ Udhar of ₹${action.amount} added for **${customer.name}**\n💰 Total pending: ₹${newBalance.toLocaleString('en-IN')}` + suggest();
    }

    case 'record_payment': {
      if (!action.customer) return '❌ Please specify customer name.' + suggest();
      if (!action.amount || action.amount <= 0) return '❌ Please specify amount.' + suggest();
      const customer = findCustomer(action.customer);
      if (!customer) return `❌ Customer "${action.customer}" not found.` + suggest();
      const txn: UdharTransaction = {
        id: Date.now().toString(), customerId: customer.id, type: 'payment',
        amount: action.amount, description: 'Payment via AI chat', date: new Date().toISOString(),
      };
      const txns = getUdharTransactions();
      txns.push(txn);
      saveUdharTransactions(txns);
      const newBalance = getCustomerBalance(customer.id);
      return `✅ Payment of ₹${action.amount} recorded for **${customer.name}**\n💰 Remaining udhar: ₹${newBalance.toLocaleString('en-IN')}` + suggest();
    }

    case 'show_udhar': {
      if (action.customer) {
        const customer = findCustomer(action.customer);
        if (customer) {
          const balance = getCustomerBalance(customer.id);
          return `👤 **${customer.name}**\n📱 ${customer.phone || 'No phone'}\n💰 Pending Udhar: ₹${balance.toLocaleString('en-IN')}` + suggest();
        }
      }
      const totalUdhar = getTotalUdhar();
      const customers = getUdharCustomers();
      let response = `💳 **Udhar Summary**\n\n💰 Total Pending: ₹${totalUdhar.toLocaleString('en-IN')}\n👥 Customers: ${customers.length}`;
      if (customers.length > 0) {
        response += '\n';
        customers.slice(0, 5).forEach(c => {
          const bal = getCustomerBalance(c.id);
          if (bal > 0) response += `\n• ${c.name}: ₹${bal.toLocaleString('en-IN')}`;
        });
      }
      return response + suggest();
    }

    case 'show_report': {
      const todayTotal = getTodayTotal();
      const todaySales = getTodaySales();
      const lowStock = getLowStockProducts();
      const totalUdhar = getTotalUdhar();
      const products = getProducts();
      const invValue = products.reduce((s, p) => s + p.price * p.quantity, 0);
      const productQty: Record<string, { name: string; qty: number }> = {};
      todaySales.forEach(s => s.items.forEach(i => {
        if (!productQty[i.productId]) productQty[i.productId] = { name: i.productName, qty: 0 };
        productQty[i.productId].qty += i.quantity;
      }));
      const topProduct = Object.values(productQty).sort((a, b) => b.qty - a.qty)[0];
      return `📊 **Daily Shop Report**\n\n💰 Total Sales: ₹${todayTotal.toLocaleString('en-IN')}\n🧾 Bills Today: ${todaySales.length}\n🏆 Top Product: ${topProduct?.name || 'N/A'}\n📉 Low Stock Items: ${lowStock.length}\n💳 Total Udhar: ₹${totalUdhar.toLocaleString('en-IN')}\n📦 Inventory Value: ₹${invValue.toLocaleString('en-IN')}`;
    }

    case 'show_profit': {
      const todayTotal = getTodayTotal();
      const todaySales = getTodaySales();
      const actualProfit = todaySales.reduce((s, sale) => s + (sale.totalProfit ?? 0), 0);
      return `💰 Today's Sales: ₹${todayTotal.toLocaleString('en-IN')}\n📈 Profit: ₹${actualProfit.toLocaleString('en-IN')}` + suggest();
    }

    case 'clarify':
      return `🤔 ${action.message || "I didn't fully understand. Could you rephrase that?"}` + suggest();

    default:
      return `🤔 I didn't understand that action.` + suggest();
  }
}

// ─── Main async command processor ───
export async function processCommandAsync(input: string): Promise<string> {
  const raw = input.trim();
  if (!raw) return "Please type a command. Type **help** for options.";

  try {
    const aiAction = await callAI(raw);
    return executeAction(aiAction);
  } catch (err) {
    console.error('processCommand error:', err);
    return '❌ Something went wrong. Please try again.' + suggest();
  }
}