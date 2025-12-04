import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator, TextInput } from 'react-native';
import { trackingApi } from '../services/apiEndpoints';

interface TrackingData {
  id: number;
  tracking_number: string;
  status: string;
  created_at: string;
  estimated_delivery: string;
  current_location?: string;
  timeline: Array<{
    date: string;
    time: string;
    status: string;
    location: string;
    description: string;
  }>;
}

interface TrackOrderScreenProps {
  onBack?: () => void;
}

const TrackOrderScreen: React.FC<TrackOrderScreenProps> = ({ onBack }) => {
  const [trackingNumber, setTrackingNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [trackingData, setTrackingData] = useState<TrackingData | null>(null);
  const [error, setError] = useState('');

  const handleTrackOrder = async () => {
    if (!trackingNumber.trim()) {
      Alert.alert('Error', 'Please enter a tracking number');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      const response = await trackingApi.trackOrder(trackingNumber.trim());
      if (response.data.success) {
        setTrackingData(response.data.data);
      } else {
        setError('Order not found. Please check your tracking number.');
      }
    } catch (error: any) {
      setError('Failed to track order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'delivered': return '#27ae60';
      case 'out for delivery': return '#3498db';
      case 'in transit': return '#f39c12';
      case 'processing': return '#9b59b6';
      case 'pending': return '#95a5a6';
      default: return '#7f8c8d';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'delivered': return '✅';
      case 'out for delivery': return '🚚';
      case 'in transit': return '📦';
      case 'processing': return '⚙️';
      case 'pending': return '⏳';
      default: return '📋';
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Track Your Order</Text>
        <Text style={styles.headerSubtitle}>Enter your tracking number for real-time updates</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Search Form */}
        <View style={styles.searchCard}>
          <Text style={styles.inputLabel}>Tracking Number</Text>
          <View style={styles.inputContainer}>
            <Text style={styles.inputIcon}>🔍</Text>
            <TextInput
              style={styles.textInput}
              value={trackingNumber}
              onChangeText={setTrackingNumber}
              placeholder="e.g., YKAN-2024-12345"
              placeholderTextColor="#95a5a6"
              autoCapitalize="characters"
            />
          </View>
          
          <TouchableOpacity 
            style={[styles.trackButton, loading && styles.trackButtonDisabled]}
            onPress={handleTrackOrder}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <>
                <Text style={styles.trackButtonIcon}>🔍</Text>
                <Text style={styles.trackButtonText}>Track Order</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Error Message */}
        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorIcon}>⚠️</Text>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Tracking Results */}
        {trackingData && (
          <View style={styles.resultsCard}>
            {/* Order Overview */}
            <View style={styles.orderOverview}>
              <View style={styles.orderHeader}>
                <Text style={styles.orderTitle}>Order Details</Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(trackingData.status) }]}>
                  <Text style={styles.statusText}>{trackingData.status}</Text>
                </View>
              </View>
              
              <View style={styles.orderInfo}>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Tracking Number:</Text>
                  <Text style={styles.infoValue}>{trackingData.tracking_number}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Order Date:</Text>
                  <Text style={styles.infoValue}>{new Date(trackingData.created_at).toLocaleDateString()}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Estimated Delivery:</Text>
                  <Text style={styles.infoValue}>
                    {new Date(trackingData.estimated_delivery).toLocaleDateString()}
                  </Text>
                </View>
                {trackingData.current_location && (
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Current Location:</Text>
                    <Text style={styles.infoValue}>{trackingData.current_location}</Text>
                  </View>
                )}
              </View>
            </View>

            {/* Timeline */}
            <View style={styles.timelineSection}>
              <Text style={styles.timelineTitle}>Tracking Timeline</Text>
              {trackingData.timeline && trackingData.timeline.length > 0 ? trackingData.timeline.map((event, index) => (
                <View key={index} style={styles.timelineItem}>
                  <View style={styles.timelineMarker}>
                    <Text style={styles.timelineIcon}>{getStatusIcon(event.status)}</Text>
                    {index < trackingData.timeline.length - 1 && (
                      <View style={styles.timelineLine} />
                    )}
                  </View>
                  <View style={styles.timelineContent}>
                    <Text style={styles.timelineStatus}>{event.status}</Text>
                    <Text style={styles.timelineLocation}>{event.location}</Text>
                    <Text style={styles.timelineDescription}>{event.description}</Text>
                    <Text style={styles.timelineDate}>
                      {new Date(event.date).toLocaleDateString()} • {event.time}
                    </Text>
                  </View>
                </View>
              )) : (
                <Text style={styles.emptyTimelineText}>No tracking events available</Text>
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: 'white',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#2c3e50',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#6c757d',
    lineHeight: 22,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  searchCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
    marginBottom: 16,
  },
  inputIcon: {
    fontSize: 20,
    paddingHorizontal: 16,
  },
  textInput: {
    flex: 1,
    padding: 16,
    fontSize: 16,
    color: '#2c3e50',
  },
  trackButton: {
    backgroundColor: '#e74c3c',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#e74c3c',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 2,
  },
  trackButtonDisabled: {
    backgroundColor: '#95a5a6',
    shadowOpacity: 0,
    elevation: 0,
  },
  trackButtonIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  trackButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  errorCard: {
    backgroundColor: '#fee',
    borderWidth: 1,
    borderColor: '#fcc',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  errorIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  errorText: {
    color: '#c0392b',
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  resultsCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  orderOverview: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  orderTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  orderInfo: {
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 14,
    color: '#6c757d',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: '#2c3e50',
    fontWeight: '600',
    textAlign: 'right',
    flex: 1,
    marginLeft: 16,
  },
  timelineSection: {
    padding: 20,
  },
  timelineTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 20,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  timelineMarker: {
    alignItems: 'center',
    marginRight: 16,
  },
  timelineIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#e9ecef',
  },
  timelineContent: {
    flex: 1,
  },
  timelineStatus: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 4,
  },
  timelineLocation: {
    fontSize: 14,
    color: '#3498db',
    fontWeight: '600',
    marginBottom: 4,
  },
  timelineDescription: {
    fontSize: 14,
    color: '#6c757d',
    marginBottom: 4,
    lineHeight: 20,
  },
  timelineDate: {
    fontSize: 12,
    color: '#95a5a6',
    fontWeight: '500',
  },
  emptyTimelineText: {
    fontSize: 16,
    color: '#6c757d',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 20,
  },
});

export default TrackOrderScreen;
