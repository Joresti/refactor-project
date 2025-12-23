export interface ProductPerformance {
  id: string;
  name: string;
  revenue: number;
  quantity: number;
}

export interface CategorySales {
  id: string;
  name: string;
  revenue: number;
}

export interface LTVBucket {
  range: string;
  count: number;
  min: number;
  max: number;
}
