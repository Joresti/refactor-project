import { Injectable } from '@angular/core';
import { MockDataService } from './mock-data.service';
import { ProductPerformance, CategorySales, LTVBucket } from '../models/analytics.model';
import { Order } from '../models/order.model';

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  constructor(private mockData: MockDataService) {}

  private filterOrdersByDate(daysBack?: number): Order[] {
    if (!daysBack) {
      return this.mockData.orders;
    }

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysBack);

    return this.mockData.orders.filter(order =>
      new Date(order.createdAt) >= cutoffDate
    );
  }

  getTotalRevenue(daysBack?: number, categoryIds?: Set<string>, productId?: string): number {
    let filteredOrders = this.filterOrdersByDate(daysBack);

    if (productId) {
      // Product filter takes precedence - filter to only this product's line items
      filteredOrders = filteredOrders.map(order => ({
        ...order,
        lineItems: order.lineItems.filter(item => item.productId === productId)
      })).filter(order => order.lineItems.length > 0);
    } else if (categoryIds && categoryIds.size > 0) {
      // Filter orders to only include line items from the selected categories
      filteredOrders = filteredOrders.map(order => ({
        ...order,
        lineItems: order.lineItems.filter(item => {
          const product = this.mockData.products.find(p => p.id === item.productId);
          return product && categoryIds.has(product.categoryId);
        })
      })).filter(order => order.lineItems.length > 0);
    }

    let total = 0;
    for (const order of filteredOrders) {
      if (productId || (categoryIds && categoryIds.size > 0)) {
        // Sum only the filtered line items
        for (const lineItem of order.lineItems) {
          total += lineItem.totalPrice;
        }
      } else {
        total += order.total;
      }
    }
    return Math.round(total * 100) / 100;
  }

  getTotalOrders(daysBack?: number, categoryIds?: Set<string>, productId?: string): number {
    let filteredOrders = this.filterOrdersByDate(daysBack);

    if (productId) {
      filteredOrders = filteredOrders.filter(order =>
        order.lineItems.some(item => item.productId === productId)
      );
    } else if (categoryIds && categoryIds.size > 0) {
      filteredOrders = filteredOrders.filter(order =>
        order.lineItems.some(item => {
          const product = this.mockData.products.find(p => p.id === item.productId);
          return product && categoryIds.has(product.categoryId);
        })
      );
    }

    return filteredOrders.length;
  }

  getUniqueCustomers(daysBack?: number, categoryIds?: Set<string>, productId?: string): number {
    let filteredOrders = this.filterOrdersByDate(daysBack);

    if (productId) {
      filteredOrders = filteredOrders.filter(order =>
        order.lineItems.some(item => item.productId === productId)
      );
    } else if (categoryIds && categoryIds.size > 0) {
      filteredOrders = filteredOrders.filter(order =>
        order.lineItems.some(item => {
          const product = this.mockData.products.find(p => p.id === item.productId);
          return product && categoryIds.has(product.categoryId);
        })
      );
    }

    const customerIds = new Set<string>();
    for (const order of filteredOrders) {
      customerIds.add(order.customerId);
    }
    return customerIds.size;
  }

  getAverageOrderValue(daysBack?: number, categoryIds?: Set<string>, productId?: string): number {
    const totalRevenue = this.getTotalRevenue(daysBack, categoryIds, productId);
    const totalOrders = this.getTotalOrders(daysBack, categoryIds, productId);
    if (totalOrders === 0) return 0;
    return Math.round((totalRevenue / totalOrders) * 100) / 100;
  }

  getTopProducts(limit: number = 10, daysBack?: number, categoryIds?: Set<string>): ProductPerformance[] {
    const filteredOrders = this.filterOrdersByDate(daysBack);
    const productPerformance: ProductPerformance[] = [];

    // Get products to iterate (filtered by categories if specified)
    let products = this.mockData.products;
    if (categoryIds && categoryIds.size > 0) {
      products = products.filter(p => categoryIds.has(p.categoryId));
    }

    // Iterate through each product
    for (const product of products) {
      let revenue = 0;
      let quantity = 0;

      // For each product, loop through all filtered orders and their line items
      for (const order of filteredOrders) {
        for (const lineItem of order.lineItems) {
          if (lineItem.productId === product.id) {
            revenue += lineItem.totalPrice;
            quantity += lineItem.quantity;
          }
        }
      }

      if (quantity > 0) {
        productPerformance.push({
          id: product.id,
          name: product.name,
          revenue: Math.round(revenue * 100) / 100,
          quantity
        });
      }
    }

    // Sort by revenue descending and return top N
    productPerformance.sort((a, b) => b.revenue - a.revenue);
    return productPerformance.slice(0, limit);
  }

  getSalesByCategory(daysBack?: number): CategorySales[] {
    const filteredOrders = this.filterOrdersByDate(daysBack);
    const categorySales: CategorySales[] = [];

    // Iterate through each category
    for (const category of this.mockData.categories) {
      let revenue = 0;

      // For each category, loop through all filtered orders and their line items
      for (const order of filteredOrders) {
        for (const lineItem of order.lineItems) {
          // Find the product to get its categoryId
          for (const product of this.mockData.products) {
            if (product.id === lineItem.productId && product.categoryId === category.id) {
              revenue += lineItem.totalPrice;
              break;
            }
          }
        }
      }

      categorySales.push({
        id: category.id,
        name: category.name,
        revenue: Math.round(revenue * 100) / 100
      });
    }

    // Sort by revenue descending
    categorySales.sort((a, b) => b.revenue - a.revenue);
    return categorySales;
  }

  getCustomerLTVDistribution(daysBack?: number, categoryIds?: Set<string>, productId?: string): LTVBucket[] {
    let filteredOrders = this.filterOrdersByDate(daysBack);

    if (productId) {
      // Product filter takes precedence - only count spend on this product
      filteredOrders = filteredOrders.map(order => ({
        ...order,
        lineItems: order.lineItems.filter(item => item.productId === productId)
      })).filter(order => order.lineItems.length > 0);
    } else if (categoryIds && categoryIds.size > 0) {
      // Only count spend on products in selected categories
      filteredOrders = filteredOrders.map(order => ({
        ...order,
        lineItems: order.lineItems.filter(item => {
          const product = this.mockData.products.find(p => p.id === item.productId);
          return product && categoryIds.has(product.categoryId);
        })
      })).filter(order => order.lineItems.length > 0);
    }

    const buckets: LTVBucket[] = [
      { range: '$0-50', count: 0, min: 0, max: 50 },
      { range: '$50-100', count: 0, min: 50, max: 100 },
      { range: '$100-200', count: 0, min: 100, max: 200 },
      { range: '$200-500', count: 0, min: 200, max: 500 },
      { range: '$500-1000', count: 0, min: 500, max: 1000 },
      { range: '$1000+', count: 0, min: 1000, max: Infinity }
    ];

    // Iterate through each customer
    for (const customer of this.mockData.customers) {
      let totalSpend = 0;

      // For each customer, loop through all filtered orders to find their orders
      for (const order of filteredOrders) {
        if (order.customerId === customer.id) {
          // Loop through line items to sum their total spend
          for (const lineItem of order.lineItems) {
            totalSpend += lineItem.totalPrice;
          }
        }
      }

      // Find the appropriate bucket
      for (const bucket of buckets) {
        if (totalSpend >= bucket.min && totalSpend < bucket.max) {
          bucket.count++;
          break;
        }
      }
    }

    return buckets;
  }

  // Helper method to calculate percentage change (mock data - using random seeded values)
  getRevenueChange(): number {
    return 12.3;
  }

  getOrdersChange(): number {
    return 8.1;
  }

  getCustomersChange(): number {
    return 15.2;
  }

  getAOVChange(): number {
    return -2.4;
  }

  // Order-related methods for Orders page
  getOrdersByStatus(daysBack?: number): Map<string, number> {
    const orders = this.filterOrdersByDate(daysBack);
    const statusCounts = new Map<string, number>();

    for (const order of orders) {
      statusCounts.set(order.status, (statusCounts.get(order.status) || 0) + 1);
    }

    return statusCounts;
  }

  getDailyOrderVolume(daysBack: number = 30): { date: string; count: number }[] {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - daysBack);
    cutoff.setHours(0, 0, 0, 0);

    const dailyCounts = new Map<string, number>();

    for (const order of this.mockData.orders) {
      const orderDate = new Date(order.createdAt);
      if (orderDate >= cutoff) {
        const dateKey = order.createdAt.split('T')[0];
        dailyCounts.set(dateKey, (dailyCounts.get(dateKey) || 0) + 1);
      }
    }

    // Fill in missing dates with 0
    const result: { date: string; count: number }[] = [];
    const current = new Date(cutoff);
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    while (current <= today) {
      const dateKey = current.toISOString().split('T')[0];
      result.push({
        date: dateKey,
        count: dailyCounts.get(dateKey) || 0
      });
      current.setDate(current.getDate() + 1);
    }

    return result;
  }

  getAllOrders(): Order[] {
    return this.mockData.orders;
  }
}
