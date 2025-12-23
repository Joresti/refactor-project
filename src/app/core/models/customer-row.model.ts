export interface CustomerRow {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
  avgOrderValue: number;
  segment: 'new' | 'returning' | 'vip' | 'at-risk';
  ltvTier: 'high' | 'medium' | 'low';
  recentOrders: RecentOrder[];
}

export interface RecentOrder {
  id: string;
  orderNumber: string;
  total: number;
  status: string;
  createdAt: string;
}