import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MockDataService } from '../core/services/mock-data.service';
import { AnalyticsService } from '../core/services/analytics.service';
import { DataTableComponent, ColumnConfig, BulkAction } from '../shared/components/data-table/data-table.component';

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
  avgOrderValue: number;
  segment: 'new' | 'returning' | 'vip' | 'at-risk';
  ltvTier: 'high' | 'medium' | 'low';
  recentOrders: any[];
}

@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DataTableComponent],
  template: `
<!-- Navigation Bar -->
<nav class="bg-white border-b border-gray-200 sticky top-0 z-50">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="flex justify-between h-16">
      <div class="flex items-center">
        <span class="text-xl font-bold text-gray-900">MerchantHub</span>
        <div class="ml-10 flex items-center space-x-4">
          <a routerLink="/dashboard"
             class="px-3 py-2 rounded-md text-sm font-medium text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors">
            Dashboard
          </a>
          <a routerLink="/orders"
             class="px-3 py-2 rounded-md text-sm font-medium text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors">
            Orders
          </a>
          <a routerLink="/customers"
             class="px-3 py-2 rounded-md text-sm font-medium text-indigo-600 bg-indigo-50">
            Customers
          </a>
        </div>
      </div>
    </div>
  </div>
</nav>

<div class="min-h-screen bg-gray-50 py-8">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <!-- Page Header -->
    <div class="mb-8">
      <h1 class="text-3xl font-bold text-gray-900">Customers</h1>
      <p class="mt-2 text-gray-600">View and manage your customer base</p>
    </div>

    <!-- Date Range Filter -->
    <div class="mb-6 bg-white rounded-lg shadow p-4">
      <div class="flex items-center gap-4 flex-wrap">
        <span class="text-sm font-medium text-gray-700">Time Period:</span>
        <div class="flex gap-2">
          @for (range of dateRanges; track range.value) {
            <button
              (click)="onDateRangeChange(range.value)"
              [class]="selectedRange === range.value ? 'bg-indigo-600 text-white' : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'"
              class="px-4 py-2 rounded-lg text-sm font-medium transition-all">
              {{ range.label }}
            </button>
          }
        </div>
      </div>
    </div>

    <!-- KPI Cards -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
      <!-- Total Customers -->
      <div class="bg-white rounded-lg shadow p-6">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-500">Total Customers</p>
            <p class="text-2xl font-bold text-gray-900">{{ totalCustomers.toLocaleString() }}</p>
          </div>
          <div class="p-3 bg-indigo-100 rounded-full">
            <svg class="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/>
            </svg>
          </div>
        </div>
      </div>

      <!-- New Customers -->
      <div class="bg-white rounded-lg shadow p-6">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-500">New Customers</p>
            <p class="text-2xl font-bold text-blue-600">{{ newCustomers.toLocaleString() }}</p>
          </div>
          <div class="p-3 bg-blue-100 rounded-full">
            <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/>
            </svg>
          </div>
        </div>
      </div>

      <!-- VIP Customers -->
      <div class="bg-white rounded-lg shadow p-6">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-500">VIP Customers</p>
            <p class="text-2xl font-bold text-purple-600">{{ vipCustomers.toLocaleString() }}</p>
          </div>
          <div class="p-3 bg-purple-100 rounded-full">
            <svg class="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"/>
            </svg>
          </div>
        </div>
      </div>

      <!-- At-Risk Customers -->
      <div class="bg-white rounded-lg shadow p-6">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-500">At-Risk Customers</p>
            <p class="text-2xl font-bold text-red-600">{{ atRiskCustomers.toLocaleString() }}</p>
          </div>
          <div class="p-3 bg-red-100 rounded-full">
            <svg class="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
            </svg>
          </div>
        </div>
      </div>
    </div>

    <!-- Segment Filters -->
    @if (selectedSegments.size > 0) {
      <div class="mb-6 flex items-center gap-4 flex-wrap">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="text-sm text-gray-500">Segment:</span>
          @for (segment of selectedSegments; track segment) {
            <div class="bg-indigo-50 border border-indigo-200 rounded-full px-3 py-1 flex items-center gap-2">
              <span class="text-sm text-indigo-700 font-medium capitalize">{{ segment }}</span>
              <button
                (click)="onSegmentClick(segment)"
                class="text-indigo-400 hover:text-indigo-600 transition-colors">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                </svg>
              </button>
            </div>
          }
          @if (selectedSegments.size >= 1) {
            <button
              (click)="clearSegmentFilters()"
              class="text-sm text-gray-500 hover:text-gray-700 underline">
              Clear All
            </button>
          }
        </div>
      </div>
    }

    <!-- Segment Filter Buttons -->
    <div class="mb-6 flex gap-2 flex-wrap">
      <button
        (click)="onSegmentClick('new')"
        [class]="selectedSegments.has('new') ? 'ring-2 ring-blue-400 ring-offset-2' : ''"
        class="px-4 py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-100 transition-all">
        <span class="mr-1">New</span>
        <span class="bg-blue-200 text-blue-800 px-2 py-0.5 rounded-full text-xs">{{ getSegmentCount('new') }}</span>
      </button>
      <button
        (click)="onSegmentClick('returning')"
        [class]="selectedSegments.has('returning') ? 'ring-2 ring-emerald-400 ring-offset-2' : ''"
        class="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg text-sm font-medium hover:bg-emerald-100 transition-all">
        <span class="mr-1">Returning</span>
        <span class="bg-emerald-200 text-emerald-800 px-2 py-0.5 rounded-full text-xs">{{ getSegmentCount('returning') }}</span>
      </button>
      <button
        (click)="onSegmentClick('vip')"
        [class]="selectedSegments.has('vip') ? 'ring-2 ring-purple-400 ring-offset-2' : ''"
        class="px-4 py-2 bg-purple-50 text-purple-700 rounded-lg text-sm font-medium hover:bg-purple-100 transition-all">
        <span class="mr-1">VIP</span>
        <span class="bg-purple-200 text-purple-800 px-2 py-0.5 rounded-full text-xs">{{ getSegmentCount('vip') }}</span>
      </button>
      <button
        (click)="onSegmentClick('at-risk')"
        [class]="selectedSegments.has('at-risk') ? 'ring-2 ring-red-400 ring-offset-2' : ''"
        class="px-4 py-2 bg-red-50 text-red-700 rounded-lg text-sm font-medium hover:bg-red-100 transition-all">
        <span class="mr-1">At-Risk</span>
        <span class="bg-red-200 text-red-800 px-2 py-0.5 rounded-full text-xs">{{ getSegmentCount('at-risk') }}</span>
      </button>
    </div>

    <!-- Customers Table -->
    <div class="mb-8">
      <app-data-table
        tableId="customers"
        [columns]="customerColumns"
        [data]="filteredCustomers"
        [loading]="isLoading"
        [sortable]="true"
        [initialSortColumn]="'totalSpent'"
        [initialSortDirection]="'desc'"
        [searchable]="true"
        [searchPlaceholder]="'Search customers...'"
        [searchFields]="['name', 'email']"
        [selectable]="true"
        [selectionMode]="'multi'"
        [expandable]="true"
        [expansionMode]="'panel'"
        [rowClickable]="true"
        [rowClickAction]="'expand'"
        [showAvatar]="true"
        [avatarField]="'name'"
        [avatarColorField]="'segment'"
        [secondaryTextField]="'email'"
        [statusField]="'segment'"
        [statusType]="'customer-segment'"
        [showBulkActions]="true"
        [bulkActions]="bulkActions"
        [paginated]="true"
        [pageSize]="20"
        (selectionChange)="onSelectionChange($event)"
        (bulkAction)="onBulkAction($event)"
        emptyMessage="No customers found"
      />
    </div>

    <!-- Charts Row -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      <!-- Customers by Segment -->
      <div class="bg-white rounded-lg shadow p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">Customers by Segment</h3>
        <div class="space-y-4">
          @for (segment of segmentData; track segment.name) {
            <div>
              <div class="flex items-center justify-between mb-1">
                <span class="text-sm font-medium text-gray-700">{{ segment.name }}</span>
                <span class="text-sm text-gray-500">{{ segment.count }} ({{ segment.percentage }}%)</span>
              </div>
              <div class="w-full bg-gray-200 rounded-full h-3">
                <div
                  class="h-3 rounded-full transition-all duration-500"
                  [class]="segment.color"
                  [style.width.%]="segment.percentage">
                </div>
              </div>
            </div>
          }
        </div>
      </div>

      <!-- New Customers Over Time -->
      <div class="bg-white rounded-lg shadow p-6">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">New Customers Over Time</h3>
        <div class="h-48 flex items-end gap-1">
          @for (day of newCustomersOverTime; track day.date; let i = $index) {
            @if (i % Math.ceil(newCustomersOverTime.length / 30) === 0) {
              <div class="flex-1 flex flex-col items-center group relative">
                <div
                  class="w-full bg-indigo-500 rounded-t transition-all hover:bg-indigo-600"
                  [style.height.px]="getBarHeight(day.count)">
                </div>
                <div class="absolute bottom-full mb-2 hidden group-hover:block bg-gray-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap z-10">
                  {{ day.date }}: {{ day.count }} customers
                </div>
              </div>
            }
          }
        </div>
        <div class="flex justify-between mt-2 text-xs text-gray-500">
          @if (newCustomersOverTime.length > 0) {
            <span>{{ newCustomersOverTime[0].date }}</span>
            <span>{{ newCustomersOverTime[newCustomersOverTime.length - 1].date }}</span>
          }
        </div>
      </div>
    </div>

    <!-- LTV Distribution -->
    <div class="bg-white rounded-lg shadow p-6">
      <h3 class="text-lg font-semibold text-gray-900 mb-4">Customer Lifetime Value Distribution</h3>
      <div class="grid grid-cols-3 gap-4">
        <div class="text-center p-4 bg-emerald-50 rounded-lg">
          <div class="text-3xl font-bold text-emerald-600">{{ highLtvCount }}</div>
          <div class="text-sm text-gray-600">High LTV</div>
          <div class="text-xs text-gray-500">$500+</div>
        </div>
        <div class="text-center p-4 bg-amber-50 rounded-lg">
          <div class="text-3xl font-bold text-amber-600">{{ mediumLtvCount }}</div>
          <div class="text-sm text-gray-600">Medium LTV</div>
          <div class="text-xs text-gray-500">$100 - $499</div>
        </div>
        <div class="text-center p-4 bg-gray-50 rounded-lg">
          <div class="text-3xl font-bold text-gray-600">{{ lowLtvCount }}</div>
          <div class="text-sm text-gray-600">Low LTV</div>
          <div class="text-xs text-gray-500">Under $100</div>
        </div>
      </div>
    </div>
  </div>
</div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class CustomersComponent implements OnInit {
  Math = Math;

  // Date range filter
  dateRanges = [
    { label: '7 Days', value: '7d' as const },
    { label: '30 Days', value: '30d' as const },
    { label: '90 Days', value: '90d' as const },
    { label: 'All Time', value: 'all' as const }
  ];
  selectedRange: '7d' | '30d' | '90d' | 'all' = '30d';

  // Segment filter
  selectedSegments: Set<string> = new Set();

  // Loading state
  isLoading = true;

  // Data
  customers: CustomerRow[] = [];
  filteredCustomers: CustomerRow[] = [];

  // KPIs
  totalCustomers = 0;
  newCustomers = 0;
  vipCustomers = 0;
  atRiskCustomers = 0;

  // LTV counts
  highLtvCount = 0;
  mediumLtvCount = 0;
  lowLtvCount = 0;

  // Table columns configuration
  customerColumns: ColumnConfig[] = [
    { key: 'name', label: 'Customer', type: 'avatar-name' },
    { key: 'orderCount', label: 'Orders', type: 'number', align: 'center' },
    { key: 'totalSpent', label: 'Spent', type: 'currency', align: 'right' },
    { key: 'segment', label: 'Segment', type: 'status' }
  ];

  // Bulk actions
  bulkActions: BulkAction[] = [
    { id: 'export', label: 'Export Selected', icon: '', variant: 'secondary' },
    { id: 'email', label: 'Email Selected', icon: '', variant: 'primary' }
  ];

  selectedCustomers: CustomerRow[] = [];

  // Chart data
  segmentData: { name: string; count: number; percentage: number; color: string }[] = [];
  newCustomersOverTime: { date: string; count: number }[] = [];

  constructor(
    private mockData: MockDataService,
    private analytics: AnalyticsService
  ) {}

  ngOnInit(): void {
    this.loadCustomerData();
  }

  loadCustomerData(): void {
    this.isLoading = true;

    // Build customer rows with computed fields
    // Uses inefficient nested loops similar to other analytics methods
    this.customers = this.mockData.customers.map(customer => {
      // For each customer, scan all orders to compute stats
      let orderCount = 0;
      let totalSpent = 0;
      const recentOrders: any[] = [];

      this.mockData.orders.forEach(order => {
        if (order.customerId === customer.id) {
          orderCount++;
          order.lineItems.forEach(item => {
            totalSpent += item.totalPrice;
          });
          recentOrders.push({
            id: order.id,
            orderNumber: order.id,
            total: order.total,
            status: order.status,
            createdAt: order.createdAt
          });
        }
      });

      // Sort recent orders
      recentOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      // Calculate segment
      const daysSinceCreated = this.daysSince(customer.createdAt);
      const daysSinceLastOrder = recentOrders.length > 0 ? this.daysSince(recentOrders[0].createdAt) : 999;

      let segment: 'new' | 'returning' | 'vip' | 'at-risk';
      if (daysSinceCreated <= 30 && orderCount <= 1) {
        segment = 'new';
      } else if (totalSpent >= 1000 || orderCount >= 10) {
        segment = 'vip';
      } else if (daysSinceLastOrder >= 60) {
        segment = 'at-risk';
      } else {
        segment = 'returning';
      }

      // Calculate LTV tier
      let ltvTier: 'high' | 'medium' | 'low';
      if (totalSpent >= 500) {
        ltvTier = 'high';
      } else if (totalSpent >= 100) {
        ltvTier = 'medium';
      } else {
        ltvTier = 'low';
      }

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
        recentOrders: recentOrders.slice(0, 5)
      };
    });

    this.filterCustomers();
    this.calculateKPIs();
    this.calculateLTVCounts();
    this.setupCharts();
    this.isLoading = false;
  }

  filterCustomers(): void {
    let filtered = [...this.customers];

    // Date range filter
    if (this.selectedRange !== 'all') {
      const days = this.getDaysFromRange(this.selectedRange);
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - days);
      filtered = filtered.filter(c => new Date(c.createdAt) >= cutoff);
    }

    // Segment filter
    if (this.selectedSegments.size > 0) {
      filtered = filtered.filter(c => this.selectedSegments.has(c.segment));
    }

    this.filteredCustomers = filtered;
  }

  calculateKPIs(): void {
    this.totalCustomers = this.filteredCustomers.length;
    this.newCustomers = this.filteredCustomers.filter(c => c.segment === 'new').length;
    this.vipCustomers = this.filteredCustomers.filter(c => c.segment === 'vip').length;
    this.atRiskCustomers = this.filteredCustomers.filter(c => c.segment === 'at-risk').length;
  }

  calculateLTVCounts(): void {
    this.highLtvCount = this.filteredCustomers.filter(c => c.ltvTier === 'high').length;
    this.mediumLtvCount = this.filteredCustomers.filter(c => c.ltvTier === 'medium').length;
    this.lowLtvCount = this.filteredCustomers.filter(c => c.ltvTier === 'low').length;
  }

  getSegmentCount(segment: string): number {
    return this.customers.filter(c => c.segment === segment).length;
  }

  // Event handlers
  onDateRangeChange(range: string): void {
    this.selectedRange = range as any;
    this.filterCustomers();
    this.calculateKPIs();
    this.calculateLTVCounts();
    this.setupCharts();
  }

  onSegmentClick(segment: string): void {
    if (this.selectedSegments.has(segment)) {
      this.selectedSegments.delete(segment);
    } else {
      this.selectedSegments.add(segment);
    }
    this.selectedSegments = new Set(this.selectedSegments);
    this.filterCustomers();
    this.calculateKPIs();
    this.calculateLTVCounts();
  }

  clearSegmentFilters(): void {
    this.selectedSegments.clear();
    this.selectedSegments = new Set(this.selectedSegments);
    this.filterCustomers();
    this.calculateKPIs();
    this.calculateLTVCounts();
  }

  onSelectionChange(selected: CustomerRow[]): void {
    this.selectedCustomers = selected;
  }

  onBulkAction(event: { actionId: string; selectedItems: any[] }): void {
    // These don't actually do anything, just for UI demo
    console.log('Bulk action:', event.actionId, event.selectedItems);
    alert(`${event.actionId} action triggered for ${event.selectedItems.length} customers`);
  }

  // Helpers
  getDaysFromRange(range: string): number {
    switch (range) {
      case '7d': return 7;
      case '30d': return 30;
      case '90d': return 90;
      default: return 365;
    }
  }

  daysSince(dateString: string): number {
    const date = new Date(dateString);
    const now = new Date();
    return Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  }

  setupCharts(): void {
    // Segment distribution
    const segmentCounts = {
      new: this.customers.filter(c => c.segment === 'new').length,
      returning: this.customers.filter(c => c.segment === 'returning').length,
      vip: this.customers.filter(c => c.segment === 'vip').length,
      'at-risk': this.customers.filter(c => c.segment === 'at-risk').length
    };

    const total = this.customers.length;

    this.segmentData = [
      { name: 'New', count: segmentCounts.new, percentage: total > 0 ? Math.round((segmentCounts.new / total) * 100) : 0, color: 'bg-blue-500' },
      { name: 'Returning', count: segmentCounts.returning, percentage: total > 0 ? Math.round((segmentCounts.returning / total) * 100) : 0, color: 'bg-emerald-500' },
      { name: 'VIP', count: segmentCounts.vip, percentage: total > 0 ? Math.round((segmentCounts.vip / total) * 100) : 0, color: 'bg-purple-500' },
      { name: 'At-Risk', count: segmentCounts['at-risk'], percentage: total > 0 ? Math.round((segmentCounts['at-risk'] / total) * 100) : 0, color: 'bg-red-500' }
    ];

    // New customers over time
    const days = this.getDaysFromRange(this.selectedRange);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);

    const dailyCounts = new Map<string, number>();
    this.customers.forEach(customer => {
      const createdDate = new Date(customer.createdAt);
      if (createdDate >= cutoff) {
        const dateKey = createdDate.toISOString().split('T')[0];
        dailyCounts.set(dateKey, (dailyCounts.get(dateKey) || 0) + 1);
      }
    });

    // Fill in missing dates
    const result: { date: string; count: number }[] = [];
    const current = new Date(cutoff);
    const now = new Date();
    while (current <= now) {
      const dateKey = current.toISOString().split('T')[0];
      result.push({
        date: dateKey,
        count: dailyCounts.get(dateKey) || 0
      });
      current.setDate(current.getDate() + 1);
    }

    this.newCustomersOverTime = result;
  }

  getBarHeight(count: number): number {
    const maxCount = Math.max(...this.newCustomersOverTime.map(d => d.count), 1);
    return (count / maxCount) * 160;
  }
}
