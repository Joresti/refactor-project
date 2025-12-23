# MerchantHub - Project Conventions

## Angular Component Structure

Always separate component templates from TypeScript files:

- Use `templateUrl` instead of inline `template`
- Component files: `component-name.component.ts`
- Template files: `component-name.component.html`
- Style files: `component-name.component.scss` (if needed)

Example:
```typescript
@Component({
  selector: 'app-example',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './example.component.html',
  styleUrl: './example.component.scss'
})
```

## Tech Stack

- Angular 19 with standalone components
- Tailwind CSS for styling
- Angular control flow syntax (`@if`, `@for`, `@switch`)
- No external UI component libraries

## Code Style

- Use TypeScript strict mode
- Prefer `readonly` for immutable properties
- Use Angular signals where appropriate for reactive state
- Services should be provided in root (`providedIn: 'root'`)

## File Organization

```
src/app/
├── core/
│   ├── models/      # TypeScript interfaces
│   └── services/    # Injectable services
├── dashboard/       # Dashboard feature
├── orders/          # Orders feature
├── app.component.ts
├── app.config.ts
└── app.routes.ts
```

## Routing

- Routes defined in `app.routes.ts`
- Use `RouterLink` for navigation
- Lazy loading for feature modules when appropriate
