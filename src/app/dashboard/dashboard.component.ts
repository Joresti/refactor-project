import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MockDataService } from '../core/services/mock-data.service';
import { AnalyticsService } from '../core/services/analytics.service';
import { Store } from '../core/models/store.model';
import { ProductPerformance, CategorySales, LTVBucket } from '../core/models/analytics.model';
import { DataTableComponent, ColumnConfig } from '../shared/components/data-table/data-table.component';
import { NavBarComponent } from '../shared/components/nav-bar/nav-bar.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, DataTableComponent, NavBarComponent],
  templateUrl: './dashboard.component.html',
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class DashboardComponent implements OnInit {
  // Loading states
  isLoading = true;
  isLoadingProducts = true;
  isLoadingCategories = true;
  isLoadingLTV = true;

  // Store data
  store!: Store;

  // Date range filter
  dateRanges = [
    { label: '7 Days', value: '7d' as const },
    { label: '30 Days', value: '30d' as const },
    { label: '90 Days', value: '90d' as const },
    { label: 'All Time', value: 'all' as const }
  ];
  selectedRange: '7d' | '30d' | '90d' | 'all' = '30d';

  // Sort state for products table
  sortColumn: 'revenue' | 'quantity' = 'revenue';
  sortDirection: 'asc' | 'desc' = 'desc';

  // Category filter (multi-select)
  selectedCategories: Set<string> = new Set();

  // Product filter
  selectedProductId: string | null = null;

  // KPI data
  totalRevenue = 0;
  totalOrders = 0;
  uniqueCustomers = 0;
  averageOrderValue = 0;
  revenueChange: number | null = null;
  ordersChange: number | null = null;
  customersChange: number | null = null;
  aovChange: number | null = null;

  // Analytics data
  topProducts: ProductPerformance[] = [];
  salesByCategory: CategorySales[] = [];
  ltvDistribution: LTVBucket[] = [];

  // Computed values for charts
  maxCategoryRevenue = 0;
  totalCategoryRevenue = 0;
  maxLTVCount = 0;

  // Product table columns configuration
  productColumns: ColumnConfig[] = [
    { key: 'rank', label: '#', type: 'number', width: '50px', sortable: false },
    { key: 'name', label: 'Product', type: 'text' },
    { key: 'revenue', label: 'Revenue', type: 'currency', align: 'right' },
    { key: 'quantity', label: 'Units', type: 'number', align: 'right' }
  ];

  // Products with rank for table
  rankedProducts: any[] = [];

  constructor(
    private mockData: MockDataService,
    private analytics: AnalyticsService
  ) {}

  ngOnInit(): void {
    this.store = this.mockData.store;
    this.loadAllData();
  }

  private getDaysBack(): number | undefined {
    switch (this.selectedRange) {
      case '7d': return 7;
      case '30d': return 30;
      case '90d': return 90;
      case 'all': return undefined;
    }
  }

  onDateRangeChange(range: '7d' | '30d' | '90d' | 'all'): void {
    this.selectedRange = range;
    this.isLoading = true;
    this.isLoadingProducts = true;
    this.isLoadingCategories = true;
    this.isLoadingLTV = true;
    this.loadAllData();
  }

  onSort(column: 'revenue' | 'quantity'): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'desc';
    }
    this.sortProducts();
  }

  onProductTableSort(event: {column: string, direction: 'asc' | 'desc'}): void {
    if (event.column === 'revenue' || event.column === 'quantity') {
      this.sortColumn = event.column;
      this.sortDirection = event.direction;
      this.sortProducts();
    }
  }

  onProductTableRowClick(product: any): void {
    this.onProductClick(product.id);
  }

  sortProducts(): void {
    this.topProducts = [...this.topProducts].sort((a, b) => {
      const multiplier = this.sortDirection === 'asc' ? 1 : -1;
      return (a[this.sortColumn] - b[this.sortColumn]) * multiplier;
    });
    // Create ranked products for the table
    this.rankedProducts = this.topProducts.map((product, index) => ({
      ...product,
      rank: index + 1
    }));
  }

  loadAllData(): void {
    const daysBack = this.getDaysBack();
    const categoryIds = this.selectedCategories.size > 0 ? this.selectedCategories : undefined;
    const productId = this.selectedProductId || undefined;

    // Load KPIs first (fast) - product filter takes precedence
    this.totalRevenue = this.analytics.getTotalRevenue(daysBack, categoryIds, productId);
    this.totalOrders = this.analytics.getTotalOrders(daysBack, categoryIds, productId);
    this.uniqueCustomers = this.analytics.getUniqueCustomers(daysBack, categoryIds, productId);
    this.averageOrderValue = this.analytics.getAverageOrderValue(daysBack, categoryIds, productId);

    // Load change percentages
    this.revenueChange = this.analytics.getRevenueChange();
    this.ordersChange = this.analytics.getOrdersChange();
    this.customersChange = this.analytics.getCustomersChange();
    this.aovChange = this.analytics.getAOVChange();

    this.isLoading = false;

    // Load products (may take 1-2 seconds due to O(n*m) complexity)
    // Note: Products table does NOT filter by productId (would only show 1 product)
    // But DOES filter by categories
    setTimeout(() => {
      this.topProducts = this.analytics.getTopProducts(10, daysBack, categoryIds);
      this.sortProducts();
      this.isLoadingProducts = false;
    }, 100);

    // Load categories (always show all categories so user can click different ones)
    setTimeout(() => {
      this.salesByCategory = this.analytics.getSalesByCategory(daysBack);
      this.maxCategoryRevenue = Math.max(...this.salesByCategory.map(c => c.revenue), 0);
      this.totalCategoryRevenue = this.salesByCategory.reduce((sum, c) => sum + c.revenue, 0);
      this.isLoadingCategories = false;
    }, 200);

    // Load LTV distribution (may take 1-2 seconds) - product filter takes precedence
    setTimeout(() => {
      this.ltvDistribution = this.analytics.getCustomerLTVDistribution(daysBack, categoryIds, productId);
      this.maxLTVCount = Math.max(...this.ltvDistribution.map(b => b.count), 0);
      this.isLoadingLTV = false;
    }, 300);
  }

  getTotalLTVCustomers(): number {
    return this.ltvDistribution.reduce((sum, bucket) => sum + bucket.count, 0);
  }

  getLTVBarColor(index: number): string {
    const colors = [
      'bg-indigo-200',
      'bg-indigo-300',
      'bg-indigo-400',
      'bg-indigo-500',
      'bg-indigo-600',
      'bg-indigo-700'
    ];
    return colors[index] || 'bg-indigo-400';
  }

  onCategoryClick(categoryId: string): void {
    if (this.selectedCategories.has(categoryId)) {
      this.selectedCategories.delete(categoryId);
    } else {
      this.selectedCategories.add(categoryId);
    }
    // Trigger change detection by creating a new Set
    this.selectedCategories = new Set(this.selectedCategories);
    this.isLoading = true;
    this.isLoadingProducts = true;
    this.isLoadingLTV = true;
    this.loadAllData();
  }

  removeCategoryFilter(categoryId: string): void {
    this.selectedCategories.delete(categoryId);
    this.selectedCategories = new Set(this.selectedCategories);
    this.isLoading = true;
    this.isLoadingProducts = true;
    this.isLoadingLTV = true;
    this.loadAllData();
  }

  clearAllCategoryFilters(): void {
    this.selectedCategories.clear();
    this.selectedCategories = new Set(this.selectedCategories);
    this.isLoading = true;
    this.isLoadingProducts = true;
    this.isLoadingLTV = true;
    this.loadAllData();
  }

  getCategoryName(categoryId: string): string {
    const category = this.mockData.categories.find(c => c.id === categoryId);
    return category?.name || 'Unknown';
  }

  getCategoryBarClass(category: CategorySales, index: number): string {
    const productCategoryId = this.getSelectedProductCategoryId();

    // If a product is selected, highlight its category with emerald
    if (productCategoryId) {
      if (category.id === productCategoryId) {
        return 'bg-emerald-500 ring-2 ring-emerald-300 ring-offset-1';
      }
      return 'bg-indigo-200';
    }

    if (this.selectedCategories.size === 0) {
      // No filter active - use normal gradient colors
      if (index === 0) return 'bg-indigo-600';
      if (index === 1) return 'bg-indigo-500';
      if (index === 2) return 'bg-indigo-400';
      return 'bg-indigo-300';
    }
    // Category filter active - highlight selected, fade others
    if (this.selectedCategories.has(category.id)) {
      return 'bg-indigo-600 ring-2 ring-indigo-400 ring-offset-1';
    }
    return 'bg-indigo-200';
  }

  onProductClick(productId: string): void {
    if (this.selectedProductId === productId) {
      this.selectedProductId = null;
    } else {
      this.selectedProductId = productId;
    }
    this.isLoading = true;
    this.isLoadingLTV = true;
    this.loadAllData();
  }

  clearProductFilter(): void {
    this.selectedProductId = null;
    this.isLoading = true;
    this.isLoadingLTV = true;
    this.loadAllData();
  }

  getSelectedProductName(): string {
    if (!this.selectedProductId) return '';
    const product = this.mockData.products.find(p => p.id === this.selectedProductId);
    return product?.name || 'Unknown';
  }

  getSelectedProductCategoryId(): string | null {
    if (!this.selectedProductId) return null;
    const product = this.mockData.products.find(p => p.id === this.selectedProductId);
    return product?.categoryId || null;
  }

  clearAllFilters(): void {
    this.selectedCategories.clear();
    this.selectedCategories = new Set(this.selectedCategories);
    this.selectedProductId = null;
    this.isLoading = true;
    this.isLoadingProducts = true;
    this.isLoadingLTV = true;
    this.loadAllData();
  }

  hasActiveFilters(): boolean {
    return this.selectedCategories.size > 0 || this.selectedProductId !== null;
  }
}
