import AsyncStorage from '@react-native-async-storage/async-storage';

const WISHLIST_KEY = 'wishlist';

export const addToWishlist = async (productId: number): Promise<boolean> => {
  try {
    const wishlistData = await AsyncStorage.getItem(WISHLIST_KEY);
    const wishlist: number[] = wishlistData ? JSON.parse(wishlistData) : [];
    
    if (!wishlist.includes(productId)) {
      wishlist.push(productId);
      await AsyncStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
      return true;
    }
    return false;
  } catch (error) {
    console.error('Failed to add to wishlist:', error);
    return false;
  }
};

export const removeFromWishlist = async (productId: number): Promise<boolean> => {
  try {
    const wishlistData = await AsyncStorage.getItem(WISHLIST_KEY);
    const wishlist: number[] = wishlistData ? JSON.parse(wishlistData) : [];
    
    const updatedWishlist = wishlist.filter(id => id !== productId);
    await AsyncStorage.setItem(WISHLIST_KEY, JSON.stringify(updatedWishlist));
    return true;
  } catch (error) {
    console.error('Failed to remove from wishlist:', error);
    return false;
  }
};

export const isInWishlist = async (productId: number): Promise<boolean> => {
  try {
    const wishlistData = await AsyncStorage.getItem(WISHLIST_KEY);
    const wishlist: number[] = wishlistData ? JSON.parse(wishlistData) : [];
    return wishlist.includes(productId);
  } catch (error) {
    console.error('Failed to check wishlist:', error);
    return false;
  }
};

export const getWishlistCount = async (): Promise<number> => {
  try {
    const wishlistData = await AsyncStorage.getItem(WISHLIST_KEY);
    const wishlist: number[] = wishlistData ? JSON.parse(wishlistData) : [];
    return wishlist.length;
  } catch (error) {
    console.error('Failed to get wishlist count:', error);
    return 0;
  }
};

export const clearWishlist = async (): Promise<boolean> => {
  try {
    await AsyncStorage.removeItem(WISHLIST_KEY);
    return true;
  } catch (error) {
    console.error('Failed to clear wishlist:', error);
    return false;
  }
};
