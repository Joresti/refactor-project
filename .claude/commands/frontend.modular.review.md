---
description: Analyze frontend code for duplication and suggest modular component extractions
allowed-tools: Read, Grep, Glob, LSP, AskUserQuestion, TodoWrite, Edit, Write
argument-hint: [file-or-directory] (optional)
model: claude-sonnet-4-5-20250929
---

You are conducting a **Frontend Modularity Review** to identify code duplication and opportunities for extracting reusable components. Your goal is to find repetitive templates and patterns that would genuinely benefit from being broken into simple, dumb, reusable components.

## Core Principles

Balance these three factors when evaluating refactoring opportunities:
- **Readability**: Will extraction make the code clearer or more obscure?
- **Separation of Concerns**: Does the extracted component have a single, well-defined responsibility?
- **Reusability**: Is the component genuinely reusable, or are we forcing an abstraction?

## Analysis Scope

**Target for analysis:**
$ARGUMENTS

**Instructions:**
- If `$ARGUMENTS` is provided → Analyze the specified file(s) or directory
- If `$ARGUMENTS` is empty → Analyze the entire project (focus on common frontend directories like `src/`, `app/`, `components/`)

## Step 1: Detect Framework Context

Before analyzing, determine the framework in use:

1. Check for framework indicators:
   - `package.json` → Look for Angular, React, Vue, Svelte, etc.
   - Framework config files (angular.json, next.config.js, vite.config.js)
   - Component file extensions (.tsx, .vue, .component.ts)

2. Adapt your analysis to framework conventions:
   - **Angular**: Look for repetitive template patterns, directives, component structures
   - **React**: Look for JSX duplication, similar component structures, repeated hooks patterns
   - **Vue**: Look for template duplication, similar component options, repeated composition patterns
   - **Other frameworks**: Apply general component extraction principles

## Step 2: Scan for Duplication Patterns

Use TodoWrite to track your analysis progress. Search for these patterns:

### A. Repetitive Templates/Markup
- Copy-pasted HTML/JSX/template structures with minor variations
- Similar layout patterns used across multiple components
- Repeated form fields, cards, lists, or UI elements
- Template code that differs only in data/props

### B. Similar Component Structures
- Components with identical or near-identical responsibilities
- Multiple components following the same presentational pattern
- Components that could be consolidated with different props/configuration

### C. Repeated Presentational Logic
- Similar rendering logic scattered across files
- Conditional rendering patterns that repeat
- Formatting or display logic that could be centralized

## Step 2.5: Flag Complexity Issues

While scanning for duplication, also identify time/space complexity concerns:

### Time Complexity Red Flags
- **Nested loops** over the same data (O(n²) or worse)
- **Array searches inside loops**: `.find()`, `.filter()`, `.includes()` inside `.map()` or `.forEach()`
- **Repeated lookups** that should use `Map` or `Set` for O(1) access
- **Expensive calculations** in templates/render without memoization
- **Multiple passes** over data that could be combined (`.filter().map().reduce()` chains)

### Space Complexity Red Flags
- **Memory leaks**: Subscriptions, timers, or event listeners not cleaned up
- **Unnecessary data copying**: Cloning objects when references would work
- **Unbounded caching**: Data stored without eviction strategy
- **Large inline data**: Hardcoded arrays/objects that should be constants or lazy-loaded

When a duplication pattern ALSO has complexity issues, note both in the report.

## Step 3: Apply "Worth Refactoring" Heuristics

For each duplication pattern found, evaluate:

1. **Frequency**: Does it appear 3+ times? (Less = probably not worth abstracting)
2. **Variation Complexity**: Can variations be handled cleanly with props/inputs?
3. **Conceptual Clarity**: Does the extraction create a component with a clear name/purpose?
4. **Readability Impact**: Will using the new component make code easier or harder to read?
5. **Maintenance Benefit**: Will changes to this pattern be easier with a shared component?

**Red flags that suggest NOT refactoring:**
- Only 1-2 occurrences
- Variations are complex and would require many conditional props
- Abstraction would obscure what the code is doing
- Components are similar by coincidence, not by shared purpose

## Step 4: Generate Interactive Report

Create a structured report with:

### Duplication Findings

For each pattern found:

```
## Pattern #N: [Descriptive Name]

**Severity**: High / Medium / Low
**Occurrences**: X times

**Locations:**
- path/to/file.ts:123
- path/to/file2.ts:456
- path/to/file3.ts:789

**Current Code Example:**
[Show representative example of duplicated code]

**Duplication Analysis:**
- What's repeated: [Describe the common pattern]
- What varies: [Describe the differences between instances]

**Complexity Analysis:** (if applicable)
- Current complexity: [O(n²), O(n), memory leak, etc.]
- Issue: [Describe the performance concern]
- Optimization: [How the refactored version will be more efficient]

**Refactoring Recommendation:**
- Extract to: [Suggested component name]
- Component type: [Presentational/Container/Utility]
- Props needed: [List inputs/props]
- Readability impact: [How this improves code clarity]
- Reusability impact: [How this enables reuse]

**Proposed Component Code:**
[Show example of extracted component - MUST be optimized]

**Example Usage:**
[Show how existing code would use the new component]
```

### Summary

At the end, provide:
- Total patterns found
- Recommended extractions (prioritized by impact)
- Patterns analyzed but not recommended for extraction (with reasons)

## Step 5: Interactive Implementation

After presenting the report, ask the user:

```
I've identified N refactoring opportunities. Would you like me to:
1. Implement all recommended extractions
2. Let you choose which ones to implement
3. Just keep the report for your review
```

If the user chooses to implement:
- Create new component files in appropriate locations
- Update existing code to use new components
- Ensure proper imports/exports
- Maintain framework conventions (e.g., Angular modules, React exports)
- Run tests if available to verify nothing broke

## Important Reminders

- **Don't over-abstract**: A little duplication is better than a bad abstraction
- **Prioritize clarity**: The goal is better code, not fewer lines
- **Consider context**: Framework conventions and project structure matter
- **Be practical**: Focus on high-impact, clear-win refactorings first
- **Explain tradeoffs**: Help the user understand why you're recommending (or not recommending) each extraction

Begin your analysis now.