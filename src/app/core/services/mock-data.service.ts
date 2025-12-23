import { Injectable } from '@angular/core';
import { Store } from '../models/store.model';
import { Category } from '../models/category.model';
import { Product } from '../models/product.model';
import { Customer } from '../models/customer.model';
import { Order, OrderLineItem } from '../models/order.model';

@Injectable({ providedIn: 'root' })
export class MockDataService {
  private seed = 12345;

  readonly store: Store;
  readonly categories: Category[];
  readonly products: Product[];
  readonly customers: Customer[];
  readonly orders: Order[];

  private readonly categoryNames = [
    'T-Shirts', 'Jeans', 'Dresses', 'Jackets', 'Sneakers',
    'Boots', 'Bags', 'Hats', 'Watches', 'Jewelry'
  ];

  private readonly firstNames = [
    'James', 'Mary', 'John', 'Patricia', 'Robert', 'Jennifer', 'Michael', 'Linda',
    'William', 'Elizabeth', 'David', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica',
    'Thomas', 'Sarah', 'Charles', 'Karen', 'Christopher', 'Lisa', 'Daniel', 'Nancy',
    'Matthew', 'Betty', 'Anthony', 'Margaret', 'Mark', 'Sandra', 'Donald', 'Ashley',
    'Steven', 'Kimberly', 'Paul', 'Emily', 'Andrew', 'Donna', 'Joshua', 'Michelle',
    'Kenneth', 'Dorothy', 'Kevin', 'Carol', 'Brian', 'Amanda', 'George', 'Melissa',
    'Timothy', 'Deborah', 'Ronald', 'Stephanie', 'Edward', 'Rebecca', 'Jason', 'Sharon',
    'Jeffrey', 'Laura', 'Ryan', 'Cynthia', 'Jacob', 'Kathleen', 'Gary', 'Amy'
  ];

  private readonly lastNames = [
    'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
    'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson',
    'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson',
    'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson', 'Walker',
    'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores',
    'Green', 'Adams', 'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell', 'Mitchell'
  ];

  private readonly productPrefixes: { [key: string]: string[] } = {
    'T-Shirts': ['Classic', 'Vintage', 'Modern', 'Graphic', 'Slim Fit', 'Oversized', 'V-Neck', 'Crew Neck', 'Pocket', 'Striped'],
    'Jeans': ['Slim', 'Straight', 'Bootcut', 'Skinny', 'Relaxed', 'High Rise', 'Low Rise', 'Distressed', 'Raw', 'Stretch'],
    'Dresses': ['Summer', 'Evening', 'Cocktail', 'Maxi', 'Mini', 'Wrap', 'A-Line', 'Bodycon', 'Shift', 'Floral'],
    'Jackets': ['Leather', 'Denim', 'Bomber', 'Blazer', 'Puffer', 'Windbreaker', 'Fleece', 'Trucker', 'Field', 'Varsity'],
    'Sneakers': ['Running', 'Classic', 'High Top', 'Low Top', 'Retro', 'Performance', 'Casual', 'Slip On', 'Canvas', 'Leather'],
    'Boots': ['Ankle', 'Chelsea', 'Combat', 'Hiking', 'Western', 'Work', 'Knee High', 'Lace Up', 'Suede', 'Leather'],
    'Bags': ['Tote', 'Crossbody', 'Backpack', 'Messenger', 'Clutch', 'Shoulder', 'Hobo', 'Satchel', 'Duffle', 'Weekend'],
    'Hats': ['Baseball', 'Beanie', 'Fedora', 'Bucket', 'Snapback', 'Trucker', 'Visor', 'Panama', 'Flat Cap', 'Beret'],
    'Watches': ['Classic', 'Sport', 'Minimalist', 'Chronograph', 'Automatic', 'Digital', 'Smart', 'Luxury', 'Casual', 'Dress'],
    'Jewelry': ['Gold', 'Silver', 'Pearl', 'Diamond', 'Crystal', 'Vintage', 'Modern', 'Statement', 'Minimalist', 'Bohemian']
  };

  private readonly productSuffixes: { [key: string]: string[] } = {
    'T-Shirts': ['Tee', 'T-Shirt', 'Top', 'Shirt'],
    'Jeans': ['Jeans', 'Denim', 'Pants'],
    'Dresses': ['Dress', 'Gown', 'Frock'],
    'Jackets': ['Jacket', 'Coat', 'Outerwear'],
    'Sneakers': ['Sneakers', 'Shoes', 'Kicks', 'Trainers'],
    'Boots': ['Boots', 'Footwear'],
    'Bags': ['Bag', 'Purse', 'Carryall'],
    'Hats': ['Hat', 'Cap', 'Headwear'],
    'Watches': ['Watch', 'Timepiece'],
    'Jewelry': ['Necklace', 'Bracelet', 'Ring', 'Earrings', 'Pendant']
  };

  constructor() {
    this.store = this.generateStore();
    this.categories = this.generateCategories();
    this.products = this.generateProducts();
    this.customers = this.generateCustomers();
    this.orders = this.generateOrders();
  }

  private seededRandom(): number {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }

  private seededRandomInt(min: number, max: number): number {
    return Math.floor(this.seededRandom() * (max - min + 1)) + min;
  }

  private seededRandomFloat(min: number, max: number): number {
    return this.seededRandom() * (max - min) + min;
  }

  private pickRandom<T>(array: T[]): T {
    return array[Math.floor(this.seededRandom() * array.length)];
  }

  private generateId(): string {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let id = '';
    for (let i = 0; i < 12; i++) {
      id += chars[Math.floor(this.seededRandom() * chars.length)];
    }
    return id;
  }

  private generateStore(): Store {
    return {
      id: 'store_001',
      name: 'Urban Threads',
      currency: 'USD'
    };
  }

  private generateCategories(): Category[] {
    return this.categoryNames.map((name, index) => ({
      id: `cat_${String(index + 1).padStart(3, '0')}`,
      name
    }));
  }

  private generateProducts(): Product[] {
    const products: Product[] = [];
    const productsPerCategory = 50;

    for (const category of this.categories) {
      const prefixes = this.productPrefixes[category.name] || ['Standard'];
      const suffixes = this.productSuffixes[category.name] || ['Item'];

      for (let i = 0; i < productsPerCategory; i++) {
        const prefix = this.pickRandom(prefixes);
        const suffix = this.pickRandom(suffixes);
        const colorOrStyle = this.pickRandom(['Black', 'White', 'Navy', 'Gray', 'Red', 'Blue', 'Green', 'Brown', 'Beige', 'Pink']);

        const price = this.seededRandomFloat(15, 299);
        const costMultiplier = this.seededRandomFloat(0.4, 0.6);

        products.push({
          id: `prod_${this.generateId()}`,
          storeId: this.store.id,
          categoryId: category.id,
          name: `${prefix} ${colorOrStyle} ${suffix}`,
          price: Math.round(price * 100) / 100,
          costPrice: Math.round(price * costMultiplier * 100) / 100
        });
      }
    }

    return products;
  }

  private generateCustomers(): Customer[] {
    const customers: Customer[] = [];
    const now = new Date();

    for (let i = 0; i < 1000; i++) {
      const firstName = this.pickRandom(this.firstNames);
      const lastName = this.pickRandom(this.lastNames);
      const daysAgo = this.seededRandomInt(0, 365);
      const createdAt = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);

      customers.push({
        id: `cust_${this.generateId()}`,
        storeId: this.store.id,
        name: `${firstName} ${lastName}`,
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@example.com`,
        createdAt: createdAt.toISOString()
      });
    }

    return customers;
  }

  private generateOrders(): Order[] {
    const orders: Order[] = [];
    const now = new Date();
    const statuses: Array<'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'> =
      ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    const statusWeights = [5, 10, 20, 60, 5]; // Weights for each status

    for (let i = 0; i < 3000; i++) {
      const daysAgo = this.seededRandomInt(0, 90);
      const createdAt = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);

      // Weighted random for line item count (favor 2-3 items)
      const lineItemWeights = [15, 35, 30, 15, 5]; // weights for 1, 2, 3, 4, 5 items
      const lineItemCount = this.weightedRandom([1, 2, 3, 4, 5], lineItemWeights);

      const lineItems: OrderLineItem[] = [];
      let orderTotal = 0;
      const usedProductIds = new Set<string>();

      for (let j = 0; j < lineItemCount; j++) {
        let product: Product;
        do {
          product = this.pickRandom(this.products);
        } while (usedProductIds.has(product.id));
        usedProductIds.add(product.id);

        const quantity = this.seededRandomInt(1, 4);
        const totalPrice = product.price * quantity;

        lineItems.push({
          productId: product.id,
          productName: product.name,
          quantity,
          unitPrice: product.price,
          totalPrice: Math.round(totalPrice * 100) / 100
        });

        orderTotal += totalPrice;
      }

      // Weighted random for status
      const status = this.weightedRandom(statuses, statusWeights);

      orders.push({
        id: `order_${this.generateId()}`,
        storeId: this.store.id,
        customerId: this.pickRandom(this.customers).id,
        status,
        lineItems,
        total: Math.round(orderTotal * 100) / 100,
        createdAt: createdAt.toISOString()
      });
    }

    return orders;
  }

  private weightedRandom<T>(items: T[], weights: number[]): T {
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    let random = this.seededRandom() * totalWeight;

    for (let i = 0; i < items.length; i++) {
      random -= weights[i];
      if (random <= 0) {
        return items[i];
      }
    }

    return items[items.length - 1];
  }
}
