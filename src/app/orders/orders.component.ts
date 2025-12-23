import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AnalyticsService } from '../core/services/analytics.service';
import { MockDataService } from '../core/services/mock-data.service';
import { Order } from '../core/models/order.model';
import { DataTableComponent, ColumnConfig } from '../shared/components/data-table/data-table.component';
import { NavBarComponent } from '../shared/components/nav-bar/nav-bar.component';
import { ActiveFiltersComponent, ActiveFilter } from '../shared/components/active-filters/active-filters.component';
import { DateRangeFilterComponent, DateRangeOption } from '../shared/components/date-range-filter/date-range-filter.component';
import { StatCardComponent } from '../shared/components/stat-card/stat-card.component';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent, NavBarComponent, ActiveFiltersComponent, DateRangeFilterComponent, StatCardComponent],
  templateUrl: './orders.component.html',
  styles: [`
    .rotate-90 {
      transform: rotate(90deg);
    }
    .rotate-180 {
      transform: rotate(180deg);
    }
  `]
})
export class OrdersComponent implements OnInit {
  // Make Math available in template
  Math = Math;

  // Date range filter
  dateRangeOptions: DateRangeOption[] = [
    { label: '7 Days', value: 7 },
    { label: '30 Days', value: 30 },
    { label: '90 Days', value: 90 },
    { label: 'All Time', value: 0 }
  ];
  selectedDaysBack: number = 30;

  // Status filter
  allStatuses: ('pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled')[] =
    ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
  selectedStatuses = signal<Set<string>>(new Set());

  // Search
  searchQuery = signal<string>('');

  // Computed active filters - only recalculates when dependencies change
  activeFilters = computed<ActiveFilter[]>(() => {
    const filters: ActiveFilter[] = [];

    for (const status of this.selectedStatuses()) {
      filters.push({
        id: `status:${status}`,
        label: status.charAt(0).toUpperCase() + status.slice(1),
        bgColor: 'bg-indigo-50',
        borderColor: 'border-indigo-200',
        textColor: 'text-indigo-700',
        buttonColor: 'text-indigo-400 hover:text-indigo-600'
      });
    }

    const query = this.searchQuery();
    if (query) {
      filters.push({
        id: 'search',
        label: `Search: "${query}"`,
        bgColor: 'bg-emerald-50',
        borderColor: 'border-emerald-200',
        textColor: 'text-emerald-700',
        buttonColor: 'text-emerald-400 hover:text-emerald-600'
      });
    }

    return filters;
  });

  // Computed hasActiveFilters - derived from signals
  hasActiveFilters = computed(() => {
    return this.selectedStatuses().size > 0 || !!this.searchQuery();
  });

  // Sorting
  sortColumn: string = 'createdAt';
  sortDirection: 'asc' | 'desc' = 'desc';

  // Pagination
  currentPage: number = 1;
  pageSize: number = 10;

  // Expansion
  expandedOrderId: string | null = null;

  // Data
  allOrders: Order[] = [];
  filteredOrders: Order[] = [];
  tableOrders: any[] = [];
  statusCounts: Map<string, number> = new Map();
  dailyVolume: { date: string; count: number }[] = [];

  // Table columns configuration
  orderColumns: ColumnConfig[] = [
    { key: 'orderNumber', label: 'Order #', type: 'text' },
    { key: 'customerName', label: 'Customer', type: 'avatar-name' },
    { key: 'itemCount', label: 'Items', type: 'number', align: 'center' },
    { key: 'total', label: 'Total', type: 'currency', align: 'right' },
    { key: 'status', label: 'Status', type: 'status' },
    { key: 'createdAt', label: 'Date', type: 'date', align: 'right' }
  ];

  // Summary stats
  totalRevenue: number = 0;
  averageOrderValue: number = 0;
  fulfillmentRate: number = 0;

  constructor(
    private analyticsService: AnalyticsService,
    private mockDataService: MockDataService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.allOrders = this.analyticsService.getAllOrders();
    this.statusCounts = this.analyticsService.getOrdersByStatus(this.selectedDaysBack || undefined);
    this.dailyVolume = this.analyticsService.getDailyOrderVolume(this.selectedDaysBack || 30);
    this.applyFilters();
    this.calculateSummaryStats();
  }

  applyFilters(): void {
    let orders = [...this.allOrders];

    // Apply date filter
    if (this.selectedDaysBack > 0) {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - this.selectedDaysBack);
      orders = orders.filter(o => new Date(o.createdAt) >= cutoff);
    }

    // Apply status filter
    const statuses = this.selectedStatuses();
    if (statuses.size > 0) {
      orders = orders.filter(o => statuses.has(o.status));
    }

    // Apply search filter
    const searchTerm = this.searchQuery();
    if (searchTerm.trim()) {
      const query = searchTerm.toLowerCase().trim();
      orders = orders.filter(o =>
        o.id.toLowerCase().includes(query) ||
        this.getCustomerName(o.customerId).toLowerCase().includes(query) ||
        o.lineItems.some(item => item.productName.toLowerCase().includes(query))
      );
    }

    // Apply sorting
    orders.sort((a, b) => {
      let aVal: any = a[this.sortColumn as keyof Order];
      let bVal: any = b[this.sortColumn as keyof Order];

      if (this.sortColumn === 'createdAt') {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      }

      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }

      if (this.sortDirection === 'asc') {
        return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      } else {
        return aVal > bVal ? -1 : aVal < bVal ? 1 : 0;
      }
    });

    this.filteredOrders = orders;
    this.currentPage = 1;

    // Transform orders for the data table
    this.tableOrders = this.filteredOrders.map(order => ({
      id: order.id,
      orderNumber: order.id,
      customerId: order.customerId,
      customerName: this.getCustomerName(order.customerId),
      customerEmail: this.getCustomerEmail(order.customerId),
      itemCount: order.lineItems.length,
      total: order.total,
      status: order.status,
      createdAt: order.createdAt,
      lineItems: order.lineItems
    }));
  }

  onTableSearchChange(query: string): void {
    this.searchQuery.set(query);
    this.applyFilters();
    this.calculateSummaryStats();
  }

  onTableSortChange(event: {column: string, direction: 'asc' | 'desc'}): void {
    this.sortColumn = event.column;
    this.sortDirection = event.direction;
    this.applyFilters();
  }

  calculateSummaryStats(): void {
    const orders = this.filteredOrders;
    this.totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
    this.averageOrderValue = orders.length > 0 ? this.totalRevenue / orders.length : 0;

    const deliveredCount = orders.filter(o => o.status === 'delivered').length;
    const cancelledCount = orders.filter(o => o.status === 'cancelled').length;
    const completedOrCancelled = deliveredCount + cancelledCount;
    this.fulfillmentRate = completedOrCancelled > 0 ? (deliveredCount / completedOrCancelled) * 100 : 100;
  }

  get paginatedOrders(): Order[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredOrders.slice(start, start + this.pageSize);
  }

  get totalPages(): number {
    return Math.ceil(this.filteredOrders.length / this.pageSize);
  }

  // Date range methods
  onDateRangeChange(days: string | number): void {
    this.selectedDaysBack = days as number;
    this.loadData();
  }

  // Status filter methods
  onStatusCardClick(status: string): void {
    this.selectedStatuses.update(current => {
      const next = new Set(current);
      if (next.has(status)) {
        next.delete(status);
      } else {
        next.add(status);
      }
      return next;
    });
    this.applyFilters();
    this.calculateSummaryStats();
  }

  removeStatusFilter(status: string): void {
    this.selectedStatuses.update(current => {
      const next = new Set(current);
      next.delete(status);
      return next;
    });
    this.applyFilters();
    this.calculateSummaryStats();
  }

  clearAllStatusFilters(): void {
    this.selectedStatuses.set(new Set());
    this.applyFilters();
    this.calculateSummaryStats();
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.applyFilters();
    this.calculateSummaryStats();
  }

  clearAllFilters(): void {
    this.selectedStatuses.set(new Set());
    this.searchQuery.set('');
    this.applyFilters();
    this.calculateSummaryStats();
  }

  getStatusCount(status: string): number {
    return this.statusCounts.get(status) || 0;
  }

  getStatusPercentage(status: string): number {
    const total = Array.from(this.statusCounts.values()).reduce((sum, c) => sum + c, 0);
    if (total === 0) return 0;
    return Math.round((this.getStatusCount(status) / total) * 100);
  }

  // Status card styling
  getStatusCardClass(status: string): string {
    const isSelected = this.selectedStatuses().has(status);
    const baseClass = isSelected ? 'ring-2 ring-offset-2' : '';

    switch (status) {
      case 'pending': return `bg-yellow-50 ${isSelected ? 'ring-yellow-400' : ''} ${baseClass}`;
      case 'processing': return `bg-blue-50 ${isSelected ? 'ring-blue-400' : ''} ${baseClass}`;
      case 'shipped': return `bg-purple-50 ${isSelected ? 'ring-purple-400' : ''} ${baseClass}`;
      case 'delivered': return `bg-green-50 ${isSelected ? 'ring-green-400' : ''} ${baseClass}`;
      case 'cancelled': return `bg-red-50 ${isSelected ? 'ring-red-400' : ''} ${baseClass}`;
      default: return 'bg-gray-50';
    }
  }

  getStatusTextClass(status: string): string {
    switch (status) {
      case 'pending': return 'text-yellow-700';
      case 'processing': return 'text-blue-700';
      case 'shipped': return 'text-purple-700';
      case 'delivered': return 'text-green-700';
      case 'cancelled': return 'text-red-700';
      default: return 'text-gray-700';
    }
  }

  getStatusCountClass(status: string): string {
    switch (status) {
      case 'pending': return 'text-yellow-900';
      case 'processing': return 'text-blue-900';
      case 'shipped': return 'text-purple-900';
      case 'delivered': return 'text-green-900';
      case 'cancelled': return 'text-red-900';
      default: return 'text-gray-900';
    }
  }

  getStatusIconBgClass(status: string): string {
    switch (status) {
      case 'pending': return 'bg-yellow-100';
      case 'processing': return 'bg-blue-100';
      case 'shipped': return 'bg-purple-100';
      case 'delivered': return 'bg-green-100';
      case 'cancelled': return 'bg-red-100';
      default: return 'bg-gray-100';
    }
  }

  getStatusPercentClass(status: string): string {
    switch (status) {
      case 'pending': return 'text-yellow-600';
      case 'processing': return 'text-blue-600';
      case 'shipped': return 'text-purple-600';
      case 'delivered': return 'text-green-600';
      case 'cancelled': return 'text-red-600';
      default: return 'text-gray-600';
    }
  }

  getStatusBarColorClass(status: string): string {
    switch (status) {
      case 'pending': return 'bg-yellow-500';
      case 'processing': return 'bg-blue-500';
      case 'shipped': return 'bg-purple-500';
      case 'delivered': return 'bg-green-500';
      case 'cancelled': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'shipped': return 'bg-purple-100 text-purple-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }

  getStatusTextColorClass(status: string): string {
    switch (status) {
      case 'pending': return 'text-yellow-600';
      case 'processing': return 'text-blue-600';
      case 'shipped': return 'text-purple-600';
      case 'delivered': return 'text-green-600';
      case 'cancelled': return 'text-red-600';
      default: return 'text-gray-600';
    }
  }

  // Search methods
  onSearchChange(): void {
    this.applyFilters();
    this.calculateSummaryStats();
  }

  // Sort methods
  onSort(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    this.applyFilters();
  }

  // Pagination methods
  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  getVisiblePages(): (number | string)[] {
    const pages: (number | string)[] = [];
    const total = this.totalPages;
    const current = this.currentPage;

    if (total <= 7) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else {
      pages.push(1);
      if (current > 3) pages.push('...');

      const start = Math.max(2, current - 1);
      const end = Math.min(total - 1, current + 1);

      for (let i = start; i <= end; i++) pages.push(i);

      if (current < total - 2) pages.push('...');
      pages.push(total);
    }

    return pages;
  }

  // Expansion methods
  toggleOrderExpansion(orderId: string): void {
    this.expandedOrderId = this.expandedOrderId === orderId ? null : orderId;
  }

  // Customer methods
  getCustomerName(customerId: string): string {
    const customer = this.mockDataService.customers.find(c => c.id === customerId);
    return customer ? customer.name : 'Unknown Customer';
  }

  getCustomerEmail(customerId: string): string {
    const customer = this.mockDataService.customers.find(c => c.id === customerId);
    return customer ? customer.email : '';
  }

  getCustomerInitials(customerId: string): string {
    const name = this.getCustomerName(customerId);
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  }

  // Date formatting
  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  formatDateTime(dateString: string): string {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  }

  // Chart methods
  getBarHeight(count: number): number {
    const maxCount = Math.max(...this.dailyVolume.map(d => d.count), 1);
    return (count / maxCount) * 160;
  }

  getStartDate(): string {
    if (this.dailyVolume.length === 0) return '';
    return this.formatDate(this.dailyVolume[0].date);
  }

  getEndDate(): string {
    if (this.dailyVolume.length === 0) return '';
    return this.formatDate(this.dailyVolume[this.dailyVolume.length - 1].date);
  }

  onRemoveFilter(filterId: string): void {
    if (filterId === 'search') {
      this.clearSearch();
    } else if (filterId.startsWith('status:')) {
      const status = filterId.split(':')[1];
      this.removeStatusFilter(status);
    }
  }

  getStatusIconPath(status: string): string {
    switch (status) {
      case 'pending': return 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z';
      case 'processing': return 'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15';
      case 'shipped': return 'M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0';
      case 'delivered': return 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z';
      case 'cancelled': return 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z';
      default: return '';
    }
  }

  getStatusBgColor(status: string): string {
    switch (status) {
      case 'pending': return 'bg-yellow-50';
      case 'processing': return 'bg-blue-50';
      case 'shipped': return 'bg-purple-50';
      case 'delivered': return 'bg-green-50';
      case 'cancelled': return 'bg-red-50';
      default: return 'bg-gray-50';
    }
  }

  getStatusRingClass(status: string): string {
    if (!this.selectedStatuses().has(status)) return '';
    switch (status) {
      case 'pending': return 'ring-2 ring-offset-2 ring-yellow-400';
      case 'processing': return 'ring-2 ring-offset-2 ring-blue-400';
      case 'shipped': return 'ring-2 ring-offset-2 ring-purple-400';
      case 'delivered': return 'ring-2 ring-offset-2 ring-green-400';
      case 'cancelled': return 'ring-2 ring-offset-2 ring-red-400';
      default: return '';
    }
  }

  getStatusIconColor(status: string): string {
    switch (status) {
      case 'pending': return 'text-yellow-600';
      case 'processing': return 'text-blue-600';
      case 'shipped': return 'text-purple-600';
      case 'delivered': return 'text-green-600';
      case 'cancelled': return 'text-red-600';
      default: return 'text-gray-600';
    }
  }

  capitalizeStatus(status: string): string {
    return status.charAt(0).toUpperCase() + status.slice(1);
  }

  formatCurrency(value: number): string {
    return '$' + value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
}
