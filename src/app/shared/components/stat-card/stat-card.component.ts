import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './stat-card.component.html',
  styleUrls: ['./stat-card.component.scss']
})
export class StatCardComponent {
  // Content
  title = input.required<string>();
  value = input.required<string | number>();
  formattedValue = input<string>();
  subtitle = input<string>();

  // Icon
  iconPath = input<string>();
  iconBgColor = input<string>('bg-indigo-50');
  iconColor = input<string>('text-indigo-600');

  // Styling
  valueColor = input<string>('text-gray-900');
  cardBgColor = input<string>('bg-white');
  cardClass = input<string>('');

  // Change indicator (optional)
  change = input<number | null>(null);
  changeLabel = input<string>('vs last period');

  // Interactivity
  clickable = input<boolean>(false);
  cardClick = output<void>();

  onClick(): void {
    if (this.clickable()) {
      this.cardClick.emit();
    }
  }
}
