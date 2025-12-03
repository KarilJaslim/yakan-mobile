# Product Catalog Screen Error Fix

## Issue
The ProductCatalogScreen was crashing with a "Something went wrong" error screen in the Expo app.

## Root Cause
The error was caused by React Hook dependency issues:

1. **Animation values not using useRef**: Animation values (`fadeAnim`, `slideAnim`, `searchAnim`) were being recreated on every render instead of being memoized with `useRef`.

2. **Missing dependencies in useEffect**: The `loadProducts` and `extractCategories` functions were called in `useEffect` hooks but not included in the dependency arrays, causing React Hook warnings and potential infinite loops.

3. **Duplicate function definitions**: The functions were defined both as regular functions and needed to be wrapped in `useCallback` to prevent recreation on every render.

## Fixes Applied

### 1. Fixed Animation Values (Line 67-70)
```typescript
// Before:
const fadeAnim = new Animated.Value(0);
const slideAnim = new Animated.Value(50);
const searchAnim = new Animated.Value(0);

// After:
const fadeAnim = useRef(new Animated.Value(0)).current;
const slideAnim = useRef(new Animated.Value(50)).current;
const searchAnim = useRef(new Animated.Value(1)).current;
```

### 2. Wrapped Functions in useCallback (Line 76-170)
```typescript
// Wrapped loadProducts in useCallback
const loadProducts = useCallback(async (silent: boolean = false) => {
  // ... function body
}, []);

// Wrapped extractCategories in useCallback
const extractCategories = useCallback(() => {
  // ... function body
}, [products]);
```

### 3. Added Dependencies to useEffect Hooks
```typescript
// Initial load
useEffect(() => {
  loadProducts();
}, [loadProducts]);

// Auto-refresh on foreground
useEffect(() => {
  const subscription = AppState.addEventListener('change', nextAppState => {
    if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
      loadProducts(true);
    }
    appState.current = nextAppState;
  });
  return () => subscription.remove();
}, [loadProducts]);

// Auto-refresh interval
useEffect(() => {
  refreshInterval.current = setInterval(() => {
    loadProducts(true);
  }, 30000);
  return () => {
    if (refreshInterval.current) clearInterval(refreshInterval.current);
  };
}, [loadProducts]);

// Extract categories
useEffect(() => {
  extractCategories();
}, [extractCategories]);
```

### 4. Removed Duplicate Function Definitions
Removed the duplicate `loadProducts` and `extractCategories` function definitions that were below the useCallback versions.

## Testing
After applying these fixes:
1. Restart the Expo dev server: `npx expo start --clear`
2. Reload the app in Expo Go
3. Navigate to the Product Catalog screen
4. Verify that the screen loads without errors

## Files Modified
- `src/components/ProductCatalogScreen.tsx`

## Additional Notes
- The `searchAnim` initial value was changed from `0` to `1` to prevent the search bar from being invisible on initial render
- All animation values now use `useRef` to maintain stable references across renders
- All functions used in useEffect hooks are now properly memoized with `useCallback`
- Dependencies are correctly specified in all useEffect hooks to prevent warnings and ensure proper behavior
