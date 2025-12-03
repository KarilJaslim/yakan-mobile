import { StyleSheet, Dimensions, Platform } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Detect small screens
export const IS_SMALL_DEVICE = SCREEN_WIDTH < 375;
export const IS_IPHONE_X = SCREEN_HEIGHT >= 812;

export const GlobalStyles = StyleSheet.create({
  // Safe container for all screens
  safeContainer: {
    flex: 1,
    width: '100%',
    maxWidth: SCREEN_WIDTH,
  },
  
  // Centered content
  centeredContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: IS_SMALL_DEVICE ? 12 : 16,
  },
  
  // Button base style
  buttonBase: {
    minHeight: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    width: '100%',
  },
  
  // Full width button
  buttonFullWidth: {
    width: '100%',
    maxWidth: SCREEN_WIDTH - 32,
  },
  
  // Card container
  cardContainer: {
    width: '100%',
    maxWidth: SCREEN_WIDTH - 32,
    borderRadius: 16,
    padding: IS_SMALL_DEVICE ? 12 : 16,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  
  // Input field
  inputField: {
    width: '100%',
    minHeight: 48,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: IS_SMALL_DEVICE ? 14 : 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  
  // Spacing
  spacingSmall: {
    marginBottom: 8,
  },
  spacingMedium: {
    marginBottom: 16,
  },
  spacingLarge: {
    marginBottom: 24,
  },
});

export default GlobalStyles;
