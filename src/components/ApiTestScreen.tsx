import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { productApi, authApi } from '../services/apiTypes';
import { setAuthToken, clearAuthToken } from '../services/api';

const ApiTestScreen: React.FC = () => {
  const [testResults, setTestResults] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const addResult = (message: string) => {
    setTestResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const clearResults = () => {
    setTestResults([]);
  };

  // Test 1: Products API
  const testProductsApi = async () => {
    try {
      addResult('📦 Testing Products API...');
      const response = await productApi.getProducts();
      addResult(`✅ Products API Success: Found ${response.data.data.length} products`);
      response.data.data.slice(0, 3).forEach((product: any, index: number) => {
        addResult(`   ${index + 1}. ${product.name} - ₱${product.price}`);
      });
    } catch (error: any) {
      addResult(`❌ Products API Error: ${error.message}`);
    }
  };

  // Test 2: Authentication API
  const testAuthApi = async () => {
    try {
      addResult('🔐 Testing Authentication API...');
      
      // Test login
      const loginResponse = await authApi.login('test@example.com', 'password123');
      if (loginResponse.data.success) {
        const { user, token } = loginResponse.data.data;
        addResult(`✅ Login Success: ${user.name}`);
        await setAuthToken(token);
        
        // Test protected route
        const userResponse = await authApi.getUser();
        addResult(`✅ Protected Route Success: User ${userResponse.data.data.user?.name || 'Unknown'} authenticated`);
        
        // Test logout
        await authApi.logout();
        await clearAuthToken();
        addResult('✅ Logout Success');
      }
    } catch (error: any) {
      addResult(`❌ Auth API Error: ${error.response?.data?.message || error.message}`);
    }
  };

  // Test 3: API Connectivity
  const testConnectivity = async () => {
    try {
      addResult('🌐 Testing API Connectivity...');
      const response = await fetch('http://localhost:8000/api/v1/products');
      if (response.ok) {
        addResult('✅ API Server is reachable');
      } else {
        addResult(`❌ API Server responded with ${response.status}`);
      }
    } catch (error: any) {
      addResult(`❌ Connectivity Error: ${error.message}`);
      addResult('💡 Make sure Laravel server is running on http://localhost:8000');
    }
  };

  // Run all tests
  const runAllTests = async () => {
    setIsLoading(true);
    clearResults();
    addResult('🚀 Starting API Connection Tests...');
    
    await testConnectivity();
    await new Promise(resolve => setTimeout(resolve, 500));
    
    await testProductsApi();
    await new Promise(resolve => setTimeout(resolve, 500));
    
    await testAuthApi();
    
    addResult('🏁 All tests completed!');
    setIsLoading(false);
  };

  useEffect(() => {
    addResult('📱 API Test Screen Ready');
    addResult('💡 Tap "Run All Tests" to check Laravel connection');
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>API Connection Test</Text>
        <Text style={styles.subtitle}>Test Laravel Backend Integration</Text>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={[styles.button, styles.primaryButton]} 
          onPress={runAllTests}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>
            {isLoading ? '⏳ Testing...' : '🚀 Run All Tests'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.secondaryButton]} 
          onPress={clearResults}
        >
          <Text style={styles.buttonText}>🗑️ Clear Results</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.resultsContainer}>
        <Text style={styles.resultsTitle}>Test Results:</Text>
        {testResults.map((result, index) => (
          <Text key={index} style={styles.resultText}>
            {result}
          </Text>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          API Base URL: http://localhost:8000/api/v1
        </Text>
        <Text style={styles.footerText}>
          Make sure Laravel server is running!
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#007bff',
    padding: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  buttonContainer: {
    flexDirection: 'row',
    padding: 20,
    gap: 10,
  },
  button: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#28a745',
  },
  secondaryButton: {
    backgroundColor: '#6c757d',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  resultsContainer: {
    flex: 1,
    backgroundColor: 'white',
    margin: 20,
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  resultText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
    fontFamily: 'monospace',
  },
  footer: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#ddd',
  },
  footerText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginBottom: 2,
  },
});

export default ApiTestScreen;
