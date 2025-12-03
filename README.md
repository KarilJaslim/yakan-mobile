# Yakan Ecommerce Mobile App

A modern React Native ecommerce application for Yakan products, built with Expo and TypeScript. This mobile app provides a seamless shopping experience with features like product browsing, cart management, custom orders, and real-time order tracking.

## 🚀 Features

- **Product Catalog**: Browse and search Yakan products with categories and filters
- **Shopping Cart**: Add/remove items, update quantities, and calculate totals
- **Custom Orders**: Design and order custom Yakan products with the wizard interface
- **Order Management**: Track orders, view history, and receive notifications
- **User Authentication**: Secure login and registration with token-based auth
- **Responsive Design**: Optimized for both mobile and tablet devices
- **Offline Support**: Image caching and local storage for better performance
- **Error Handling**: Comprehensive error boundaries and user-friendly error messages

## 📱 Screens

- **Authentication**: Login and Registration screens
- **Product Catalog**: Browse products with search and filtering
- **Product Details**: View detailed product information
- **Shopping Cart**: Manage cart items and checkout
- **Custom Orders**: Create custom Yakan designs
- **Order Tracking**: Monitor order status and delivery
- **Profile**: User profile and settings

## 🛠 Tech Stack

- **Framework**: React Native 0.81.5 with Expo 54
- **Language**: TypeScript
- **Navigation**: React Navigation (Stack and Bottom Tabs)
- **State Management**: React Context API
- **HTTP Client**: Axios with interceptors
- **Storage**: AsyncStorage for local data persistence
- **UI Components**: React Native Paper
- **Image Handling**: Custom image caching system
- **Testing**: Jest and React Native Testing Library (planned)

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **Expo CLI** (`npm install -g expo-cli`)
- **Expo Go** app on your mobile device (for development)
- **Android Studio** or **Xcode** (for emulator testing)

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd yakan-mobile
```

### 2. Install Dependencies

```bash
npm install
# or
yarn install
```

### 3. Environment Setup

Create a `.env` file in the root directory:

```env
# API Configuration
EXPO_PUBLIC_API_URL=http://your-laravel-server:8000/api/v1

# Environment (development, staging, production)
NODE_ENV=development

# Optional: Enable debug logging
EXPO_PUBLIC_DEBUG=true
```

### 4. Start Development Server

```bash
npm start
# or
expo start
```

This will start the Metro bundler and show you a QR code.

### 5. Run on Device/Emulator

**Option 1: Expo Go App**
1. Open the Expo Go app on your mobile device
2. Scan the QR code shown in the terminal
3. The app will load and refresh automatically

**Option 2: Android Emulator**
```bash
npm run android
# or
expo start --android
```

**Option 3: iOS Simulator**
```bash
npm run ios
# or
expo start --ios
```

**Option 4: Web Browser**
```bash
npm run web
# or
expo start --web
```

## 🔧 Configuration

### API Configuration

The app automatically detects the API URL based on the environment:

- **Development**: Tries common local network IPs (192.168.x.x, localhost)
- **Staging**: Uses staging API URL
- **Production**: Uses production API URL

You can override this by setting `EXPO_PUBLIC_API_URL` in your environment.

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `EXPO_PUBLIC_API_URL` | Backend API URL | Auto-detected |
| `NODE_ENV` | Environment | `development` |
| `EXPO_PUBLIC_DEBUG` | Enable debug logging | `true` in dev |

## 📁 Project Structure

```
src/
├── components/          # React components
│   ├── screens/        # Screen components
│   ├── ErrorBoundary.tsx  # Error boundary component
│   └── index.ts        # Component exports
├── config/             # Configuration files
│   └── environment.ts  # Environment management
├── contexts/          # React contexts
├── hooks/              # Custom React hooks
├── services/           # API services
│   ├── api.ts         # Axios configuration
│   └── apiTypes.ts    # TypeScript types
├── utils/              # Utility functions
│   ├── ErrorHandler.ts  # Error handling utility
│   └── ImageCache.ts   # Image caching system
└── __tests__/          # Test files (planned)
```

## 🔌 Backend Integration

This mobile app is designed to work with the Yakan Ecommerce Laravel backend. Ensure your backend server is running and accessible:

1. **Local Development**: Make sure your Laravel server is running on port 8000
2. **Network Access**: Ensure your mobile device can reach the backend server
3. **API Endpoints**: Verify all API endpoints are accessible and return proper responses

### API Endpoints Used

- `GET /api/v1/user` - Get current user
- `POST /api/v1/login` - User authentication
- `POST /api/v1/register` - User registration
- `GET /api/v1/products` - Get products list
- `GET /api/v1/cart` - Get cart items
- `POST /api/v1/orders` - Create order

## 🧪 Testing (Planned)

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## 📱 Building for Production

### Create Development Build

```bash
expo install --fix
expo prebuild --clear
expo run:android
expo run:ios
```

### Build for App Store/Play Store

```bash
# Build for Android
expo build:android

# Build for iOS
expo build:ios
```

## 🐛 Troubleshooting

### Common Issues

1. **Network Connection Issues**
   - Ensure your device and development machine are on the same network
   - Check firewall settings
   - Try using the device's IP address instead of localhost

2. **Metro Bundler Issues**
   - Clear Metro cache: `expo start -c`
   - Reset node_modules: `rm -rf node_modules && npm install`

3. **API Connection Errors**
   - Verify backend server is running
   - Check API URL in environment configuration
   - Ensure CORS is properly configured on backend

4. **Image Loading Issues**
   - Check image URLs are accessible
   - Verify image caching permissions
   - Clear app cache if needed

### Debug Mode

Enable debug logging by setting `EXPO_PUBLIC_DEBUG=true` in your environment or by checking the environment configuration in the app.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Support

For support and questions:

- Create an issue in the repository
- Contact the development team
- Check the troubleshooting section above

## 🔮 Roadmap

- [ ] Complete Jest testing setup
- [ ] Add push notifications
- [ ] Implement offline mode
- [ ] Add biometric authentication
- [ ] Performance optimizations
- [ ] Dark mode support
- [ ] Internationalization

---

**Built with ❤️ for Yakan Ecommerce**
