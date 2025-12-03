# Quick Fix Guide - Products & UI

## Problem 1: Products Not Showing

### In phpMyAdmin, run these queries in order:

```sql
-- 1. Check current product state
SELECT id, name, category_id, status, is_active, price, stock FROM products WHERE id = 1;

-- 2. Create category if needed
INSERT INTO categories (name, slug, description, created_at, updated_at)
VALUES ('General', 'general', 'General products', NOW(), NOW())
ON DUPLICATE KEY UPDATE name=name;

-- 3. Fix the product
UPDATE products 
SET category_id = (SELECT id FROM categories WHERE slug = 'general' LIMIT 1),
    status = 'active',
    is_active = 1,
    stock = 100,
    price = 99.99
WHERE id = 1;

-- 4. Verify
SELECT p.id, p.name, p.price, p.stock, p.status, p.is_active, c.name as category
FROM products p 
LEFT JOIN categories c ON p.category_id = c.id 
WHERE p.id = 1;
```

### Test API Response

Open in browser:
```
http://192.168.254.102/yakan-ecommerce/public/api/v1/products
```

You should see JSON with your product.

---

## Problem 2: Misplaced Buttons (UI)

### Quick Fix - Restart Expo with Clean Cache

```powershell
cd c:\xampp\htdocs\yakan-mobile
npx expo start -c --lan
```

### In the app:
1. Shake device
2. Click "Reload"
3. UI should be fixed

---

## If UI Still Misaligned

The issue is likely:
1. **Screen size detection** - App thinks your screen is different size
2. **Safe area** - Notch/status bar not accounted for
3. **Keyboard pushing content** - KeyboardAvoidingView issue

### Take a screenshot and describe:
- Which screen has misplaced buttons?
- Where are they supposed to be?
- What device/screen size are you using?

---

## Expected Result

After fixes:
- ✅ Login works (already done!)
- ✅ Products show in catalog
- ✅ Buttons are properly aligned
- ✅ Can add to cart
- ✅ Can checkout

---

## Next Steps

1. Run the SQL queries above
2. Test API in browser
3. Reload mobile app
4. Navigate to Products screen
5. Pull down to refresh
6. Your product should appear!
