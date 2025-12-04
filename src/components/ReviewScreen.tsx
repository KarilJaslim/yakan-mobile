import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
  FlatList,
  Dimensions
} from 'react-native';
import { ProductReview } from '../services/apiTypes';
import api from '../services/api';

interface ReviewScreenProps {
  productId: number;
  productName: string;
  onBack: () => void;
  userHasPurchased?: boolean;
}

const { width: screenWidth } = Dimensions.get('window');

const ReviewScreen: React.FC<ReviewScreenProps> = ({
  productId,
  productName,
  onBack,
  userHasPurchased = false
}) => {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [editingReview, setEditingReview] = useState<ProductReview | null>(null);

  useEffect(() => {
    loadReviews();
  }, [productId]);

  const loadReviews = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/products/${productId}/reviews`);
      if (response.data.success) {
        setReviews(response.data.data);
      }
    } catch (error: any) {
      console.error('Failed to load reviews:', error.message);
      Alert.alert('Error', 'Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReview = async () => {
    if (rating === 0) {
      Alert.alert('Error', 'Please select a rating');
      return;
    }

    if (comment.trim().length < 10) {
      Alert.alert('Error', 'Please write at least 10 characters for your review');
      return;
    }

    try {
      setSubmitting(true);
      const reviewData = { rating, comment: comment.trim() };

      let response;
      if (editingReview) {
        response = await api.put(`/reviews/${editingReview.id}`, reviewData);
      } else {
        response = await api.post(`/products/${productId}/reviews`, reviewData);
      }

      if (response.data.success) {
        Alert.alert('Success', editingReview ? 'Review updated successfully!' : 'Review submitted successfully!');
        setShowReviewModal(false);
        setRating(0);
        setComment('');
        setEditingReview(null);
        loadReviews();
      } else {
        Alert.alert('Error', 'Failed to submit review');
      }
    } catch (error: any) {
      console.error('Failed to submit review:', error.message);
      Alert.alert('Error', error.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditReview = (review: ProductReview) => {
    setEditingReview(review);
    setRating(review.rating);
    setComment(review.comment);
    setShowReviewModal(true);
  };

  const handleDeleteReview = (review: ProductReview) => {
    Alert.alert(
      'Delete Review',
      'Are you sure you want to delete this review?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await api.delete(`/reviews/${review.id}`);
              if (response.data.success) {
                Alert.alert('Success', 'Review deleted successfully!');
                loadReviews();
              } else {
                Alert.alert('Error', 'Failed to delete review');
              }
            } catch (error: any) {
              console.error('Failed to delete review:', error.message);
              Alert.alert('Error', 'Failed to delete review');
            }
          }
        }
      ]
    );
  };

  const renderStar = (starNumber: number, interactive = false) => {
    const filled = starNumber <= rating;
    return (
      <TouchableOpacity
        key={starNumber}
        onPress={() => interactive && setRating(starNumber)}
        disabled={!interactive}
        style={interactive ? styles.starButton : null}
      >
        <Text style={[
          styles.star,
          filled ? styles.starFilled : styles.starEmpty,
          interactive && styles.starInteractive
        ]}>
          {filled ? '★' : '☆'}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderReviewItem = ({ item }: { item: ProductReview }) => (
    <View style={styles.reviewItem}>
      <View style={styles.reviewHeader}>
        <View style={styles.reviewUserInfo}>
          <Text style={styles.reviewUserName}>{item.user_name}</Text>
          <View style={styles.reviewRating}>
            {[1, 2, 3, 4, 5].map(star => renderStar(star))}
          </View>
        </View>
        <Text style={styles.reviewDate}>
          {new Date(item.created_at).toLocaleDateString()}
        </Text>
      </View>
      
      <Text style={styles.reviewComment}>{item.comment}</Text>
      
      {item.verified_purchase && (
        <View style={styles.verifiedBadge}>
          <Text style={styles.verifiedText}>✓ Verified Purchase</Text>
        </View>
      )}
      
      <View style={styles.reviewActions}>
        <TouchableOpacity
          style={styles.helpfulButton}
          onPress={() => api.post(`/reviews/${item.id}/helpful`)}
        >
          <Text style={styles.helpfulText}>👍 Helpful</Text>
        </TouchableOpacity>
        
        {editingReview?.id === item.id && (
          <>
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => handleEditReview(item)}
            >
              <Text style={styles.editButtonText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => handleDeleteReview(item)}
            >
              <Text style={styles.deleteButtonText}>Delete</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );

  const renderReviewModal = () => (
    <Modal
      visible={showReviewModal}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowReviewModal(false)}>
            <Text style={styles.cancelButton}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>
            {editingReview ? 'Edit Review' : 'Write a Review'}
          </Text>
          <TouchableOpacity onPress={handleSubmitReview} disabled={submitting}>
            <Text style={[styles.submitButton, submitting && styles.submitButtonDisabled]}>
              {submitting ? 'Submitting...' : 'Submit'}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          <Text style={styles.productName}>{productName}</Text>
          
          <Text style={styles.ratingLabel}>Your Rating</Text>
          <View style={styles.ratingInput}>
            {[1, 2, 3, 4, 5].map(star => renderStar(star, true))}
          </View>
          
          <Text style={styles.commentLabel}>Your Review</Text>
          <TextInput
            style={styles.commentInput}
            placeholder="Share your experience with this product..."
            value={comment}
            onChangeText={setComment}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
          />
          
          <Text style={styles.characterCount}>
            {comment.length}/500 characters
          </Text>
        </ScrollView>
      </View>
    </Modal>
  );

  const calculateAverageRating = () => {
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, review) => acc + review.rating, 0);
    return sum / reviews.length;
  };

  const getRatingDistribution = () => {
    const distribution = [0, 0, 0, 0, 0];
    reviews.forEach(review => {
      distribution[review.rating - 1]++;
    });
    return distribution;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#800000" />
        <Text style={styles.loadingText}>Loading reviews...</Text>
      </View>
    );
  }

  const averageRating = calculateAverageRating();
  const ratingDistribution = getRatingDistribution();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Reviews</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        {/* Rating Summary */}
        <View style={styles.ratingSummary}>
          <View style={styles.averageRatingContainer}>
            <Text style={styles.averageRating}>{averageRating ? averageRating.toFixed(1) : '0.0'}</Text>
            <View style={styles.averageStars}>
              {[1, 2, 3, 4, 5].map(star => renderStar(star))}
            </View>
            <Text style={styles.totalReviews}>{reviews.length} reviews</Text>
          </View>
          
          <View style={styles.ratingBars}>
            {[5, 4, 3, 2, 1].map(rating => {
              const count = ratingDistribution[rating - 1];
              const percentage = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
              return (
                <View key={rating} style={styles.ratingBarRow}>
                  <Text style={styles.ratingBarLabel}>{rating}★</Text>
                  <View style={styles.ratingBarContainer}>
                    <View style={[styles.ratingBar, { width: `${percentage}%` }]} />
                  </View>
                  <Text style={styles.ratingBarCount}>{count}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Write Review Button */}
        {userHasPurchased && (
          <TouchableOpacity
            style={styles.writeReviewButton}
            onPress={() => setShowReviewModal(true)}
          >
            <Text style={styles.writeReviewText}>✍️ Write a Review</Text>
          </TouchableOpacity>
        )}

        {/* Reviews List */}
        <FlatList
          data={reviews}
          renderItem={renderReviewItem}
          keyExtractor={(item) => item.id.toString()}
          scrollEnabled={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateIcon}>📝</Text>
              <Text style={styles.emptyStateTitle}>No reviews yet</Text>
              <Text style={styles.emptyStateText}>
                Be the first to share your experience with this product!
              </Text>
            </View>
          }
        />
      </ScrollView>

      {renderReviewModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6c757d',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  backButton: {
    fontSize: 24,
    fontWeight: '600',
    color: '#2c3e50',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  ratingSummary: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  averageRatingContainer: {
    alignItems: 'center',
    paddingRight: 20,
    borderRightWidth: 1,
    borderRightColor: '#e9ecef',
  },
  averageRating: {
    fontSize: 48,
    fontWeight: '800',
    color: '#800000',
  },
  averageStars: {
    flexDirection: 'row',
    marginVertical: 8,
  },
  totalReviews: {
    fontSize: 14,
    color: '#6c757d',
  },
  ratingBars: {
    flex: 1,
    paddingLeft: 20,
  },
  ratingBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  ratingBarLabel: {
    width: 20,
    fontSize: 12,
    color: '#6c757d',
  },
  ratingBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#e9ecef',
    borderRadius: 4,
    marginHorizontal: 8,
  },
  ratingBar: {
    height: '100%',
    backgroundColor: '#ffc107',
    borderRadius: 4,
  },
  ratingBarCount: {
    fontSize: 12,
    color: '#6c757d',
    width: 20,
    textAlign: 'right',
  },
  writeReviewButton: {
    backgroundColor: '#e74c3c',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  writeReviewText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  reviewItem: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  reviewUserInfo: {
    flex: 1,
  },
  reviewUserName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 4,
  },
  reviewRating: {
    flexDirection: 'row',
  },
  reviewDate: {
    fontSize: 12,
    color: '#6c757d',
  },
  reviewComment: {
    fontSize: 14,
    color: '#2c3e50',
    lineHeight: 20,
    marginBottom: 12,
  },
  verifiedBadge: {
    backgroundColor: '#d4edda',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  verifiedText: {
    fontSize: 12,
    color: '#155724',
    fontWeight: '600',
  },
  reviewActions: {
    flexDirection: 'row',
    gap: 12,
  },
  helpfulButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  helpfulText: {
    fontSize: 12,
    color: '#6c757d',
  },
  editButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#007bff',
    borderRadius: 8,
  },
  editButtonText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  deleteButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#dc3545',
    borderRadius: 8,
  },
  deleteButtonText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#6c757d',
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'white',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  cancelButton: {
    fontSize: 16,
    color: '#6c757d',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
  },
  submitButton: {
    fontSize: 16,
    color: '#800000',
    fontWeight: '600',
  },
  submitButtonDisabled: {
    color: '#6c757d',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  productName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 20,
  },
  ratingLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 12,
  },
  ratingInput: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  starButton: {
    padding: 4,
  },
  star: {
    fontSize: 32,
    color: '#e9ecef',
  },
  starInteractive: {
    marginHorizontal: 4,
  },
  starFilled: {
    color: '#ffc107',
  },
  starEmpty: {
    color: '#e9ecef',
  },
  commentLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 12,
  },
  commentInput: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 8,
  },
  characterCount: {
    fontSize: 12,
    color: '#6c757d',
    textAlign: 'right',
  },
});

export default ReviewScreen;
