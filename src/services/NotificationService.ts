import { Alert, Platform, PermissionsAndroid, ToastAndroid, PushNotificationIOS } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ordersApi } from './apiEndpoints';
// Firebase messaging is not compatible with Expo Go - disabled for development
// import messaging from '@react-native-firebase/messaging';

export interface NotificationData {
  id: string;
  title: string;
  message: string;
  type: 'order_status' | 'payment' | 'delivery' | 'promotion' | 'review' | 'general';
  orderId?: number;
  productId?: number;
  timestamp: string;
  read: boolean;
  imageUrl?: string;
  actionUrl?: string;
  priority?: 'high' | 'normal' | 'low';
}

export interface PushNotificationSettings {
  enabled: boolean;
  orderUpdates: boolean;
  promotions: boolean;
  reviews: boolean;
  quietHours: {
    enabled: boolean;
    start: string; // HH:mm format
    end: string;   // HH:mm format
  };
}

// Type declarations for FCM messaging
interface RemoteMessage {
  data?: Record<string, string>;
  notification?: {
    title?: string;
    body?: string;
  };
  messageId?: string;
  from?: string;
  sentTime?: number;
  ttl?: number;
}

interface FCMToken {
  token: string;
}

// Type for the token parameter from onTokenRefresh
type TokenRefreshCallback = (token: string) => void;

export class NotificationService {
  private static instance: NotificationService;
  private isInitialized = false;
  private notificationListeners: Array<(notification: NotificationData) => void> = [];
  private pushToken: string | null = null;
  private settings: PushNotificationSettings = {
    enabled: true,
    orderUpdates: true,
    promotions: true,
    reviews: true,
    quietHours: {
      enabled: false,
      start: '22:00',
      end: '08:00'
    }
  };

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Load settings
      await this.loadSettings();
      
      // Request permissions for basic notifications
      const hasPermission = await this.requestPermissions();
      
      if (hasPermission) {
        // Initialize push notifications
        await this.initializePushNotifications();
      }
      
      this.isInitialized = true;
      console.log('Enhanced notification service initialized');
    } catch (error) {
      console.error('Failed to initialize notification service:', error);
    }
  }

  private async requestPermissions(): Promise<boolean> {
    // Firebase messaging disabled for Expo Go compatibility
    console.log('⚠️ Push notifications disabled in Expo Go mode');
    return false;
    
    /* Original Firebase code - uncomment for production build
    if (Platform.OS === 'ios') {
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;
      
      if (enabled) {
        await PushNotificationIOS.requestPermissions({
          alert: true,
          badge: true,
          sound: true,
          critical: true,
        });
      }
      return enabled;
    } else {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (error) {
        console.error('Android notification permission error:', error);
        return false;
      }
    }
    */
  }

  private async initializePushNotifications(): Promise<void> {
    // Firebase messaging disabled for Expo Go compatibility
    console.log('⚠️ Push notifications disabled in Expo Go mode');
    return;
    
    /* Original Firebase code - uncomment for production build
    try {
      const token = await messaging().getToken();
      this.pushToken = token;
      await this.savePushToken(token);
      this.setupMessageHandlers();
      
      messaging().setBackgroundMessageHandler(async remoteMessage => {
        console.log('Background message received:', remoteMessage);
        await this.handleBackgroundMessage(remoteMessage);
      });

      const initialNotification = await messaging().getInitialNotification();
      if (initialNotification) {
        await this.handleNotificationTap(initialNotification);
      }

      messaging().onNotificationOpenedApp(remoteMessage => {
        this.handleNotificationTap(remoteMessage);
      });
    } catch (error) {
      console.error('Failed to initialize push notifications:', error);
    }
    */
  }

  private setupMessageHandlers(): void {
    // Firebase messaging disabled for Expo Go compatibility
    console.log('⚠️ Message handlers disabled in Expo Go mode');
    
    /* Original Firebase code - uncomment for production build
    messaging().onMessage(async (remoteMessage: RemoteMessage) => {
      console.log('Foreground message received:', remoteMessage);
      await this.handleForegroundMessage(remoteMessage);
    });

    messaging().onTokenRefresh((token: string) => {
      console.log('FCM token refreshed:', token);
      this.pushToken = token;
      this.savePushToken(token);
    });
    */
  }

  private async handleForegroundMessage(remoteMessage: any): Promise<void> {
    const notification = this.parseRemoteMessage(remoteMessage);
    
    if (notification && this.shouldShowNotification(notification)) {
      // Show in-app notification
      this.showInAppNotification(notification);
      
      // Save to local storage
      await this.saveNotification(notification);
      
      // Notify listeners
      this.notifyListeners(notification);
    }
  }

  private async handleBackgroundMessage(remoteMessage: any): Promise<void> {
    const notification = this.parseRemoteMessage(remoteMessage);
    
    if (notification && this.shouldShowNotification(notification)) {
      // Save to local storage
      await this.saveNotification(notification);
    }
  }

  private async handleNotificationTap(remoteMessage: any): Promise<void> {
    const notification = this.parseRemoteMessage(remoteMessage);
    
    if (notification) {
      // Mark as read
      await this.markAsRead(notification.id);
      
      // Handle navigation based on notification type
      this.handleNotificationAction(notification);
    }
  }

  private parseRemoteMessage(remoteMessage: any): NotificationData | null {
    try {
      const { notification, data } = remoteMessage;
      
      return {
        id: data?.id || Date.now().toString(),
        title: notification?.title || data?.title || 'New Notification',
        message: notification?.body || data?.message || '',
        type: data?.type || 'general',
        orderId: data?.orderId ? parseInt(data.orderId) : undefined,
        productId: data?.productId ? parseInt(data.productId) : undefined,
        timestamp: new Date().toISOString(),
        read: false,
        imageUrl: data?.imageUrl,
        actionUrl: data?.actionUrl,
        priority: data?.priority || 'normal'
      };
    } catch (error) {
      console.error('Failed to parse remote message:', error);
      return null;
    }
  }

  private shouldShowNotification(notification: NotificationData): boolean {
    if (!this.settings.enabled) return false;
    
    // Check quiet hours
    if (this.settings.quietHours.enabled) {
      const now = new Date();
      const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      
      if (currentTime >= this.settings.quietHours.start || currentTime <= this.settings.quietHours.end) {
        // Only show high priority notifications during quiet hours
        return notification.priority === 'high';
      }
    }
    
    // Check notification type settings
    switch (notification.type) {
      case 'order_status':
        return this.settings.orderUpdates;
      case 'promotion':
        return this.settings.promotions;
      case 'review':
        return this.settings.reviews;
      default:
        return true;
    }
  }

  private showInAppNotification(notification: NotificationData): void {
    // Show toast or custom in-app notification
    if (Platform.OS === 'android') {
      ToastAndroid.show(notification.message, ToastAndroid.SHORT);
    } else {
      // Custom iOS notification handling
      Alert.alert(notification.title, notification.message);
    }
  }

  private handleNotificationAction(notification: NotificationData): void {
    // Handle navigation based on notification type
    switch (notification.type) {
      case 'order_status':
      case 'payment':
        if (notification.orderId) {
          // Navigate to order details
          console.log('Navigate to order:', notification.orderId);
        }
        break;
      case 'review':
        if (notification.productId) {
          // Navigate to product reviews
          console.log('Navigate to product reviews:', notification.productId);
        }
        break;
      case 'promotion':
        // Navigate to offers/promotions
        console.log('Navigate to promotions');
        break;
      default:
        // Navigate to notifications list
        console.log('Navigate to notifications list');
    }
  }

  private async savePushToken(token: string): Promise<void> {
    try {
      // Save to local storage
      await AsyncStorage.setItem('push_token', token);
      
      // Send to server
      // In a real app, you'd send this to your backend
      console.log('Push token saved:', token);
    } catch (error) {
      console.error('Failed to save push token:', error);
    }
  }

  private async saveNotification(notification: NotificationData): Promise<void> {
    try {
      const existingNotifications = await this.getNotifications();
      const updatedNotifications = [notification, ...existingNotifications];
      
      // Keep only last 50 notifications
      const limitedNotifications = updatedNotifications.slice(0, 50);
      
      await AsyncStorage.setItem('notifications', JSON.stringify(limitedNotifications));
    } catch (error) {
      console.error('Failed to save notification:', error);
    }
  }

  private async loadSettings(): Promise<void> {
    try {
      const savedSettings = await AsyncStorage.getItem('notification_settings');
      if (savedSettings) {
        this.settings = { ...this.settings, ...JSON.parse(savedSettings) };
      }
    } catch (error) {
      console.error('Failed to load notification settings:', error);
    }
  }

  async updateSettings(newSettings: Partial<PushNotificationSettings>): Promise<void> {
    try {
      this.settings = { ...this.settings, ...newSettings };
      await AsyncStorage.setItem('notification_settings', JSON.stringify(this.settings));
      
      // Update server subscription if needed
      if (this.pushToken) {
        await this.updateServerSubscription();
      }
    } catch (error) {
      console.error('Failed to update notification settings:', error);
    }
  }

  private async updateServerSubscription(): Promise<void> {
    // In a real app, you'd send the updated settings to your backend
    console.log('Updating server subscription with settings:', this.settings);
  }

  async getNotifications(): Promise<NotificationData[]> {
    try {
      const notifications = await AsyncStorage.getItem('notifications');
      return notifications ? JSON.parse(notifications) : [];
    } catch (error) {
      console.error('Failed to get notifications:', error);
      return [];
    }
  }

  async markAsRead(notificationId: string): Promise<void> {
    try {
      const notifications = await this.getNotifications();
      const updatedNotifications = notifications.map(n =>
        n.id === notificationId ? { ...n, read: true } : n
      );
      await AsyncStorage.setItem('notifications', JSON.stringify(updatedNotifications));
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  }

  async markAllAsRead(): Promise<void> {
    try {
      const notifications = await this.getNotifications();
      const updatedNotifications = notifications.map(n => ({ ...n, read: true }));
      await AsyncStorage.setItem('notifications', JSON.stringify(updatedNotifications));
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
    }
  }

  async clearNotifications(): Promise<void> {
    try {
      await AsyncStorage.removeItem('notifications');
    } catch (error) {
      console.error('Failed to clear notifications:', error);
    }
  }

  async getUnreadCount(): Promise<number> {
    try {
      const notifications = await this.getNotifications();
      return notifications.filter(n => !n.read).length;
    } catch (error) {
      console.error('Failed to get unread count:', error);
      return 0;
    }
  }

  // Public methods for sending local notifications
  async sendLocalNotification(notification: Omit<NotificationData, 'id' | 'timestamp' | 'read'>): Promise<void> {
    const fullNotification: NotificationData = {
      ...notification,
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      read: false
    };

    if (this.shouldShowNotification(fullNotification)) {
      this.showInAppNotification(fullNotification);
      await this.saveNotification(fullNotification);
      this.notifyListeners(fullNotification);
    }
  }

  // Listener management
  addNotificationListener(listener: (notification: NotificationData) => void): void {
    this.notificationListeners.push(listener);
  }

  removeNotificationListener(listener: (notification: NotificationData) => void): void {
    this.notificationListeners = this.notificationListeners.filter(l => l !== listener);
  }

  private notifyListeners(notification: NotificationData): void {
    this.notificationListeners.forEach(listener => {
      try {
        listener(notification);
      } catch (error) {
        console.error('Error in notification listener:', error);
      }
    });
  }

  getSettings(): PushNotificationSettings {
    return { ...this.settings };
  }

  getPushToken(): string | null {
    return this.pushToken;
  }

  // Static methods for backward compatibility
  static removeNotificationListener(listener: (notification: NotificationData) => void): void {
    NotificationService.getInstance().removeNotificationListener(listener);
  }

  static getNotifications(): Promise<NotificationData[]> {
    return NotificationService.getInstance().getNotifications();
  }

  static getUnreadCount(): Promise<number> {
    return NotificationService.getInstance().getUnreadCount();
  }

  static markAsRead(notificationId: string): Promise<void> {
    return NotificationService.getInstance().markAsRead(notificationId);
  }

  static clearAllNotifications(): Promise<void> {
    return NotificationService.getInstance().clearNotifications();
  }
}

// Export singleton instance
export default NotificationService.getInstance();
