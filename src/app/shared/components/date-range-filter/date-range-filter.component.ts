import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface DateRangeOption {
  label: string;
  value: string | number;
}

@Component({
  selector: 'app-date-range-filter',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './date-range-filter.component.html',
  styleUrls: ['./date-range-filter.component.scss']
})
export class DateRangeFilterComponent {
  options = input.required<DateRangeOption[]>();
  selectedValue = input.required<string | number>();
  label = input<string>('Time Period:');

  selectionChange = output<string | number>();

  onSelect(value: string | number): void {
    this.selectionChange.emit(value);
  }
}
