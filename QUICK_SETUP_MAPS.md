# Quick Setup Guide - Google Maps Order Tracking

## 🚀 Quick Start (5 Minutes)

### Step 1: Get Google Maps API Key (2 minutes)
1. Visit: https://console.cloud.google.com/google/maps-apis
2. Create a new project (or select existing)
3. Click "Enable APIs and Services"
4. Enable these APIs:
   - ✅ Maps SDK for Android
   - ✅ Maps SDK for iOS  
   - ✅ Maps JavaScript API
5. Go to "Credentials" → "Create Credentials" → "API Key"
6. Copy your API key

### Step 2: Configure Your App (1 minute)
1. Open `.env` file
2. Replace `YOUR_GOOGLE_MAPS_API_KEY_HERE` with your actual API key:
   ```env
   EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=AIzaSyC...your-key-here
   ```

### Step 3: Update app.json (1 minute)
Add to your `app.json`:
```json
{
  "expo": {
    "android": {
      "config": {
        "googleMaps": {
          "apiKey": "YOUR_API_KEY_HERE"
        }
      }
    },
    "ios": {
      "config": {
        "googleMapsApiKey": "YOUR_API_KEY_HERE"
      }
    }
  }
}
```

### Step 4: Restart Your App (1 minute)
```bash
# Stop the current dev server (Ctrl+C)
# Clear cache and restart
npm start -- --clear
```

## ✅ That's It!

### How to Use
1. Open app → Go to "My Orders"
2. Tap "Track" on any order
3. In the tracking modal, tap "🗺️ View on Map"
4. See your order location on Google Maps!

## 🎯 What You Get

### Features
- 📍 Real-time order location on map
- 🗺️ Visual route from warehouse to delivery
- 📦 Timeline waypoints with markers
- 🏠 Delivery destination marker
- 📊 Collapsible details panel
- 🔄 Refresh tracking data
- ✨ Smooth animations

### UI Elements
- **Map View**: Interactive Google Maps
- **Markers**: Package location, delivery address, waypoints
- **Route**: Blue dashed line showing delivery path
- **Details Panel**: Swipe up/down for order info
- **Status Badge**: Color-coded order status

## 🔧 Troubleshooting

### Map shows blank/gray screen?
- ✅ Check API key is correct in `.env`
- ✅ Verify APIs are enabled in Google Cloud Console
- ✅ Restart the app after changing `.env`

### "View on Map" button not working?
- ✅ Make sure you have an active order with tracking data
- ✅ Check console for any errors
- ✅ Verify `react-native-maps` is installed

### Need help?
Check `GOOGLE_MAPS_ORDER_TRACKING.md` for detailed documentation.

## 📱 Test It Now!

1. Create a test order (or use existing)
2. Navigate to "My Orders"
3. Tap "Track" button
4. Tap "View on Map" button
5. Explore the interactive map!

## 🎨 Customization

Want to change colors or styling? Edit:
- `src/components/OrderMapTrackingScreen.tsx` - Map screen styles
- Status colors in `getStatusColor()` function
- Marker colors in `getMarkerColor()` function

## 📚 Learn More

- Full documentation: `GOOGLE_MAPS_ORDER_TRACKING.md`
- React Native Maps: https://github.com/react-native-maps/react-native-maps
- Google Maps Platform: https://developers.google.com/maps

---

**Ready to track orders on the map! 🎉**
