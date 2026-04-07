export interface ShopUser {
  id: string;
  phone: string;
  password: string;
  shopName: string;
  shopId: string;
  storeCapacity: number;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  costPrice: number;
  price: number;
  quantity: number;
  minStockAlert: number;
  createdAt: string;
  updatedAt: string;
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  costPrice: number;
  total: number;
  profit: number;
}

export interface Sale {
  id: string;
  items: SaleItem[];
  totalAmount: number;
  totalProfit: number;
  date: string;
  customerId?: string;
  isCredit: boolean;
}

export interface UdharCustomer {
  id: string;
  name: string;
  phone: string;
  createdAt: string;
}

export interface UdharTransaction {
  id: string;
  customerId: string;
  type: 'credit' | 'payment';
  amount: number;
  description: string;
  date: string;
  saleId?: string;
}

export interface BillItem {
  product: Product;
  quantity: number;
}
