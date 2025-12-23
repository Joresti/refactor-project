import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './badge.component.html',
  styleUrls: ['./badge.component.scss']
})
export class BadgeComponent {
  @Input() label!: string;
  @Input() bgColor: string = 'bg-gray-100';
  @Input() textColor: string = 'text-gray-800';
  @Input() variant: 'pill' | 'dot' | 'icon' | 'plain' = 'pill';
  @Input() dotColor?: string;
  @Input() iconPath?: string;
}