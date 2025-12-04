import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import api from '../services/api';
import { trackingApi } from '../services/apiEndpoints';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface OrderMapTrackingScreenProps {
  orderId: number;
  trackingNumber?: string;
  onBack?: () => void;
}

interface LocationCoordinate {
  latitude: number;
  longitude: number;
}

interface TrackingLocation {
  status: string;
  location: string;
  coordinates?: LocationCoordinate;
  timestamp: string;
  description: string;
}

interface TrackingData {
  id: number;
  tracking_number: string;
  status: string;
  created_at: string;
  estimated_delivery: string;
  current_location?: string;
  current_coordinates?: LocationCoordinate;
  delivery_address?: string;
  delivery_coordinates?: LocationCoordinate;
  timeline: Array<{
    date: string;
    time: string;
    status: string;
    location: string;
    description: string;
    coordinates?: LocationCoordinate;
  }>;
}

const OrderMapTrackingScreen: React.FC<OrderMapTrackingScreenProps> = ({
  orderId,
  trackingNumber,
  onBack,
}) => {
  const [loading, setLoading] = useState(true);
  const [trackingData, setTrackingData] = useState<TrackingData | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showDetails, setShowDetails] = useState(true);
  const mapRef = useRef<MapView>(null);
  const slideAnimation = useRef(new Animated.Value(0)).current;

  // Default location (Philippines - Manila)
  const defaultRegion = {
    latitude: 14.5995,
    longitude: 120.9842,
    latitudeDelta: 0.1,
    longitudeDelta: 0.1,
  };

  useEffect(() => {
    loadTrackingData();
  }, [orderId, trackingNumber]);

  useEffect(() => {
    Animated.timing(slideAnimation, {
      toValue: showDetails ? 0 : 300,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [showDetails]);

  const loadTrackingData = async () => {
    try {
      setLoading(true);
      const trackNum = trackingNumber || `YKAN-${new Date().getFullYear()}-${orderId.toString().padStart(5, '0')}`;
      const response = await trackingApi.trackOrder(trackNum);

      if (response.data.success) {
        const data = response.data.data;
        
        // Add mock coordinates if not provided by API
        const enhancedData = enhanceWithCoordinates(data);
        setTrackingData(enhancedData);
        
        // Fit map to show all markers
        if (enhancedData.current_coordinates && enhancedData.delivery_coordinates) {
          fitMapToMarkers(enhancedData);
        }
      } else {
        Alert.alert('Error', 'Unable to load tracking information');
      }
    } catch (error: any) {
      console.error('Tracking error:', error);
      Alert.alert('Error', 'Failed to load tracking data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const enhanceWithCoordinates = (data: any): TrackingData => {
    // Mock coordinates for demonstration
    // In production, these should come from your backend API
    const mockLocations: { [key: string]: LocationCoordinate } = {
      'Warehouse': { latitude: 14.5995, longitude: 120.9842 },
      'Sorting Facility': { latitude: 14.6091, longitude: 121.0223 },
      'Manila Hub': { latitude: 14.5547, longitude: 121.0244 },
      'Distribution Center': { latitude: 14.6760, longitude: 121.0437 },
      'Local Facility': { latitude: 14.5764, longitude: 121.0851 },
      'Delivery Hub': { latitude: 14.5243, longitude: 121.0792 },
    };

    // Current location based on latest timeline event
    let currentCoordinates = mockLocations['Manila Hub'];
    if (data.timeline && data.timeline.length > 0) {
      const latestEvent = data.timeline[0];
      currentCoordinates = mockLocations[latestEvent.location] || currentCoordinates;
    }

    // Delivery address coordinates (mock - should come from backend)
    const deliveryCoordinates = { latitude: 14.5243, longitude: 121.0792 };

    return {
      ...data,
      current_coordinates: currentCoordinates,
      delivery_coordinates: deliveryCoordinates,
      timeline: data.timeline?.map((event: any) => ({
        ...event,
        coordinates: mockLocations[event.location] || currentCoordinates,
      })) || [],
    };
  };

  const fitMapToMarkers = (data: TrackingData) => {
    if (!mapRef.current || !data.current_coordinates || !data.delivery_coordinates) return;

    const coordinates = [
      data.current_coordinates,
      data.delivery_coordinates,
      ...(data.timeline?.map(t => t.coordinates).filter(Boolean) || []),
    ].filter(coord => coord !== undefined);

    setTimeout(() => {
      mapRef.current?.fitToCoordinates(coordinates, {
        edgePadding: { top: 100, right: 50, bottom: 300, left: 50 },
        animated: true,
      });
    }, 500);
  };

  const refreshTracking = async () => {
    setRefreshing(true);
    await loadTrackingData();
    setRefreshing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'delivered': return '#27ae60';
      case 'out for delivery': return '#3498db';
      case 'shipped': return '#6f42c1';
      case 'in transit': return '#f39c12';
      case 'processing': return '#9b59b6';
      case 'pending': return '#95a5a6';
      default: return '#7f8c8d';
    }
  };

  const getMarkerColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'delivered': return '#27ae60';
      case 'out for delivery': return '#3498db';
      case 'in transit': return '#f39c12';
      default: return '#e74c3c';
    }
  };

  const renderLoadingState = () => (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#e74c3c" />
      <Text style={styles.loadingText}>Loading tracking information...</Text>
    </View>
  );

  if (loading) {
    return renderLoadingState();
  }

  if (!trackingData) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Unable to load tracking information</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadTrackingData}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const routeCoordinates = trackingData.timeline
    ?.map(t => t.coordinates)
    .filter(Boolean) as LocationCoordinate[] || [];

  return (
    <View style={styles.container}>
      {/* Map View */}
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={defaultRegion}
        showsUserLocation={false}
        showsMyLocationButton={false}
      >
        {/* Current Location Marker */}
        {trackingData.current_coordinates && (
          <Marker
            coordinate={trackingData.current_coordinates}
            title="Current Location"
            description={trackingData.current_location || 'Package Location'}
            pinColor={getMarkerColor(trackingData.status)}
          >
            <View style={[styles.markerContainer, { backgroundColor: getMarkerColor(trackingData.status) }]}>
              <Text style={styles.markerText}>📦</Text>
            </View>
          </Marker>
        )}

        {/* Delivery Address Marker */}
        {trackingData.delivery_coordinates && (
          <Marker
            coordinate={trackingData.delivery_coordinates}
            title="Delivery Address"
            description={trackingData.delivery_address || 'Your Address'}
            pinColor="#27ae60"
          >
            <View style={[styles.markerContainer, { backgroundColor: '#27ae60' }]}>
              <Text style={styles.markerText}>🏠</Text>
            </View>
          </Marker>
        )}

        {/* Route Polyline */}
        {routeCoordinates.length > 1 && (
          <Polyline
            coordinates={routeCoordinates}
            strokeColor="#3498db"
            strokeWidth={3}
            lineDashPattern={[1]}
          />
        )}

        {/* Timeline Location Markers */}
        {trackingData.timeline?.map((event, index) => (
          event.coordinates && (
            <Marker
              key={index}
              coordinate={event.coordinates}
              title={event.status}
              description={event.location}
            >
              <View style={styles.timelineMarker}>
                <Text style={styles.timelineMarkerText}>{index + 1}</Text>
              </View>
            </Marker>
          )
        ))}
      </MapView>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Track Order</Text>
        <TouchableOpacity onPress={refreshTracking} style={styles.refreshButton}>
          {refreshing ? (
            <ActivityIndicator size="small" color="#e74c3c" />
          ) : (
            <Text style={styles.refreshIcon}>🔄</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Toggle Details Button */}
      <TouchableOpacity
        style={styles.toggleButton}
        onPress={() => setShowDetails(!showDetails)}
      >
        <Text style={styles.toggleIcon}>{showDetails ? '▼' : '▲'}</Text>
      </TouchableOpacity>

      {/* Order Details Panel */}
      <Animated.View
        style={[
          styles.detailsPanel,
          { transform: [{ translateY: slideAnimation }] },
        ]}
      >
        <View style={styles.detailsHandle}>
          <View style={styles.handleBar} />
        </View>

        <View style={styles.detailsContent}>
          {/* Status Badge */}
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(trackingData.status) }]}>
            <Text style={styles.statusText}>{trackingData.status}</Text>
          </View>

          {/* Tracking Info */}
          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Tracking Number:</Text>
              <Text style={styles.infoValue}>{trackingData.tracking_number}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Order Date:</Text>
              <Text style={styles.infoValue}>
                {new Date(trackingData.created_at).toLocaleDateString()}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Est. Delivery:</Text>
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

          {/* Timeline Preview */}
          <View style={styles.timelinePreview}>
            <Text style={styles.timelineTitle}>Recent Updates</Text>
            {trackingData.timeline?.slice(0, 3).map((event, index) => (
              <View key={index} style={styles.timelineItem}>
                <View style={styles.timelineDot} />
                <View style={styles.timelineItemContent}>
                  <Text style={styles.timelineStatus}>{event.status}</Text>
                  <Text style={styles.timelineLocation}>{event.location}</Text>
                  <Text style={styles.timelineDate}>
                    {new Date(event.date).toLocaleDateString()} • {event.time}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  map: {
    width: screenWidth,
    height: screenHeight,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6c757d',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  errorText: {
    fontSize: 18,
    color: '#6c757d',
    marginBottom: 20,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#e74c3c',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 20,
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
  },
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  refreshIcon: {
    fontSize: 20,
  },
  toggleButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 120 : 100,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  toggleIcon: {
    fontSize: 16,
    color: '#2c3e50',
  },
  markerContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  markerText: {
    fontSize: 20,
  },
  timelineMarker: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#95a5a6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  timelineMarkerText: {
    fontSize: 10,
    fontWeight: '700',
    color: 'white',
  },
  detailsPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
    maxHeight: screenHeight * 0.5,
  },
  detailsHandle: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e0e0e0',
  },
  detailsContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 20,
  },
  statusText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '700',
  },
  infoSection: {
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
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
  timelinePreview: {
    marginTop: 8,
  },
  timelineTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 12,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#3498db',
    marginTop: 4,
    marginRight: 12,
  },
  timelineItemContent: {
    flex: 1,
  },
  timelineStatus: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 2,
  },
  timelineLocation: {
    fontSize: 13,
    color: '#3498db',
    marginBottom: 2,
  },
  timelineDate: {
    fontSize: 12,
    color: '#95a5a6',
  },
});

export default OrderMapTrackingScreen;
