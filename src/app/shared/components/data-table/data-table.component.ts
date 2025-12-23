import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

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
  imports: [CommonModule, FormsModule],
  template: `
<div class="bg-white rounded-lg border border-gray-200 shadow-sm">

  <!-- Search bar - only if searchable -->
  @if (searchable) {
    <div class="p-4 border-b border-gray-200">
      <div class="relative">
        <input
          type="text"
          [(ngModel)]="searchQuery"
          (input)="onSearchInput()"
          [placeholder]="searchPlaceholder"
          class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500" />
        <span class="absolute left-3 top-2.5 text-gray-400">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
          </svg>
        </span>
      </div>
    </div>
  }

  <!-- Bulk actions bar - only if showBulkActions and items selected -->
  @if (showBulkActions && selectedIds.size > 0) {
    <div class="px-4 py-3 bg-indigo-50 border-b border-indigo-100 flex items-center justify-between">
      <span class="text-sm text-indigo-700 font-medium">
        {{ selectedIds.size }} item{{ selectedIds.size > 1 ? 's' : '' }} selected
      </span>
      <div class="flex gap-2">
        @for (action of bulkActions; track action.id) {
          @if (action.variant === 'primary') {
            <button
              (click)="onBulkAction(action.id)"
              class="px-3 py-1.5 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700">
              @if (action.icon) {
                <span class="mr-1">{{ action.icon }}</span>
              }
              {{ action.label }}
            </button>
          } @else if (action.variant === 'secondary') {
            <button
              (click)="onBulkAction(action.id)"
              class="px-3 py-1.5 text-sm font-medium rounded-lg bg-white text-gray-700 border border-gray-300 hover:bg-gray-50">
              @if (action.icon) {
                <span class="mr-1">{{ action.icon }}</span>
              }
              {{ action.label }}
            </button>
          } @else if (action.variant === 'danger') {
            <button
              (click)="onBulkAction(action.id)"
              class="px-3 py-1.5 text-sm font-medium rounded-lg bg-red-600 text-white hover:bg-red-700">
              @if (action.icon) {
                <span class="mr-1">{{ action.icon }}</span>
              }
              {{ action.label }}
            </button>
          }
        }
      </div>
    </div>
  }

  <!-- Loading state -->
  @if (loading) {
    <div class="p-6">
      @for (i of [1,2,3,4,5]; track i) {
        <div class="flex items-center py-3 animate-pulse">
          @if (selectable && selectionMode === 'multi') {
            <div class="w-5 h-5 bg-gray-200 rounded mr-4"></div>
          }
          @if (showAvatar) {
            <div class="w-8 h-8 bg-gray-200 rounded-full mr-3"></div>
          }
          <div class="h-4 bg-gray-200 rounded flex-1 mr-4"></div>
          <div class="h-4 bg-gray-200 rounded w-20 mr-4"></div>
          <div class="h-4 bg-gray-200 rounded w-24"></div>
        </div>
      }
    </div>
  } @else {

    <!-- Empty state -->
    @if (getFilteredData().length === 0) {
      <div class="p-12 text-center">
        <div class="text-gray-400 text-4xl mb-3">
          <svg class="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"></path>
          </svg>
        </div>
        <div class="text-gray-500">{{ emptyMessage }}</div>
        @if (searchQuery) {
          <button
            (click)="clearSearch()"
            class="mt-2 text-sm text-indigo-600 hover:text-indigo-800">
            Clear search
          </button>
        }
      </div>
    } @else {

      <!-- Table -->
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50">
            <tr>
              <!-- Checkbox column for multi-select -->
              @if (selectable && selectionMode === 'multi') {
                <th class="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    [checked]="isAllSelected()"
                    (change)="toggleSelectAll()"
                    class="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                </th>
              }

              @for (col of columns; track col.key) {
                @if (!col.hidden) {
                  <th
                    class="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider"
                    [class.text-left]="col.align !== 'right' && col.align !== 'center'"
                    [class.text-right]="col.align === 'right'"
                    [class.text-center]="col.align === 'center'"
                    [class.cursor-pointer]="col.sortable !== false && sortable"
                    [class.hover:bg-gray-100]="col.sortable !== false && sortable"
                    [style.width]="col.width"
                    (click)="col.sortable !== false && sortable && onSortColumn(col.key)">
                    <div class="flex items-center gap-1"
                         [class.justify-end]="col.align === 'right'"
                         [class.justify-center]="col.align === 'center'">
                      {{ col.label }}
                      @if (col.sortable !== false && sortable && sortColumn === col.key) {
                        @if (sortDirection === 'desc') {
                          <span class="text-indigo-600">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 14l-7 7m0 0l-7-7m7 7V3"></path>
                            </svg>
                          </span>
                        } @else {
                          <span class="text-indigo-600">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18"></path>
                            </svg>
                          </span>
                        }
                      }
                    </div>
                  </th>
                }
              }
            </tr>
          </thead>

          <tbody class="divide-y divide-gray-100">
            @for (row of getPaginatedData(); track row.id; let idx = $index) {
              <!-- Main row -->
              <tr
                class="transition-colors"
                [class.bg-indigo-50]="isRowSelected(row) || expandedRowId === row.id"
                [class.hover:bg-gray-50]="!isRowSelected(row) && expandedRowId !== row.id"
                [class.cursor-pointer]="rowClickable"
                (click)="onRowClick(row)">

                <!-- Checkbox cell -->
                @if (selectable && selectionMode === 'multi') {
                  <td class="px-4 py-3" (click)="$event.stopPropagation()">
                    <input
                      type="checkbox"
                      [checked]="selectedIds.has(row.id)"
                      (change)="toggleRowSelection(row)"
                      class="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                  </td>
                }

                <!-- Data cells -->
                @for (col of columns; track col.key) {
                  @if (!col.hidden) {
                    <td
                      class="px-4 py-3"
                      [class.text-right]="col.align === 'right'"
                      [class.text-center]="col.align === 'center'">

                      <!-- Avatar + Name type -->
                      @if (col.type === 'avatar-name') {
                        <div class="flex items-center gap-3">
                          @if (showAvatar) {
                            <div
                              class="w-9 h-9 rounded-full flex items-center justify-center text-sm font-medium"
                              [class.bg-indigo-100]="!avatarColorField || getAvatarColor(row) === 'indigo'"
                              [class.text-indigo-700]="!avatarColorField || getAvatarColor(row) === 'indigo'"
                              [class.bg-emerald-100]="avatarColorField && getAvatarColor(row) === 'emerald'"
                              [class.text-emerald-700]="avatarColorField && getAvatarColor(row) === 'emerald'"
                              [class.bg-amber-100]="avatarColorField && getAvatarColor(row) === 'amber'"
                              [class.text-amber-700]="avatarColorField && getAvatarColor(row) === 'amber'"
                              [class.bg-purple-100]="avatarColorField && getAvatarColor(row) === 'purple'"
                              [class.text-purple-700]="avatarColorField && getAvatarColor(row) === 'purple'"
                              [class.bg-blue-100]="avatarColorField && getAvatarColor(row) === 'blue'"
                              [class.text-blue-700]="avatarColorField && getAvatarColor(row) === 'blue'"
                              [class.bg-red-100]="avatarColorField && getAvatarColor(row) === 'red'"
                              [class.text-red-700]="avatarColorField && getAvatarColor(row) === 'red'">
                              {{ getInitials(row[avatarField]) }}
                            </div>
                          }
                          <div>
                            <div class="font-medium text-gray-900">{{ row[col.key] }}</div>
                            @if (secondaryTextField && row[secondaryTextField]) {
                              <div class="text-sm text-gray-500">{{ row[secondaryTextField] }}</div>
                            }
                          </div>
                        </div>

                      <!-- Currency type -->
                      } @else if (col.type === 'currency') {
                        <span class="font-mono text-gray-900">
                          @if (row[col.key] >= 1000000) {
                            {{ '$' + (row[col.key] / 1000000).toFixed(2) + 'M' }}
                          } @else if (row[col.key] >= 10000) {
                            {{ '$' + (row[col.key] / 1000).toFixed(1) + 'K' }}
                          } @else if (row[col.key] >= 1000) {
                            {{ '$' + row[col.key].toFixed(0) }}
                          } @else {
                            {{ '$' + row[col.key].toFixed(2) }}
                          }
                        </span>

                      <!-- Number type -->
                      } @else if (col.type === 'number') {
                        <span class="text-gray-900">{{ row[col.key] }}</span>

                      <!-- Date type -->
                      } @else if (col.type === 'date') {
                        <span class="text-gray-600">{{ formatDate(row[col.key]) }}</span>

                      <!-- Status type - THE BIG CONDITIONAL MESS -->
                      } @else if (col.type === 'status') {
                        @if (statusType === 'order-status') {
                          @switch (row[statusField]) {
                            @case ('pending') {
                              <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
                                </svg>
                                <span>Pending</span>
                              </span>
                            }
                            @case ('processing') {
                              <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                                </svg>
                                <span>Processing</span>
                              </span>
                            }
                            @case ('shipped') {
                              <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0"/>
                                </svg>
                                <span>Shipped</span>
                              </span>
                            }
                            @case ('delivered') {
                              <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                                </svg>
                                <span>Delivered</span>
                              </span>
                            }
                            @case ('cancelled') {
                              <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                                </svg>
                                <span>Cancelled</span>
                              </span>
                            }
                          }
                        } @else if (statusType === 'customer-segment') {
                          @switch (row[statusField]) {
                            @case ('new') {
                              <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                <span class="w-2 h-2 rounded-full bg-blue-500"></span>
                                <span>New</span>
                              </span>
                            }
                            @case ('returning') {
                              <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                                <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                                <span>Returning</span>
                              </span>
                            }
                            @case ('vip') {
                              <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                <span class="w-2 h-2 rounded-full bg-purple-500"></span>
                                <span>VIP</span>
                              </span>
                            }
                            @case ('at-risk') {
                              <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                <span class="w-2 h-2 rounded-full bg-red-500"></span>
                                <span>At-Risk</span>
                              </span>
                            }
                          }
                        } @else if (statusType === 'ltv-tier') {
                          @switch (row[statusField]) {
                            @case ('high') {
                              <span class="inline-flex items-center gap-1 text-sm font-medium text-emerald-600">
                                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                  <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
                                </svg>
                                <span>High</span>
                              </span>
                            }
                            @case ('medium') {
                              <span class="inline-flex items-center gap-1 text-sm font-medium text-amber-600">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
                                </svg>
                                <span>Medium</span>
                              </span>
                            }
                            @case ('low') {
                              <span class="inline-flex items-center gap-1 text-sm font-medium text-gray-500">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6"/>
                                </svg>
                                <span>Low</span>
                              </span>
                            }
                          }
                        } @else if (statusType === 'product-badge') {
                          @if (row['quantity'] > 100) {
                            <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-800">
                              <svg class="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                <path fill-rule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 017 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z" clip-rule="evenodd"/>
                              </svg>
                              Best Seller
                            </span>
                          } @else if (row['quantity'] < 10) {
                            <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800">
                              <svg class="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
                              </svg>
                              Low Volume
                            </span>
                          } @else if (row['quantity'] >= 50 && row['quantity'] <= 100) {
                            <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                              Steady Seller
                            </span>
                          }
                        }

                      <!-- Badge type (generic) -->
                      } @else if (col.type === 'badge') {
                        @if (row[col.key]) {
                          <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                            {{ row[col.key] }}
                          </span>
                        }

                      <!-- Default text type -->
                      } @else {
                        <span class="text-gray-900">{{ row[col.key] }}</span>
                      }

                    </td>
                  }
                }
              </tr>

              <!-- Expanded row (inline mode) -->
              @if (expandable && expansionMode === 'inline' && expandedRowId === row.id) {
                <tr class="bg-gray-50">
                  <td [attr.colspan]="getColspan()" class="px-4 py-4">

                    @if (tableId === 'orders') {
                      <!-- Order expansion content -->
                      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div>
                          <h4 class="text-sm font-semibold text-gray-900 mb-3">Customer Information</h4>
                          <div class="space-y-2 text-sm">
                            <div>
                              <span class="text-gray-500">Name:</span>
                              <span class="ml-2 text-gray-900">{{ row['customerName'] }}</span>
                            </div>
                            <div>
                              <span class="text-gray-500">Email:</span>
                              <span class="ml-2 text-gray-900">{{ row['customerEmail'] }}</span>
                            </div>
                          </div>
                        </div>
                        <div>
                          <h4 class="text-sm font-semibold text-gray-900 mb-3">Order Items</h4>
                          <div class="space-y-1">
                            @if (row['lineItems']) {
                              @for (item of row['lineItems']; track item.productId) {
                                <div class="text-sm flex justify-between">
                                  <span class="text-gray-600">{{ item.quantity }}x {{ item.productName }}</span>
                                  <span class="text-gray-900 font-mono">{{ '$' + item.totalPrice.toFixed(2) }}</span>
                                </div>
                              }
                            }
                          </div>
                        </div>
                        <div>
                          <h4 class="text-sm font-semibold text-gray-900 mb-3">Order Summary</h4>
                          <div class="space-y-2 text-sm">
                            <div class="flex justify-between">
                              <span class="text-gray-500">Subtotal:</span>
                              <span class="text-gray-900 font-mono">{{ '$' + row['total']?.toFixed(2) }}</span>
                            </div>
                            <div class="flex justify-between">
                              <span class="text-gray-500">Shipping:</span>
                              <span class="text-gray-900 font-mono">$0.00</span>
                            </div>
                            <div class="flex justify-between font-semibold border-t border-gray-200 pt-2">
                              <span class="text-gray-900">Total:</span>
                              <span class="text-gray-900 font-mono">{{ '$' + row['total']?.toFixed(2) }}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                    } @else if (tableId === 'customers') {
                      <!-- Customer expansion content -->
                      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div>
                          <h4 class="text-sm font-semibold text-gray-900 mb-3">Contact Details</h4>
                          <div class="space-y-2 text-sm">
                            <div>
                              <span class="text-gray-500">Email:</span>
                              <span class="ml-2 text-gray-900">{{ row['email'] }}</span>
                            </div>
                            <div>
                              <span class="text-gray-500">Member Since:</span>
                              <span class="ml-2 text-gray-900">{{ formatDate(row['createdAt']) }}</span>
                            </div>
                          </div>
                        </div>
                        <div>
                          <h4 class="text-sm font-semibold text-gray-900 mb-3">Purchase History</h4>
                          <div class="space-y-2 text-sm">
                            <div>
                              <span class="text-gray-500">Total Orders:</span>
                              <span class="ml-2 text-gray-900">{{ row['orderCount'] }}</span>
                            </div>
                            <div>
                              <span class="text-gray-500">Total Spent:</span>
                              <span class="ml-2 text-gray-900 font-mono">{{ '$' + row['totalSpent']?.toFixed(2) }}</span>
                            </div>
                            <div>
                              <span class="text-gray-500">Avg Order Value:</span>
                              <span class="ml-2 text-gray-900 font-mono">{{ '$' + row['avgOrderValue']?.toFixed(2) }}</span>
                            </div>
                          </div>
                        </div>
                        <div>
                          <h4 class="text-sm font-semibold text-gray-900 mb-3">Recent Orders</h4>
                          @if (row['recentOrders'] && row['recentOrders'].length > 0) {
                            <div class="space-y-1">
                              @for (order of row['recentOrders'].slice(0, 3); track order.id) {
                                <div class="text-sm flex justify-between">
                                  <span class="text-gray-600">{{ order.orderNumber || order.id }}</span>
                                  <span class="text-gray-900 font-mono">{{ '$' + order.total.toFixed(2) }}</span>
                                </div>
                              }
                            </div>
                          } @else {
                            <div class="text-sm text-gray-500">No orders yet</div>
                          }
                        </div>
                      </div>

                    } @else if (tableId === 'products') {
                      <!-- Product expansion content -->
                      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div>
                          <h4 class="text-sm font-semibold text-gray-900 mb-3">Product Details</h4>
                          <div class="space-y-2 text-sm">
                            <div>
                              <span class="text-gray-500">Category:</span>
                              <span class="ml-2 text-gray-900">{{ row['categoryName'] }}</span>
                            </div>
                            <div>
                              <span class="text-gray-500">Price:</span>
                              <span class="ml-2 text-gray-900 font-mono">{{ '$' + row['price']?.toFixed(2) }}</span>
                            </div>
                          </div>
                        </div>
                        <div>
                          <h4 class="text-sm font-semibold text-gray-900 mb-3">Performance</h4>
                          <div class="space-y-2 text-sm">
                            <div>
                              <span class="text-gray-500">Units Sold:</span>
                              <span class="ml-2 text-gray-900">{{ row['quantity'] }}</span>
                            </div>
                            <div>
                              <span class="text-gray-500">Revenue:</span>
                              <span class="ml-2 text-gray-900 font-mono">{{ '$' + row['revenue']?.toFixed(2) }}</span>
                            </div>
                          </div>
                        </div>
                        <div></div>
                      </div>
                    }

                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      @if (paginated && getTotalPages() > 1) {
        <div class="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
          <div class="text-sm text-gray-500">
            Showing {{ getPageStart() }} to {{ getPageEnd() }} of {{ getFilteredData().length }} results
          </div>
          <div class="flex gap-1">
            <button
              (click)="goToPage(currentPage - 1)"
              [disabled]="currentPage === 1"
              class="px-3 py-1 text-sm rounded border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50">
              Previous
            </button>
            @for (page of getPageNumbers(); track page) {
              <button
                (click)="goToPage(page)"
                class="px-3 py-1 text-sm rounded border"
                [class.bg-indigo-600]="page === currentPage"
                [class.text-white]="page === currentPage"
                [class.border-indigo-600]="page === currentPage"
                [class.border-gray-300]="page !== currentPage"
                [class.hover:bg-gray-50]="page !== currentPage">
                {{ page }}
              </button>
            }
            <button
              (click)="goToPage(currentPage + 1)"
              [disabled]="currentPage === getTotalPages()"
              class="px-3 py-1 text-sm rounded border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50">
              Next
            </button>
          </div>
        </div>
      }

    }
  }

</div>

<!-- Side panel (panel mode) -->
@if (expandable && expansionMode === 'panel' && expandedRowId) {
  <div class="fixed inset-0 z-40" (click)="closePanel()">
    <div class="absolute inset-0 bg-black bg-opacity-25"></div>
  </div>
  <div class="fixed right-0 top-0 h-full w-[400px] bg-white shadow-2xl z-50 overflow-y-auto">
    <div class="p-6">
      <div class="flex items-center justify-between mb-6">
        <h2 class="text-lg font-semibold text-gray-900">
          @if (tableId === 'orders') {
            Order Details
          } @else if (tableId === 'customers') {
            Customer Details
          } @else if (tableId === 'products') {
            Product Details
          }
        </h2>
        <button
          (click)="closePanel()"
          class="text-gray-400 hover:text-gray-600 text-xl p-1 rounded hover:bg-gray-100">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
      </div>

      @if (tableId === 'customers') {
        @if (getExpandedRow(); as row) {
          <div class="space-y-6">
            <!-- Customer header -->
            <div class="flex items-center gap-4">
              <div
                class="w-16 h-16 rounded-full flex items-center justify-center text-xl font-semibold"
                [class.bg-indigo-100]="!avatarColorField || getAvatarColor(row) === 'indigo'"
                [class.text-indigo-700]="!avatarColorField || getAvatarColor(row) === 'indigo'"
                [class.bg-emerald-100]="avatarColorField && getAvatarColor(row) === 'emerald'"
                [class.text-emerald-700]="avatarColorField && getAvatarColor(row) === 'emerald'"
                [class.bg-purple-100]="avatarColorField && getAvatarColor(row) === 'purple'"
                [class.text-purple-700]="avatarColorField && getAvatarColor(row) === 'purple'"
                [class.bg-blue-100]="avatarColorField && getAvatarColor(row) === 'blue'"
                [class.text-blue-700]="avatarColorField && getAvatarColor(row) === 'blue'"
                [class.bg-red-100]="avatarColorField && getAvatarColor(row) === 'red'"
                [class.text-red-700]="avatarColorField && getAvatarColor(row) === 'red'">
                {{ getInitials(row['name']) }}
              </div>
              <div>
                <div class="text-xl font-semibold text-gray-900">{{ row['name'] }}</div>
                <div class="text-gray-500">{{ row['email'] }}</div>
              </div>
            </div>

            <!-- Stats -->
            <div class="grid grid-cols-2 gap-4">
              <div class="bg-gray-50 rounded-lg p-4">
                <div class="text-sm text-gray-500">Total Spent</div>
                <div class="text-xl font-semibold text-gray-900 font-mono">
                  {{ '$' + row['totalSpent']?.toFixed(2) }}
                </div>
              </div>
              <div class="bg-gray-50 rounded-lg p-4">
                <div class="text-sm text-gray-500">Orders</div>
                <div class="text-xl font-semibold text-gray-900">
                  {{ row['orderCount'] }}
                </div>
              </div>
            </div>

            <!-- Segment & Tier -->
            <div class="space-y-3">
              <div class="flex justify-between items-center">
                <span class="text-gray-500">Segment</span>
                @switch (row['segment']) {
                  @case ('new') {
                    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      <span class="w-2 h-2 rounded-full bg-blue-500"></span> New
                    </span>
                  }
                  @case ('returning') {
                    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                      <span class="w-2 h-2 rounded-full bg-emerald-500"></span> Returning
                    </span>
                  }
                  @case ('vip') {
                    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                      <span class="w-2 h-2 rounded-full bg-purple-500"></span> VIP
                    </span>
                  }
                  @case ('at-risk') {
                    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                      <span class="w-2 h-2 rounded-full bg-red-500"></span> At-Risk
                    </span>
                  }
                }
              </div>
              <div class="flex justify-between items-center">
                <span class="text-gray-500">LTV Tier</span>
                @switch (row['ltvTier']) {
                  @case ('high') {
                    <span class="inline-flex items-center gap-1 text-emerald-600 font-medium">
                      <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
                      </svg>
                      High
                    </span>
                  }
                  @case ('medium') {
                    <span class="inline-flex items-center gap-1 text-amber-600 font-medium">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
                      </svg>
                      Medium
                    </span>
                  }
                  @case ('low') {
                    <span class="inline-flex items-center gap-1 text-gray-500 font-medium">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6"/>
                      </svg>
                      Low
                    </span>
                  }
                }
              </div>
              <div class="flex justify-between items-center">
                <span class="text-gray-500">Member Since</span>
                <span class="text-gray-900">{{ formatDate(row['createdAt']) }}</span>
              </div>
            </div>

            <!-- Recent Orders -->
            <div>
              <h3 class="text-sm font-semibold text-gray-900 mb-3">Recent Orders</h3>
              @if (row['recentOrders'] && row['recentOrders'].length > 0) {
                <div class="space-y-2">
                  @for (order of row['recentOrders']; track order.id) {
                    <div class="flex justify-between items-center py-2 border-b border-gray-100">
                      <div>
                        <div class="font-medium text-gray-900">{{ order.orderNumber || order.id }}</div>
                        <div class="text-sm text-gray-500">{{ formatDate(order.createdAt) }}</div>
                      </div>
                      <div class="text-right">
                        <div class="font-mono text-gray-900">{{ '$' + order.total.toFixed(2) }}</div>
                        @switch (order.status) {
                          @case ('delivered') {
                            <span class="text-xs text-emerald-600">Delivered</span>
                          }
                          @case ('shipped') {
                            <span class="text-xs text-indigo-600">Shipped</span>
                          }
                          @case ('processing') {
                            <span class="text-xs text-blue-600">Processing</span>
                          }
                          @case ('pending') {
                            <span class="text-xs text-amber-600">Pending</span>
                          }
                          @case ('cancelled') {
                            <span class="text-xs text-red-600">Cancelled</span>
                          }
                        }
                      </div>
                    </div>
                  }
                </div>
              } @else {
                <div class="text-gray-500 text-sm">No orders yet</div>
              }
            </div>
          </div>
        }
      } @else if (tableId === 'orders') {
        @if (getExpandedRow(); as row) {
          <div class="space-y-6">
            <!-- Order header -->
            <div>
              <div class="text-xl font-semibold text-gray-900">{{ row['orderNumber'] || row['id'] }}</div>
              <div class="text-gray-500">{{ formatDate(row['createdAt']) }}</div>
            </div>

            <!-- Status -->
            <div class="flex items-center gap-2">
              @switch (row['status']) {
                @case ('pending') {
                  <span class="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium bg-amber-100 text-amber-800">
                    Pending
                  </span>
                }
                @case ('processing') {
                  <span class="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                    Processing
                  </span>
                }
                @case ('shipped') {
                  <span class="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium bg-indigo-100 text-indigo-800">
                    Shipped
                  </span>
                }
                @case ('delivered') {
                  <span class="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium bg-emerald-100 text-emerald-800">
                    Delivered
                  </span>
                }
                @case ('cancelled') {
                  <span class="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium bg-red-100 text-red-800">
                    Cancelled
                  </span>
                }
              }
            </div>

            <!-- Customer -->
            <div>
              <h3 class="text-sm font-semibold text-gray-900 mb-2">Customer</h3>
              <div class="text-gray-900">{{ row['customerName'] }}</div>
              <div class="text-sm text-gray-500">{{ row['customerEmail'] }}</div>
            </div>

            <!-- Items -->
            <div>
              <h3 class="text-sm font-semibold text-gray-900 mb-3">Items</h3>
              @if (row['lineItems']) {
                <div class="space-y-2">
                  @for (item of row['lineItems']; track item.productId) {
                    <div class="flex justify-between items-center py-2 border-b border-gray-100">
                      <div>
                        <div class="font-medium text-gray-900">{{ item.productName }}</div>
                        <div class="text-sm text-gray-500">Qty: {{ item.quantity }} x {{ '$' + item.unitPrice.toFixed(2) }}</div>
                      </div>
                      <div class="font-mono text-gray-900">{{ '$' + item.totalPrice.toFixed(2) }}</div>
                    </div>
                  }
                </div>
              }
            </div>

            <!-- Total -->
            <div class="bg-gray-50 rounded-lg p-4">
              <div class="flex justify-between items-center text-lg font-semibold">
                <span class="text-gray-900">Total</span>
                <span class="font-mono text-gray-900">{{ '$' + row['total']?.toFixed(2) }}</span>
              </div>
            </div>
          </div>
        }
      } @else if (tableId === 'products') {
        @if (getExpandedRow(); as row) {
          <div class="space-y-6">
            <!-- Product header -->
            <div>
              <div class="text-xl font-semibold text-gray-900">{{ row['name'] }}</div>
              <div class="text-gray-500">{{ row['categoryName'] }}</div>
            </div>

            <!-- Stats -->
            <div class="grid grid-cols-2 gap-4">
              <div class="bg-gray-50 rounded-lg p-4">
                <div class="text-sm text-gray-500">Revenue</div>
                <div class="text-xl font-semibold text-gray-900 font-mono">
                  {{ '$' + row['revenue']?.toFixed(2) }}
                </div>
              </div>
              <div class="bg-gray-50 rounded-lg p-4">
                <div class="text-sm text-gray-500">Units Sold</div>
                <div class="text-xl font-semibold text-gray-900">
                  {{ row['quantity'] }}
                </div>
              </div>
            </div>

            <!-- Details -->
            <div class="space-y-3">
              <div class="flex justify-between items-center">
                <span class="text-gray-500">Unit Price</span>
                <span class="font-mono text-gray-900">{{ '$' + row['price']?.toFixed(2) }}</span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-gray-500">Rank</span>
                <span class="text-gray-900">#{{ row['rank'] }}</span>
              </div>
            </div>
          </div>
        }
      }
    </div>
  </div>
}
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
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
