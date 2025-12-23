import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MockDataService } from '../core/services/mock-data.service';
import { AnalyticsService } from '../core/services/analytics.service';
import { Store } from '../core/models/store.model';
import { ProductPerformance, CategorySales, LTVBucket } from '../core/models/analytics.model';
import { DataTableComponent, ColumnConfig } from '../shared/components/data-table/data-table.component';
import { NavBarComponent } from '../shared/components/nav-bar/nav-bar.component';
import { ActiveFiltersComponent, ActiveFilter } from '../shared/components/active-filters/active-filters.component';
import { DateRangeFilterComponent, DateRangeOption } from '../shared/components/date-range-filter/date-range-filter.component';
import { StatCardComponent } from '../shared/components/stat-card/stat-card.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, DataTableComponent, NavBarComponent, ActiveFiltersComponent, DateRangeFilterComponent, StatCardComponent],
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
  dateRanges: DateRangeOption[] = [
    { label: '7 Days', value: '7d' },
    { label: '30 Days', value: '30d' },
    { label: '90 Days', value: '90d' },
    { label: 'All Time', value: 'all' }
  ];
  selectedRange: '7d' | '30d' | '90d' | 'all' = '30d';

  // Sort state for products table
  sortColumn: 'revenue' | 'quantity' = 'revenue';
  sortDirection: 'asc' | 'desc' = 'desc';

  // Category filter (multi-select)
  selectedCategories = signal<Set<string>>(new Set());

  // Product filter
  selectedProductId = signal<string | null>(null);

  // Computed active filters - only recalculates when dependencies change
  activeFilters = computed<ActiveFilter[]>(() => {
    const filters: ActiveFilter[] = [];

    // Add category filters
    for (const categoryId of this.selectedCategories()) {
      filters.push({
        id: `category:${categoryId}`,
        label: this.getCategoryName(categoryId),
        bgColor: 'bg-indigo-50',
        borderColor: 'border-indigo-200',
        textColor: 'text-indigo-700',
        buttonColor: 'text-indigo-400 hover:text-indigo-600'
      });
    }

    // Add product filter
    const productId = this.selectedProductId();
    if (productId) {
      filters.push({
        id: `product:${productId}`,
        label: this.getSelectedProductName(),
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
    return this.selectedCategories().size > 0 || this.selectedProductId() !== null;
  });

  // KPI data as signals
  totalRevenue = signal(0);
  totalOrders = signal(0);
  uniqueCustomers = signal(0);
  averageOrderValue = signal(0);
  revenueChange = signal<number | null>(null);
  ordersChange = signal<number | null>(null);
  customersChange = signal<number | null>(null);
  aovChange = signal<number | null>(null);

  // Computed formatted KPI values
  formattedRevenue = computed(() => this.formatCurrencyValue(this.totalRevenue()));
  formattedOrders = computed(() => this.formatNumberValue(this.totalOrders()));
  formattedCustomers = computed(() => this.formatNumberValue(this.uniqueCustomers()));
  formattedAOV = computed(() => this.formatCurrencyValue(this.averageOrderValue()));

  // Analytics data as signals
  topProducts = signal<ProductPerformance[]>([]);
  salesByCategory = signal<CategorySales[]>([]);
  ltvDistribution = signal<LTVBucket[]>([]);

  // Computed: selected product's category ID
  selectedProductCategoryId = computed(() => {
    const productId = this.selectedProductId();
    if (!productId) return null;
    const product = this.mockData.products.find(p => p.id === productId);
    return product?.categoryId || null;
  });

  // Computed: total LTV customers
  totalLTVCustomers = computed(() => {
    return this.ltvDistribution().reduce((sum, bucket) => sum + bucket.count, 0);
  });

  // Computed values for charts
  maxCategoryRevenue = computed(() => Math.max(...this.salesByCategory().map(c => c.revenue), 0));
  totalCategoryRevenue = computed(() => this.salesByCategory().reduce((sum, c) => sum + c.revenue, 0));
  maxLTVCount = computed(() => Math.max(...this.ltvDistribution().map(b => b.count), 0));

  // Static LTV bar colors
  readonly ltvBarColors = [
    'bg-indigo-200',
    'bg-indigo-300',
    'bg-indigo-400',
    'bg-indigo-500',
    'bg-indigo-600',
    'bg-indigo-700'
  ];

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

  onDateRangeChange(range: string | number): void {
    this.selectedRange = range as '7d' | '30d' | '90d' | 'all';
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
    const sorted = [...this.topProducts()].sort((a, b) => {
      const multiplier = this.sortDirection === 'asc' ? 1 : -1;
      return (a[this.sortColumn] - b[this.sortColumn]) * multiplier;
    });
    this.topProducts.set(sorted);
    // Create ranked products for the table
    this.rankedProducts = sorted.map((product, index) => ({
      ...product,
      rank: index + 1
    }));
  }

  loadAllData(): void {
    const daysBack = this.getDaysBack();
    const categories = this.selectedCategories();
    const categoryIds = categories.size > 0 ? categories : undefined;
    const productId = this.selectedProductId() || undefined;

    // Load KPIs first (fast) - product filter takes precedence
    this.totalRevenue.set(this.analytics.getTotalRevenue(daysBack, categoryIds, productId));
    this.totalOrders.set(this.analytics.getTotalOrders(daysBack, categoryIds, productId));
    this.uniqueCustomers.set(this.analytics.getUniqueCustomers(daysBack, categoryIds, productId));
    this.averageOrderValue.set(this.analytics.getAverageOrderValue(daysBack, categoryIds, productId));

    // Load change percentages
    this.revenueChange.set(this.analytics.getRevenueChange());
    this.ordersChange.set(this.analytics.getOrdersChange());
    this.customersChange.set(this.analytics.getCustomersChange());
    this.aovChange.set(this.analytics.getAOVChange());

    this.isLoading = false;

    // Load products (may take 1-2 seconds due to O(n*m) complexity)
    // Note: Products table does NOT filter by productId (would only show 1 product)
    // But DOES filter by categories
    setTimeout(() => {
      this.topProducts.set(this.analytics.getTopProducts(10, daysBack, categoryIds));
      this.sortProducts();
      this.isLoadingProducts = false;
    }, 100);

    // Load categories (always show all categories so user can click different ones)
    setTimeout(() => {
      this.salesByCategory.set(this.analytics.getSalesByCategory(daysBack));
      this.isLoadingCategories = false;
    }, 200);

    // Load LTV distribution (may take 1-2 seconds) - product filter takes precedence
    setTimeout(() => {
      this.ltvDistribution.set(this.analytics.getCustomerLTVDistribution(daysBack, categoryIds, productId));
      this.isLoadingLTV = false;
    }, 300);
  }


  onCategoryClick(categoryId: string): void {
    this.selectedCategories.update(current => {
      const next = new Set(current);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
    this.isLoading = true;
    this.isLoadingProducts = true;
    this.isLoadingLTV = true;
    this.loadAllData();
  }

  removeCategoryFilter(categoryId: string): void {
    this.selectedCategories.update(current => {
      const next = new Set(current);
      next.delete(categoryId);
      return next;
    });
    this.isLoading = true;
    this.isLoadingProducts = true;
    this.isLoadingLTV = true;
    this.loadAllData();
  }

  clearAllCategoryFilters(): void {
    this.selectedCategories.set(new Set());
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
    const productCategoryId = this.selectedProductCategoryId();
    const categories = this.selectedCategories();

    // If a product is selected, highlight its category with emerald
    if (productCategoryId) {
      if (category.id === productCategoryId) {
        return 'bg-emerald-500 ring-2 ring-emerald-300 ring-offset-1';
      }
      return 'bg-indigo-200';
    }

    if (categories.size === 0) {
      // No filter active - use normal gradient colors
      if (index === 0) return 'bg-indigo-600';
      if (index === 1) return 'bg-indigo-500';
      if (index === 2) return 'bg-indigo-400';
      return 'bg-indigo-300';
    }
    // Category filter active - highlight selected, fade others
    if (categories.has(category.id)) {
      return 'bg-indigo-600 ring-2 ring-indigo-400 ring-offset-1';
    }
    return 'bg-indigo-200';
  }

  onProductClick(productId: string): void {
    const current = this.selectedProductId();
    if (current === productId) {
      this.selectedProductId.set(null);
    } else {
      this.selectedProductId.set(productId);
    }
    this.isLoading = true;
    this.isLoadingLTV = true;
    this.loadAllData();
  }

  clearProductFilter(): void {
    this.selectedProductId.set(null);
    this.isLoading = true;
    this.isLoadingLTV = true;
    this.loadAllData();
  }

  getSelectedProductName(): string {
    const productId = this.selectedProductId();
    if (!productId) return '';
    const product = this.mockData.products.find(p => p.id === productId);
    return product?.name || 'Unknown';
  }

  clearAllFilters(): void {
    this.selectedCategories.set(new Set());
    this.selectedProductId.set(null);
    this.isLoading = true;
    this.isLoadingProducts = true;
    this.isLoadingLTV = true;
    this.loadAllData();
  }

  onRemoveFilter(filterId: string): void {
    const [type, id] = filterId.split(':');
    if (type === 'category') {
      this.removeCategoryFilter(id);
    } else if (type === 'product') {
      this.clearProductFilter();
    }
  }

  private formatCurrencyValue(value: number): string {
    if (value >= 1000000) {
      return '$' + (value / 1000000).toFixed(1) + 'M';
    } else if (value >= 1000) {
      return '$' + (value / 1000).toFixed(1) + 'K';
    }
    return '$' + value.toFixed(2);
  }

  private formatNumberValue(value: number): string {
    if (value >= 1000000) {
      return (value / 1000000).toFixed(1) + 'M';
    } else if (value >= 1000) {
      return (value / 1000).toFixed(1) + 'K';
    }
    return value.toLocaleString();
  }
}
