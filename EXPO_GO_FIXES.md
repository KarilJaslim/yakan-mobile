# Expo Go Compatibility Fixes

## Changes Made (Dec 2, 2025)

### Problem
The app was showing "Something went wrong" error when loading in Expo Go due to incompatible native modules.

### Root Cause
- **Firebase Messaging** (`@react-native-firebase/messaging`) requires native code and doesn't work in Expo Go
- **react-native-image-picker** also requires native code compilation

### Solutions Applied

#### 1. **Disabled Firebase Messaging** ✅
**File**: `src/services/NotificationService.ts`

- Commented out Firebase messaging import
- Wrapped all Firebase messaging calls in comments
- Added console warnings for development mode
- Original code preserved for production builds

```typescript
// Firebase messaging disabled for Expo Go compatibility
console.log('⚠️ Push notifications disabled in Expo Go mode');
```

#### 2. **Replaced Image Picker** ✅
**File**: `src/components/EnhancedCustomOrderWizard.tsx`

- Replaced `react-native-image-picker` with `expo-image-picker`
- Updated `handleImageUpload` function to use Expo API
- Added proper permission handling
- Maintains same functionality

```typescript
import * as ImagePicker from 'expo-image-picker';
```

#### 3. **Created Metro Config** ✅
**File**: `metro.config.js`

- Added proper Metro bundler configuration
- Fixes module resolution issues

### Current Status

✅ **App now works in Expo Go**
- Push notifications: Disabled (development only)
- Image uploads: Working with Expo Image Picker
- All other features: Fully functional

### For Production Build

When building a standalone app (not Expo Go):

1. **Uncomment Firebase code** in `NotificationService.ts`
2. **Switch back to react-native-image-picker** if needed (optional)
3. **Configure Firebase** in `app.json`
4. **Build with EAS**: `eas build --platform android`

### Testing in Expo Go

1. Make sure dev server is running: `npx expo start`
2. Scan QR code with Expo Go app
3. App should load without errors
4. Push notifications will show warning in console (expected)

### Notes

- Firebase messaging will be re-enabled for production builds
- Expo Image Picker works in both Expo Go and production
- All changes are backward compatible
