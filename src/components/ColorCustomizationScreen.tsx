import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Modal,
  Dimensions,
  Animated,
  PanResponder,
} from 'react-native';
import { ColorPalette } from '../services/apiTypes';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface ColorCustomizationScreenProps {
  onColorsSelected?: (colors: { primary: string; secondary: string; accent: string }) => void;
  initialColors?: { primary: string; secondary: string; accent: string };
  onClose?: () => void;
}

// Predefined Yakan color palettes
const YAKAN_PALETTES: ColorPalette[] = [
  {
    id: 'traditional_red',
    name: 'Traditional Red',
    colors: ['#dc2626', '#ea580c', '#f59e0b', '#fbbf24', '#fed7aa'],
    theme: 'traditional',
    description: 'Classic Yakan red and orange tones representing courage and strength',
  },
  {
    id: 'ocean_blue',
    name: 'Ocean Blue',
    colors: ['#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc', '#bae6fd'],
    theme: 'vibrant',
    description: 'Inspired by the surrounding ocean waters of Basilan',
  },
  {
    id: 'forest_green',
    name: 'Forest Green',
    colors: ['#059669', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0'],
    theme: 'traditional',
    description: 'Natural forest colors representing growth and harmony',
  },
  {
    id: 'royal_purple',
    name: 'Royal Purple',
    colors: ['#7c3aed', '#8b5cf6', '#a78bfa', '#c4b5fd', '#ddd6fe'],
    theme: 'vibrant',
    description: 'Royal purple tones symbolizing nobility and wisdom',
  },
  {
    id: 'earth_brown',
    name: 'Earth Brown',
    colors: ['#92400e', '#b45309', '#d97706', '#f59e0b', '#fbbf24'],
    theme: 'traditional',
    description: 'Natural earth colors representing stability and grounding',
  },
  {
    id: 'sunset_orange',
    name: 'Sunset Orange',
    colors: ['#ea580c', '#f97316', '#fb923c', '#fdba74', '#fed7aa'],
    theme: 'vibrant',
    description: 'Warm sunset colors representing passion and creativity',
  },
  {
    id: 'sky_blue',
    name: 'Sky Blue',
    colors: ['#0c4a6e', '#075985', '#0369a1', '#0284c7', '#0ea5e9'],
    theme: 'traditional',
    description: 'Clear sky colors representing freedom and peace',
  },
  {
    id: 'pastel_dream',
    name: 'Pastel Dream',
    colors: ['#fce7f3', '#fbcfe8', '#f9a8d4', '#f472b6', '#ec4899'],
    theme: 'pastel',
    description: 'Soft pastel colors for a gentle, elegant look',
  },
];

// Individual color categories
const COLOR_CATEGORIES = [
  {
    name: 'Reds',
    colors: ['#dc2626', '#ef4444', '#f87171', '#fca5a5', '#fecaca'],
  },
  {
    name: 'Oranges',
    colors: ['#ea580c', '#f97316', '#fb923c', '#fdba74', '#fed7aa'],
  },
  {
    name: 'Yellows',
    colors: ['#ca8a04', '#f59e0b', '#fbbf24', '#fcd34d', '#fde68a'],
  },
  {
    name: 'Greens',
    colors: ['#059669', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0'],
  },
  {
    name: 'Blues',
    colors: ['#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc', '#bae6fd'],
  },
  {
    name: 'Purples',
    colors: ['#7c3aed', '#8b5cf6', '#a78bfa', '#c4b5fd', '#ddd6fe'],
  },
  {
    name: 'Browns',
    colors: ['#92400e', '#b45309', '#d97706', '#f59e0b', '#fbbf24'],
  },
  {
    name: 'Grays',
    colors: ['#1f2937', '#374151', '#6b7280', '#9ca3af', '#d1d5db'],
  },
];

const ColorCustomizationScreen: React.FC<ColorCustomizationScreenProps> = ({
  onColorsSelected,
  initialColors = { primary: '', secondary: '', accent: '' },
  onClose,
}) => {
  const [selectedPalette, setSelectedPalette] = useState<ColorPalette | null>(null);
  const [customColors, setCustomColors] = useState(initialColors);
  const [activeTab, setActiveTab] = useState<'palettes' | 'custom'>('palettes');
  const [selectedColorSlot, setSelectedColorSlot] = useState<'primary' | 'secondary' | 'accent'>('primary');
  const [previewModalVisible, setPreviewModalVisible] = useState(false);
  const [colorWheelVisible, setColorWheelVisible] = useState(false);
  const [fadeAnimation] = useState(new Animated.Value(0));
  const [slideAnimation] = useState(new Animated.Value(screenHeight));

  useEffect(() => {
    // Check if initial colors match any palette
    const matchingPalette = YAKAN_PALETTES.find(palette =>
      palette.colors.includes(initialColors.primary) &&
      palette.colors.includes(initialColors.secondary) &&
      palette.colors.includes(initialColors.accent)
    );
    if (matchingPalette) {
      setSelectedPalette(matchingPalette);
    }
  }, [initialColors]);

  const handlePaletteSelect = (palette: ColorPalette) => {
    setSelectedPalette(palette);
    setCustomColors({
      primary: palette.colors[0] || '',
      secondary: palette.colors[1] || '',
      accent: palette.colors[2] || '',
    });
  };

  const handleCustomColorSelect = (color: string) => {
    const newColors = { ...customColors, [selectedColorSlot]: color };
    setCustomColors(newColors);
    setSelectedPalette(null); // Clear palette when using custom colors
  };

  const handleColorInputChange = (slot: 'primary' | 'secondary' | 'accent', value: string) => {
    const newColors = { ...customColors, [slot]: value };
    setCustomColors(newColors);
    setSelectedPalette(null);
  };

  const showColorWheel = (slot: 'primary' | 'secondary' | 'accent') => {
    setSelectedColorSlot(slot);
    setColorWheelVisible(true);
    Animated.timing(slideAnimation, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const hideColorWheel = () => {
    Animated.timing(slideAnimation, {
      toValue: screenHeight,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setColorWheelVisible(false);
    });
  };

  const showPreview = () => {
    setPreviewModalVisible(true);
    Animated.timing(fadeAnimation, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const hidePreview = () => {
    Animated.timing(fadeAnimation, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setPreviewModalVisible(false);
    });
  };

  const applyColors = () => {
    onColorsSelected?.(customColors);
    onClose?.();
  };

  const renderPaletteGrid = () => (
    <ScrollView style={styles.paletteGrid}>
      {YAKAN_PALETTES.map((palette) => (
        <TouchableOpacity
          key={palette.id}
          style={[
            styles.paletteCard,
            selectedPalette?.id === palette.id && styles.paletteCardSelected,
          ]}
          onPress={() => handlePaletteSelect(palette)}
        >
          <View style={styles.paletteHeader}>
            <Text style={styles.paletteName}>{palette.name}</Text>
            <Text style={styles.paletteTheme}>{palette.theme}</Text>
          </View>
          
          <View style={styles.paletteColors}>
            {palette.colors.map((color, index) => (
              <View
                key={index}
                style={[styles.paletteColor, { backgroundColor: color }]}
              />
            ))}
          </View>
          
          <Text style={styles.paletteDescription} numberOfLines={2}>
            {palette.description}
          </Text>
          
          {selectedPalette?.id === palette.id && (
            <View style={styles.selectedIndicator}>
              <Text style={styles.selectedIndicatorText}>✓ Selected</Text>
            </View>
          )}
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderCustomColorPicker = () => (
    <ScrollView style={styles.customColorContainer}>
      <View style={styles.colorSlots}>
        {(['primary', 'secondary', 'accent'] as const).map((slot) => (
          <View key={slot} style={styles.colorSlot}>
            <Text style={styles.slotLabel}>
              {slot.charAt(0).toUpperCase() + slot.slice(1)} Color
            </Text>
            <TouchableOpacity
              style={[
                styles.colorPreview,
                { backgroundColor: customColors[slot] || '#e9ecef' },
              ]}
              onPress={() => showColorWheel(slot)}
            >
              <Text style={styles.colorPreviewText}>
                {customColors[slot] || 'Tap to select'}
              </Text>
            </TouchableOpacity>
            <TextInput
              style={styles.colorInput}
              placeholder="#000000"
              value={customColors[slot]}
              onChangeText={(value) => handleColorInputChange(slot, value)}
            />
          </View>
        ))}
      </View>

      <View style={styles.colorCategories}>
        <Text style={styles.categoriesTitle}>Quick Select</Text>
        {COLOR_CATEGORIES.map((category) => (
          <View key={category.name} style={styles.categorySection}>
            <Text style={styles.categoryName}>{category.name}</Text>
            <View style={styles.categoryColors}>
              {category.colors.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[styles.categoryColor, { backgroundColor: color }]}
                  onPress={() => handleCustomColorSelect(color)}
                />
              ))}
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  const renderColorWheel = () => (
    <Modal
      visible={colorWheelVisible}
      transparent
      animationType="none"
      onRequestClose={hideColorWheel}
    >
      <Animated.View style={[styles.colorWheelOverlay, { transform: [{ translateY: slideAnimation }] }]}>
        <View style={styles.colorWheelContent}>
          <View style={styles.colorWheelHeader}>
            <Text style={styles.colorWheelTitle}>
              Select {selectedColorSlot.charAt(0).toUpperCase() + selectedColorSlot.slice(1)} Color
            </Text>
            <TouchableOpacity onPress={hideColorWheel} style={styles.colorWheelCloseButton}>
              <Text style={styles.colorWheelCloseText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.colorWheelColors}>
            <View style={styles.colorWheelGrid}>
              {[
                // Reds
                '#dc2626', '#ef4444', '#f87171', '#fca5a5', '#fecaca',
                // Oranges
                '#ea580c', '#f97316', '#fb923c', '#fdba74', '#fed7aa',
                // Yellows
                '#ca8a04', '#f59e0b', '#fbbf24', '#fcd34d', '#fde68a',
                // Greens
                '#059669', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0',
                // Blues
                '#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc', '#bae6fd',
                // Purples
                '#7c3aed', '#8b5cf6', '#a78bfa', '#c4b5fd', '#ddd6fe',
                // Browns
                '#92400e', '#b45309', '#d97706', '#f59e0b', '#fbbf24',
                // Grays
                '#1f2937', '#374151', '#6b7280', '#9ca3af', '#d1d5db',
                // Whites
                '#ffffff', '#f9fafb', '#f3f4f6', '#e5e7eb', '#d1d5db',
              ].map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorWheelColor,
                    { backgroundColor: color },
                    customColors[selectedColorSlot] === color && styles.colorWheelColorSelected,
                  ]}
                  onPress={() => {
                    handleCustomColorSelect(color);
                    hideColorWheel();
                  }}
                />
              ))}
            </View>
          </ScrollView>

          <View style={styles.colorWheelFooter}>
            <TextInput
              style={styles.colorWheelInput}
              placeholder="Enter hex color (#000000)"
              value={customColors[selectedColorSlot]}
              onChangeText={(value) => handleColorInputChange(selectedColorSlot, value)}
            />
          </View>
        </View>
      </Animated.View>
    </Modal>
  );

  const renderPreviewModal = () => (
    <Modal
      visible={previewModalVisible}
      transparent
      animationType="fade"
      onRequestClose={hidePreview}
    >
      <Animated.View style={[styles.previewOverlay, { opacity: fadeAnimation }]}>
        <View style={styles.previewContent}>
          <View style={styles.previewHeader}>
            <Text style={styles.previewTitle}>Color Preview</Text>
            <TouchableOpacity onPress={hidePreview} style={styles.previewCloseButton}>
              <Text style={styles.previewCloseText}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.previewBody}>
            <View style={styles.previewPattern}>
              <View style={[
                styles.previewSection,
                { backgroundColor: customColors.primary || '#dc2626' }
              ]} />
              <View style={[
                styles.previewSection,
                { backgroundColor: customColors.secondary || '#ea580c' }
              ]} />
              <View style={[
                styles.previewSection,
                { backgroundColor: customColors.accent || '#f59e0b' }
              ]} />
            </View>

            <View style={styles.previewInfo}>
              <Text style={styles.previewInfoTitle}>Selected Colors</Text>
              <View style={styles.previewColorList}>
                <View style={styles.previewColorItem}>
                  <View style={[
                    styles.previewColorDot,
                    { backgroundColor: customColors.primary || '#e9ecef' }
                  ]} />
                  <Text style={styles.previewColorText}>
                    Primary: {customColors.primary || 'Not selected'}
                  </Text>
                </View>
                <View style={styles.previewColorItem}>
                  <View style={[
                    styles.previewColorDot,
                    { backgroundColor: customColors.secondary || '#e9ecef' }
                  ]} />
                  <Text style={styles.previewColorText}>
                    Secondary: {customColors.secondary || 'Not selected'}
                  </Text>
                </View>
                <View style={styles.previewColorItem}>
                  <View style={[
                    styles.previewColorDot,
                    { backgroundColor: customColors.accent || '#e9ecef' }
                  ]} />
                  <Text style={styles.previewColorText}>
                    Accent: {customColors.accent || 'Not selected'}
                  </Text>
                </View>
              </View>

              {selectedPalette && (
                <View style={styles.previewPaletteInfo}>
                  <Text style={styles.previewPaletteName}>Palette: {selectedPalette.name}</Text>
                  <Text style={styles.previewPaletteDescription}>
                    {selectedPalette.description}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </Animated.View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Color Customization</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={showPreview} style={styles.previewButton}>
            <Text style={styles.previewButtonText}>Preview</Text>
          </TouchableOpacity>
          {onClose && (
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'palettes' && styles.tabActive,
          ]}
          onPress={() => setActiveTab('palettes')}
        >
          <Text style={[
            styles.tabText,
            activeTab === 'palettes' && styles.tabTextActive,
          ]}>
            Yakan Palettes
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'custom' && styles.tabActive,
          ]}
          onPress={() => setActiveTab('custom')}
        >
          <Text style={[
            styles.tabText,
            activeTab === 'custom' && styles.tabTextActive,
          ]}>
            Custom Colors
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {activeTab === 'palettes' ? renderPaletteGrid() : renderCustomColorPicker()}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.applyButton} onPress={applyColors}>
          <Text style={styles.applyButtonText}>Apply Colors</Text>
        </TouchableOpacity>
      </View>

      {renderColorWheel()}
      {renderPreviewModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2c3e50',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 12,
  },
  previewButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#3498db',
  },
  previewButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  closeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#e74c3c',
  },
  closeButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#e74c3c',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6c757d',
  },
  tabTextActive: {
    color: '#e74c3c',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  paletteGrid: {
    flex: 1,
    padding: 16,
  },
  paletteCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#e9ecef',
  },
  paletteCardSelected: {
    borderColor: '#e74c3c',
    backgroundColor: '#fee',
  },
  paletteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  paletteName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
  },
  paletteTheme: {
    fontSize: 12,
    color: '#6c757d',
    backgroundColor: '#e9ecef',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  paletteColors: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  paletteColor: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  paletteDescription: {
    fontSize: 14,
    color: '#6c757d',
    lineHeight: 20,
  },
  selectedIndicator: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#e74c3c',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  selectedIndicatorText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  customColorContainer: {
    flex: 1,
    padding: 16,
  },
  colorSlots: {
    marginBottom: 24,
  },
  colorSlot: {
    marginBottom: 20,
  },
  slotLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  colorPreview: {
    height: 60,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 2,
    borderColor: '#e9ecef',
  },
  colorPreviewText: {
    fontSize: 14,
    color: '#6c757d',
  },
  colorInput: {
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: 'white',
  },
  colorCategories: {
    flex: 1,
  },
  categoriesTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 16,
  },
  categorySection: {
    marginBottom: 16,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  categoryColors: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  categoryColor: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 8,
    marginBottom: 8,
  },
  colorWheelOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  colorWheelContent: {
    height: screenHeight * 0.7,
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  colorWheelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  colorWheelTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
  },
  colorWheelCloseButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e9ecef',
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorWheelCloseText: {
    fontSize: 18,
    color: '#6c757d',
    fontWeight: '600',
  },
  colorWheelColors: {
    flex: 1,
    padding: 20,
  },
  colorWheelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  colorWheelColor: {
    width: (screenWidth - 40) / 5 - 8,
    height: (screenWidth - 40) / 5 - 8,
    borderRadius: 8,
    margin: 4,
  },
  colorWheelColorSelected: {
    borderWidth: 3,
    borderColor: '#e74c3c',
  },
  colorWheelFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
  },
  colorWheelInput: {
    borderWidth: 1,
    borderColor: '#e9ecef',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: 'white',
  },
  previewOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewContent: {
    width: screenWidth - 32,
    backgroundColor: 'white',
    borderRadius: 16,
    overflow: 'hidden',
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  previewTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2c3e50',
  },
  previewCloseButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e9ecef',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewCloseText: {
    fontSize: 18,
    color: '#6c757d',
    fontWeight: '600',
  },
  previewBody: {
    padding: 20,
  },
  previewPattern: {
    flexDirection: 'row',
    height: 80,
    marginBottom: 20,
    borderRadius: 12,
    overflow: 'hidden',
  },
  previewSection: {
    flex: 1,
  },
  previewInfo: {
    marginBottom: 20,
  },
  previewInfoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 12,
  },
  previewColorList: {
    marginBottom: 16,
  },
  previewColorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  previewColorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 12,
  },
  previewColorText: {
    fontSize: 14,
    color: '#6c757d',
  },
  previewPaletteInfo: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
  },
  previewPaletteName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  previewPaletteDescription: {
    fontSize: 12,
    color: '#6c757d',
    lineHeight: 16,
  },
  footer: {
    padding: 20,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
  },
  applyButton: {
    backgroundColor: '#27ae60',
    paddingVertical: 16,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  applyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ColorCustomizationScreen;
