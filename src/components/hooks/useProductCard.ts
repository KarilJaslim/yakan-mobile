import { useState } from 'react';
import { Alert } from 'react-native';
import { cartApi } from '../../services/apiEndpoints';

interface UseProductCardReturn {
  addingToCart: number | null;
  handleAddToCart: (productId: number, productName: string) => Promise<void>;
  handleBuyNow: (productId: number, productName: string) => Promise<void>;
}

export const useProductCard = (): UseProductCardReturn => {
  const [addingToCart, setAddingToCart] = useState<number | null>(null);

  const handleAddToCart = async (productId: number, productName: string) => {
    setAddingToCart(productId);
    try {
      await cartApi.addToCart(productId, 1);
      Alert.alert('Success', `${productName} added to cart`);
    } catch (error) {
      Alert.alert('Error', 'Failed to add product to cart');
    } finally {
      setAddingToCart(null);
    }
  };

  const handleBuyNow = async (productId: number, productName: string) => {
    setAddingToCart(productId);
    try {
      await cartApi.addToCart(productId, 1);
      Alert.alert('Success', `${productName} added for checkout`);
    } catch (error) {
      Alert.alert('Error', 'Failed to process buy now');
    } finally {
      setAddingToCart(null);
    }
  };

  return {
    addingToCart,
    handleAddToCart,
    handleBuyNow,
  };
};
