# Project Rules

## Angular Component Structure

- **Always separate templates from TypeScript**: Use `templateUrl` pointing to a `.component.html` file instead of inline `template` strings.
- **Always separate styles from TypeScript**: Use `styleUrls` pointing to a `.component.scss` file instead of inline `styles` arrays.
- Component files should follow this structure:
  - `component-name.component.ts` - TypeScript logic only
  - `component-name.component.html` - Template
  - `component-name.component.scss` - Styles

## TypeScript Organization

- **Interfaces in separate files**: Place interfaces in their own `.model.ts` or `.interface.ts` files in the appropriate `models/` directory, not inline in component or service files.
  - Example: `CustomerRow` interface → `src/app/core/models/customer-row.model.ts`
  - This improves reusability and keeps files focused on a single responsibility.

## Angular Signals

- **Use signal-based inputs**: Prefer `input()` and `input.required()` over `@Input()` decorator for component inputs.
  ```typescript
  // Preferred
  storeName = input<string>();           // optional input
  data = input.required<MyData[]>();     // required input

  // Avoid
  @Input() storeName?: string;
  @Input() data!: MyData[];
  ```
- **Use signal-based outputs**: Prefer `output()` over `@Output()` decorator.
  ```typescript
  // Preferred
  selectionChange = output<Item[]>();

  // Avoid
  @Output() selectionChange = new EventEmitter<Item[]>();
  ```
- **Use signals for component state**: Prefer `signal()` over plain class properties for reactive state that affects the template.
  ```typescript
  // Preferred - reactive, works with computed()
  selectedItems = signal<Set<string>>(new Set());

  // Avoid - requires manual change detection, can't use computed()
  selectedItems: Set<string> = new Set();
  ```
- **Use computed() for derived values**: Never call methods from templates for derived data. Use `computed()` signals instead.
  ```typescript
  // Preferred - only recalculates when dependencies change
  activeFilters = computed(() => {
    return Array.from(this.selectedItems()).map(item => ({ id: item }));
  });
  // Template: [filters]="activeFilters()"

  // Avoid - runs on every change detection cycle
  getActiveFilters() { return [...]; }
  // Template: [filters]="getActiveFilters()"
  ```

# Project Guidelines

## Code Quality

### Time & Space Complexity

Always consider time and space complexity when writing code:

- **Prefer efficient data structures**: Use `Map` or `Set` for lookups instead of array searches. O(1) lookup beats O(n) search.
- **Avoid nested loops over the same data**: O(n²) operations should be refactored to O(n) where possible.
- **Memoize expensive computations**: Use framework-appropriate memoization (`useMemo`, `computed`, `@memo`, etc.) for derived data.
- **Prevent memory leaks**: Always clean up subscriptions, timers, and event listeners.
- **Be mindful of bundle size**: Import only what's needed, avoid loading entire libraries for single functions.

When suggesting refactorings or writing new code, optimize by default - don't write inefficient code that "works" when a better approach exists.
