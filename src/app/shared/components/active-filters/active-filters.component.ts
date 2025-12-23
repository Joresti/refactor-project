import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface ActiveFilter {
  id: string;
  label: string;
  bgColor?: string;       // e.g., 'bg-indigo-50'
  borderColor?: string;   // e.g., 'border-indigo-200'
  textColor?: string;     // e.g., 'text-indigo-700'
  buttonColor?: string;   // e.g., 'text-indigo-400 hover:text-indigo-600'
}

@Component({
  selector: 'app-active-filters',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './active-filters.component.html',
  styleUrls: ['./active-filters.component.scss']
})
export class ActiveFiltersComponent {
  filters = input.required<ActiveFilter[]>();
  filterLabel = input<string>('');
  showClearAll = input<boolean>(true);

  removeFilter = output<string>();
  clearAll = output<void>();

  onRemove(id: string): void {
    this.removeFilter.emit(id);
  }

  onClearAll(): void {
    this.clearAll.emit();
  }
}