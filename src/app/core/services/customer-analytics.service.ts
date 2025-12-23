import { Injectable } from '@angular/core';
import { MockDataService } from './mock-data.service';
import { Order } from '../models/order.model';
import { CustomerRow, RecentOrder } from '../models/customer-row.model';

interface CustomerOrderStats {
  orders: Order[];
  totalSpent: number;
}

@Injectable({ providedIn: 'root' })
export class CustomerAnalyticsService {
  private cachedCustomers: CustomerRow[] | null = null;
  private orderIndex: Map<string, CustomerOrderStats> | null = null;

  constructor(private mockData: MockDataService) {}

  /**
   * Get enriched customer data with computed fields.
   * Uses O(n + m) algorithm instead of O(n * m) nested loops.
   */
  getEnrichedCustomers(): CustomerRow[] {
    if (this.cachedCustomers) {
      return this.cachedCustomers;
    }

    // Build order index: O(m) where m = number of orders
    this.buildOrderIndex();

    // Process customers: O(n) where n = number of customers
    this.cachedCustomers = this.mockData.customers.map(customer => {
      const stats = this.orderIndex!.get(customer.id) || { orders: [], totalSpent: 0 };
      const orderCount = stats.orders.length;
      const totalSpent = stats.totalSpent;

      // Sort and get recent orders (only this customer's orders)
      const recentOrders: RecentOrder[] = stats.orders
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5)
        .map(order => ({
          id: order.id,
          orderNumber: order.id,
          total: order.total,
          status: order.status,
          createdAt: order.createdAt
        }));

      const segment = this.calculateSegment(customer.createdAt, orderCount, totalSpent, recentOrders);
      const ltvTier = this.calculateLtvTier(totalSpent);

      return {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        createdAt: customer.createdAt,
        orderCount,
        totalSpent,
        avgOrderValue: orderCount > 0 ? totalSpent / orderCount : 0,
        segment,
        ltvTier,
        recentOrders
      };
    });

    return this.cachedCustomers;
  }

  /**
   * Build an index of orders grouped by customer ID.
   * O(m) where m = number of orders, done once.
   * Lookups are then O(1) per customer.
   */
  private buildOrderIndex(): void {
    if (this.orderIndex) return;

    this.orderIndex = new Map<string, CustomerOrderStats>();

    // Single pass through all orders: O(m)
    for (const order of this.mockData.orders) {
      const customerId = order.customerId;

      if (!this.orderIndex.has(customerId)) {
        this.orderIndex.set(customerId, { orders: [], totalSpent: 0 });
      }

      const stats = this.orderIndex.get(customerId)!;
      stats.orders.push(order);

      // Sum line item totals
      for (const item of order.lineItems) {
        stats.totalSpent += item.totalPrice;
      }
    }
  }

  private calculateSegment(
    createdAt: string,
    orderCount: number,
    totalSpent: number,
    recentOrders: RecentOrder[]
  ): 'new' | 'returning' | 'vip' | 'at-risk' {
    const daysSinceCreated = this.daysSince(createdAt);
    const daysSinceLastOrder = recentOrders.length > 0
      ? this.daysSince(recentOrders[0].createdAt)
      : 999;

    if (daysSinceCreated <= 30 && orderCount <= 1) {
      return 'new';
    } else if (totalSpent >= 1000 || orderCount >= 10) {
      return 'vip';
    } else if (daysSinceLastOrder >= 60) {
      return 'at-risk';
    } else {
      return 'returning';
    }
  }

  private calculateLtvTier(totalSpent: number): 'high' | 'medium' | 'low' {
    if (totalSpent >= 500) {
      return 'high';
    } else if (totalSpent >= 100) {
      return 'medium';
    } else {
      return 'low';
    }
  }

  private daysSince(dateString: string): number {
    const date = new Date(dateString);
    const now = new Date();
    return Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  }

  clearCache(): void {
    this.cachedCustomers = null;
    this.orderIndex = null;
  }
}
