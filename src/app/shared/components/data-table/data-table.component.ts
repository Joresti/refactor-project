import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BadgeComponent } from '../badge/badge.component';
import { getStatusBadgeConfig, BadgeConfig } from '../../config/status-config';

export interface ColumnConfig {
  key: string;
  label: string;
  type: 'text' | 'currency' | 'number' | 'date' | 'status' | 'avatar-name' | 'badge' | 'actions';
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  width?: string;
  hidden?: boolean;
}

export interface BulkAction {
  id: string;
  label: string;
  icon?: string;
  variant: 'primary' | 'secondary' | 'danger';
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule, FormsModule, BadgeComponent],
  templateUrl: './data-table.component.html',
  styleUrls: ['./data-table.component.scss']
})
export class DataTableComponent implements OnInit {
  // Table identity
  @Input() tableId: 'orders' | 'products' | 'customers' = 'orders';

  // Data
  @Input() columns: ColumnConfig[] = [];
  @Input() data: any[] = [];
  @Input() loading: boolean = false;
  @Input() emptyMessage: string = 'No data available';

  // Selection
  @Input() selectable: boolean = false;
  @Input() selectionMode: 'single' | 'multi' = 'single';
  @Output() selectionChange = new EventEmitter<any[]>();

  // Expansion
  @Input() expandable: boolean = false;
  @Input() expansionMode: 'inline' | 'panel' = 'inline';
  @Output() rowExpand = new EventEmitter<any>();

  // Row click
  @Input() rowClickable: boolean = true;
  @Input() rowClickAction: 'expand' | 'select' | 'emit' = 'expand';
  @Output() rowClick = new EventEmitter<any>();

  // Sorting
  @Input() sortable: boolean = true;
  @Input() initialSortColumn: string = '';
  @Input() initialSortDirection: 'asc' | 'desc' = 'desc';
  @Output() sortChange = new EventEmitter<{column: string, direction: 'asc' | 'desc'}>();

  // Search
  @Input() searchable: boolean = false;
  @Input() searchPlaceholder: string = 'Search...';
  @Input() searchFields: string[] = [];
  @Output() searchChange = new EventEmitter<string>();

  // Avatar column
  @Input() showAvatar: boolean = false;
  @Input() avatarField: string = 'name';
  @Input() avatarColorField: string = '';

  // Secondary text under primary cell
  @Input() secondaryTextField: string = '';

  // Status badges
  @Input() statusField: string = '';
  @Input() statusType: 'order-status' | 'customer-segment' | 'ltv-tier' | 'product-badge' = 'order-status';

  // Bulk actions
  @Input() showBulkActions: boolean = false;
  @Input() bulkActions: BulkAction[] = [];
  @Output() bulkAction = new EventEmitter<{actionId: string, selectedItems: any[]}>();

  // Pagination (optional)
  @Input() paginated: boolean = false;
  @Input() pageSize: number = 20;

  // Internal state
  selectedIds = new Set<string>();
  expandedRowId: string | null = null;
  searchQuery: string = '';
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'desc';
  currentPage: number = 1;

  ngOnInit(): void {
    if (this.initialSortColumn) {
      this.sortColumn = this.initialSortColumn;
      this.sortDirection = this.initialSortDirection;
    }
  }

  // Badge config helper
  getBadgeConfig(status: string, type?: 'order-status' | 'customer-segment' | 'ltv-tier'): BadgeConfig {
    return getStatusBadgeConfig(status, type || this.statusType as any);
  }

  // Selection
  isRowSelected(row: any): boolean {
    if (this.selectionMode === 'single') {
      return this.expandedRowId === row.id;
    }
    return this.selectedIds.has(row.id);
  }

  toggleRowSelection(row: any): void {
    if (this.selectedIds.has(row.id)) {
      this.selectedIds.delete(row.id);
    } else {
      this.selectedIds.add(row.id);
    }
    this.selectedIds = new Set(this.selectedIds);
    this.emitSelection();
  }

  toggleSelectAll(): void {
    if (this.isAllSelected()) {
      this.selectedIds.clear();
    } else {
      this.getFilteredData().forEach(row => this.selectedIds.add(row.id));
    }
    this.selectedIds = new Set(this.selectedIds);
    this.emitSelection();
  }

  isAllSelected(): boolean {
    const filtered = this.getFilteredData();
    return filtered.length > 0 && filtered.every(row => this.selectedIds.has(row.id));
  }

  isSomeSelected(): boolean {
    const filtered = this.getFilteredData();
    const selectedCount = filtered.filter(row => this.selectedIds.has(row.id)).length;
    return selectedCount > 0 && selectedCount < filtered.length;
  }

  emitSelection(): void {
    const selected = this.data.filter(row => this.selectedIds.has(row.id));
    this.selectionChange.emit(selected);
  }

  // Row click handling
  onRowClick(row: any): void {
    if (this.rowClickAction === 'expand' && this.expandable) {
      this.expandedRowId = this.expandedRowId === row.id ? null : row.id;
      this.rowExpand.emit(this.expandedRowId ? row : null);
    } else if (this.rowClickAction === 'select') {
      this.toggleRowSelection(row);
    } else if (this.rowClickAction === 'emit') {
      this.rowClick.emit(row);
    }
  }

  getExpandedRow(): any {
    return this.data.find(row => row.id === this.expandedRowId);
  }

  closePanel(): void {
    this.expandedRowId = null;
  }

  // Sorting
  onSortColumn(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'desc';
    }
    this.sortChange.emit({ column: this.sortColumn, direction: this.sortDirection });
  }

  // Search and filtering
  onSearchInput(): void {
    this.currentPage = 1;
    this.searchChange.emit(this.searchQuery);
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.onSearchInput();
  }

  getFilteredData(): any[] {
    let result = [...this.data];

    if (this.searchQuery && this.searchFields.length > 0) {
      const query = this.searchQuery.toLowerCase();
      result = result.filter(row =>
        this.searchFields.some(field => {
          const value = row[field];
          return value && value.toString().toLowerCase().includes(query);
        })
      );
    }

    if (this.sortColumn) {
      result.sort((a, b) => {
        const aVal = a[this.sortColumn];
        const bVal = b[this.sortColumn];
        const modifier = this.sortDirection === 'asc' ? 1 : -1;

        if (aVal === null || aVal === undefined) return 1;
        if (bVal === null || bVal === undefined) return -1;

        if (typeof aVal === 'string') {
          return aVal.localeCompare(bVal) * modifier;
        }
        return (aVal - bVal) * modifier;
      });
    }

    return result;
  }

  // Pagination
  getPaginatedData(): any[] {
    const filtered = this.getFilteredData();
    if (!this.paginated) return filtered;

    const start = (this.currentPage - 1) * this.pageSize;
    return filtered.slice(start, start + this.pageSize);
  }

  getTotalPages(): number {
    return Math.ceil(this.getFilteredData().length / this.pageSize);
  }

  getPageStart(): number {
    return (this.currentPage - 1) * this.pageSize + 1;
  }

  getPageEnd(): number {
    return Math.min(this.currentPage * this.pageSize, this.getFilteredData().length);
  }

  getPageNumbers(): number[] {
    const total = this.getTotalPages();
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.getTotalPages()) {
      this.currentPage = page;
    }
  }

  // Bulk actions
  onBulkAction(actionId: string): void {
    const selectedItems = this.data.filter(row => this.selectedIds.has(row.id));
    this.bulkAction.emit({ actionId, selectedItems });
  }

  // Helpers
  getColspan(): number {
    let count = this.columns.filter(c => !c.hidden).length;
    if (this.selectable && this.selectionMode === 'multi') count++;
    return count;
  }

  getInitials(name: string): string {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  getAvatarColor(row: any): string {
    if (!this.avatarColorField) return 'indigo';
    const value = row[this.avatarColorField];
    // Map segment to color
    const colorMap: Record<string, string> = {
      'new': 'blue',
      'returning': 'emerald',
      'vip': 'purple',
      'at-risk': 'red'
    };
    return colorMap[value] || 'indigo';
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
}