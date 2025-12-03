import { Platform } from 'react-native';

// Touch event utilities to prevent responder warnings
export class TouchEventManager {
  private static activeTouches = new Set<number>();

  // Register touch start
  static registerTouchStart(identifier: number): void {
    this.activeTouches.add(identifier);
  }

  // Register touch end
  static registerTouchEnd(identifier: number): void {
    this.activeTouches.delete(identifier);
  }

  // Check if touch is active
  static isTouchActive(identifier: number): boolean {
    return this.activeTouches.has(identifier);
  }

  // Get active touch count
  static getActiveTouchCount(): number {
    return this.activeTouches.size;
  }

  // Clear all active touches (useful for cleanup)
  static clearAllTouches(): void {
    this.activeTouches.clear();
  }

  // Platform-specific touch handling
  static getTouchProps(): any {
    if (Platform.OS === 'web') {
      return {
        // Web-specific touch handling to prevent warnings
        onTouchStart: (e: any) => {
          if (e.touches && e.touches[0]) {
            this.registerTouchStart(e.touches[0].identifier);
          }
        },
        onTouchEnd: (e: any) => {
          if (e.changedTouches && e.changedTouches[0]) {
            this.registerTouchEnd(e.changedTouches[0].identifier);
          }
        },
      };
    }
    return {};
  }
}

// Enhanced TouchableOpacity with better touch handling
export interface SafeTouchableProps {
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  style?: any;
  children?: React.ReactNode;
  delayPressIn?: number;
  delayPressOut?: number;
  delayLongPress?: number;
  activeOpacity?: number;
  pointerEvents?: 'box-none' | 'none' | 'box-only' | 'auto';
}

export const createSafeTouchableProps = (props: SafeTouchableProps) => {
  const baseProps = {
    onPress: props.onPress,
    onLongPress: props.onLongPress,
    disabled: props.disabled,
    style: props.style,
    delayPressIn: props.delayPressIn || 50,
    delayPressOut: props.delayPressOut || 100,
    delayLongPress: props.delayLongPress || 500,
    activeOpacity: props.activeOpacity || 0.8,
  };

  // Add web-specific touch handling and pointerEvents
  if (Platform.OS === 'web') {
    return {
      ...baseProps,
      style: props.style,
      pointerEvents: props.pointerEvents || 'auto',
      ...TouchEventManager.getTouchProps(),
    };
  }

  return {
    ...baseProps,
    style: props.style,
    pointerEvents: props.pointerEvents || 'auto',
  };
};

export default TouchEventManager;
