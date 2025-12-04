import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  Modal,
  Dimensions,
  Animated,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { customOrdersApi } from '../services/apiEndpoints';

const { width: screenWidth } = Dimensions.get('window');

interface FileUploadComponentProps {
  onFileUploaded?: (fileUrl: string, fileInfo: any) => void;
  onFileRemoved?: () => void;
  maxFileSize?: number; // in MB
  allowedTypes?: string[];
  placeholder?: string;
  showPreview?: boolean;
  disabled?: boolean;
}

interface UploadedFile {
  uri: string;
  name: string;
  type: string;
  size: number;
  url?: string;
}

const FileUploadComponent: React.FC<FileUploadComponentProps> = ({
  onFileUploaded,
  onFileRemoved,
  maxFileSize = 5, // 5MB default
  allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  placeholder = 'Upload design file or take a photo',
  showPreview: showPreviewProp = true,
  disabled = false,
}) => {
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null);
  const [uploading, setUploading] = useState(false);
  const [previewModalVisible, setPreviewModalVisible] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [fadeAnimation] = useState(new Animated.Value(0));
  const [slideAnimation] = useState(new Animated.Value(screenWidth));

  const maxFileSizeBytes = maxFileSize * 1024 * 1024;

  const validateFile = (file: any): boolean => {
    // Check file size
    if (file.size && file.size > maxFileSizeBytes) {
      Alert.alert('File Too Large', `Maximum file size is ${maxFileSize}MB`);
      return false;
    }

    // Check file type
    if (file.type && !allowedTypes.includes(file.type)) {
      Alert.alert('Invalid File Type', `Allowed file types: ${allowedTypes.join(', ')}`);
      return false;
    }

    return true;
  };

  const handleImagePickerResponse = (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled) {
      return;
    }

    if (result.assets && result.assets[0]) {
      const asset = result.assets[0];
      const file = {
        uri: asset.uri || '',
        name: asset.fileName || `image_${Date.now()}.${asset.type?.split('/')[1] || 'jpg'}`,
        type: asset.type || 'image/jpeg',
        size: asset.fileSize || 0,
      };

      if (validateFile(file)) {
        uploadFile(file);
      }
    }
  };

  const launchImagePicker = async () => {
    const options = {
      mediaType: 'mixed' as ImagePicker.MediaType,
      includeBase64: false,
      maxHeight: 2000,
      maxWidth: 2000,
      quality: 0.8,
    };

    const result = await ImagePicker.launchImageLibraryAsync(options);
    handleImagePickerResponse(result);
  };

  const launchCamera = async () => {
    const options = {
      mediaType: 'photo' as ImagePicker.MediaType,
      includeBase64: false,
      maxHeight: 2000,
      maxWidth: 2000,
      quality: 0.8,
    };

    const result = await ImagePicker.launchCameraAsync(options);
    handleImagePickerResponse(result);
  };

  const uploadFile = async (file: UploadedFile) => {
    setUploading(true);
    setUploadProgress(0);

    try {
      // Create FormData for file upload
      const formData = new FormData();
      formData.append('design_upload', {
        uri: file.uri,
        type: file.type,
        name: file.name,
      } as any);

      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const response = await customOrdersApi.uploadCustomOrderImage(1, file as any);
      
      clearInterval(progressInterval);
      setUploadProgress(100);

      if (response.data.success) {
        const uploadedFileData = {
          ...file,
          url: response.data.data.url,
        };
        
        setUploadedFile(uploadedFileData);
        onFileUploaded?.(response.data.data.url, uploadedFileData);
        
        // Animate success
        Animated.timing(fadeAnimation, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
      } else {
        throw new Error('Upload failed');
      }
    } catch (error: any) {
      console.error('Upload error:', error);
      Alert.alert('Upload Failed', error.response?.data?.message || 'Failed to upload file. Please try again.');
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(0), 1000);
    }
  };

  const removeFile = () => {
    setUploadedFile(null);
    onFileRemoved?.();
    Animated.timing(fadeAnimation, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const handleShowPreview = () => {
    if (uploadedFile && showPreviewProp) {
      setPreviewModalVisible(true);
      Animated.timing(slideAnimation, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  };

  const hidePreview = () => {
    Animated.timing(slideAnimation, {
      toValue: screenWidth,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setPreviewModalVisible(false);
    });
  };

  const renderUploadButton = () => (
    <TouchableOpacity
      style={[styles.uploadButton, disabled && styles.uploadButtonDisabled]}
      onPress={launchImagePicker}
      disabled={disabled || uploading}
    >
      <View style={styles.uploadButtonContent}>
        <Text style={styles.uploadIcon}>📁</Text>
        <Text style={styles.uploadButtonText}>
          {uploading ? 'Uploading...' : placeholder}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderCameraButton = () => (
    <TouchableOpacity
      style={[styles.cameraButton, disabled && styles.cameraButtonDisabled]}
      onPress={launchCamera}
      disabled={disabled || uploading}
    >
      <Text style={styles.cameraIcon}>📷</Text>
      <Text style={styles.cameraButtonText}>Take Photo</Text>
    </TouchableOpacity>
  );

  const renderUploadedFile = () => (
    <Animated.View style={[styles.uploadedFileContainer, { opacity: fadeAnimation }]}>
      <TouchableOpacity onPress={handleShowPreview} style={styles.filePreview}>
        {uploadedFile?.type.startsWith('image/') ? (
          <Image source={{ uri: uploadedFile.uri }} style={styles.fileImage} />
        ) : (
          <View style={styles.fileIconContainer}>
            <Text style={styles.fileIcon}>
              {uploadedFile?.type.includes('pdf') ? '📄' : '📝'}
            </Text>
          </View>
        )}
        <View style={styles.fileInfo}>
          <Text style={styles.fileName} numberOfLines={1}>
            {uploadedFile?.name}
          </Text>
          <Text style={styles.fileSize}>
            {uploadedFile?.size ? `${(uploadedFile.size / 1024 / 1024).toFixed(2)} MB` : 'Unknown size'}
          </Text>
        </View>
        <View style={styles.fileActions}>
          <TouchableOpacity onPress={handleShowPreview} style={styles.previewButton}>
            <Text style={styles.previewButtonText}>👁️</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={removeFile} style={styles.removeButton}>
            <Text style={styles.removeButtonText}>🗑️</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderUploadProgress = () => (
    <View style={styles.progressContainer}>
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${uploadProgress}%` }]} />
      </View>
      <Text style={styles.progressText}>{uploadProgress}%</Text>
    </View>
  );

  const renderPreviewModal = () => (
    <Modal
      visible={previewModalVisible}
      transparent
      animationType="none"
      onRequestClose={hidePreview}
    >
      <Animated.View style={[styles.previewModalOverlay, { transform: [{ translateX: slideAnimation }] }]}>
        <View style={styles.previewModalContent}>
          <View style={styles.previewModalHeader}>
            <Text style={styles.previewModalTitle}>File Preview</Text>
            <TouchableOpacity onPress={hidePreview} style={styles.previewModalCloseButton}>
              <Text style={styles.previewModalCloseText}>✕</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.previewModalBody}>
            {uploadedFile?.type.startsWith('image/') ? (
              <Image source={{ uri: uploadedFile.uri }} style={styles.previewImage} />
            ) : (
              <View style={styles.previewFileContainer}>
                <Text style={styles.previewFileIcon}>
                  {uploadedFile?.type.includes('pdf') ? '📄' : '📝'}
                </Text>
                <Text style={styles.previewFileName}>{uploadedFile?.name}</Text>
                <Text style={styles.previewFileSize}>
                  {uploadedFile?.size ? `${(uploadedFile.size / 1024 / 1024).toFixed(2)} MB` : 'Unknown size'}
                </Text>
              </View>
            )}
          </View>
        </View>
      </Animated.View>
    </Modal>
  );

  const renderActionButtons = () => (
    <View style={styles.actionButtons}>
      {renderUploadButton()}
      <View style={styles.buttonSeparator} />
      {renderCameraButton()}
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Design Upload</Text>
      <Text style={styles.subtitle}>
        Upload your design file or take a photo (Max: {maxFileSize}MB)
      </Text>

      {uploading && renderUploadProgress()}

      {uploadedFile ? renderUploadedFile() : renderActionButtons()}

      {renderPreviewModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#6c757d',
    marginBottom: 16,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  uploadButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    backgroundColor: '#f8f9fa',
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderRadius: 12,
  },
  uploadButtonDisabled: {
    opacity: 0.5,
  },
  uploadButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  uploadIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6c757d',
  },
  buttonSeparator: {
    width: 1,
    backgroundColor: '#e9ecef',
  },
  cameraButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    backgroundColor: '#f8f9fa',
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderRadius: 12,
  },
  cameraButtonDisabled: {
    opacity: 0.5,
  },
  cameraIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  cameraButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6c757d',
  },
  uploadedFileContainer: {
    marginTop: 8,
  },
  filePreview: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  fileImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  fileIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#e9ecef',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fileIcon: {
    fontSize: 24,
  },
  fileInfo: {
    flex: 1,
    marginLeft: 12,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2c3e50',
    marginBottom: 4,
  },
  fileSize: {
    fontSize: 12,
    color: '#6c757d',
  },
  fileActions: {
    flexDirection: 'row',
    gap: 8,
  },
  previewButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewButtonText: {
    fontSize: 14,
  },
  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e74c3c',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButtonText: {
    fontSize: 14,
  },
  progressContainer: {
    marginTop: 16,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e9ecef',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3498db',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    color: '#6c757d',
    textAlign: 'center',
    marginTop: 8,
  },
  previewModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewModalContent: {
    width: screenWidth - 32,
    maxHeight: '80%',
    backgroundColor: 'white',
    borderRadius: 16,
    overflow: 'hidden',
  },
  previewModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  previewModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
  },
  previewModalCloseButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e9ecef',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewModalCloseText: {
    fontSize: 18,
    color: '#6c757d',
    fontWeight: '600',
  },
  previewModalBody: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  previewImage: {
    width: '100%',
    height: 300,
    borderRadius: 8,
    resizeMode: 'contain',
  },
  previewFileContainer: {
    alignItems: 'center',
    padding: 40,
  },
  previewFileIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  previewFileName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 8,
  },
  previewFileSize: {
    fontSize: 14,
    color: '#6c757d',
    textAlign: 'center',
  },
});

export default FileUploadComponent;
