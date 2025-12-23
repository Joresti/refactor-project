export interface BadgeConfig {
  label: string;
  bgColor: string;
  textColor: string;
  variant: 'pill' | 'dot' | 'icon' | 'plain';
  dotColor?: string;
  iconPath?: string;
}

export const ORDER_STATUS_CONFIG: Record<string, BadgeConfig> = {
  pending: {
    label: 'Pending',
    bgColor: 'bg-amber-100',
    textColor: 'text-amber-800',
    variant: 'icon',
    iconPath: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z'
  },
  processing: {
    label: 'Processing',
    bgColor: 'bg-blue-100',
    textColor: 'text-blue-800',
    variant: 'icon',
    iconPath: 'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15'
  },
  shipped: {
    label: 'Shipped',
    bgColor: 'bg-indigo-100',
    textColor: 'text-indigo-800',
    variant: 'icon',
    iconPath: 'M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0'
  },
  delivered: {
    label: 'Delivered',
    bgColor: 'bg-emerald-100',
    textColor: 'text-emerald-800',
    variant: 'icon',
    iconPath: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z'
  },
  cancelled: {
    label: 'Cancelled',
    bgColor: 'bg-red-100',
    textColor: 'text-red-800',
    variant: 'icon',
    iconPath: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z'
  }
};

export const CUSTOMER_SEGMENT_CONFIG: Record<string, BadgeConfig> = {
  new: {
    label: 'New',
    bgColor: 'bg-blue-100',
    textColor: 'text-blue-800',
    variant: 'dot',
    dotColor: 'bg-blue-500'
  },
  returning: {
    label: 'Returning',
    bgColor: 'bg-emerald-100',
    textColor: 'text-emerald-800',
    variant: 'dot',
    dotColor: 'bg-emerald-500'
  },
  vip: {
    label: 'VIP',
    bgColor: 'bg-purple-100',
    textColor: 'text-purple-800',
    variant: 'dot',
    dotColor: 'bg-purple-500'
  },
  'at-risk': {
    label: 'At-Risk',
    bgColor: 'bg-red-100',
    textColor: 'text-red-800',
    variant: 'dot',
    dotColor: 'bg-red-500'
  }
};

export const LTV_TIER_CONFIG: Record<string, BadgeConfig> = {
  high: {
    label: 'High',
    bgColor: '',
    textColor: 'text-emerald-600',
    variant: 'plain'
  },
  medium: {
    label: 'Medium',
    bgColor: '',
    textColor: 'text-amber-600',
    variant: 'plain'
  },
  low: {
    label: 'Low',
    bgColor: '',
    textColor: 'text-gray-500',
    variant: 'plain'
  }
};

const DEFAULT_CONFIG: BadgeConfig = {
  label: 'Unknown',
  bgColor: 'bg-gray-100',
  textColor: 'text-gray-800',
  variant: 'pill'
};

export function getStatusBadgeConfig(
  status: string,
  type: 'order-status' | 'customer-segment' | 'ltv-tier'
): BadgeConfig {
  switch (type) {
    case 'order-status':
      return ORDER_STATUS_CONFIG[status] || { ...DEFAULT_CONFIG, label: status };
    case 'customer-segment':
      return CUSTOMER_SEGMENT_CONFIG[status] || { ...DEFAULT_CONFIG, label: status, variant: 'dot', dotColor: 'bg-gray-500' };
    case 'ltv-tier':
      return LTV_TIER_CONFIG[status] || { ...DEFAULT_CONFIG, label: status, variant: 'plain' };
    default:
      return { ...DEFAULT_CONFIG, label: status };
  }
}