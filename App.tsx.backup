// Main app with error boundary
import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';

// Try to import the main app component
let MainApp: React.ComponentType | null = null;
let loadError: string | null = null;

try {
  console.log('🔄 Loading main app component...');
  const AppModule = require('./src/components/App');
  MainApp = AppModule.default;
  console.log('✅ Main app loaded successfully');
} catch (error: any) {
  console.error('❌ Failed to load main app:', error);
  console.error('❌ Error stack:', error?.stack);
  console.error('❌ Error name:', error?.name);
  console.error('❌ Error message:', error?.message);
  loadError = `${error?.name || 'Error'}: ${error?.message || String(error)}\n\nStack:\n${error?.stack || 'No stack trace'}`;
}

export default function App() {
  // If main app failed to load, show error
  if (loadError || !MainApp) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorTitle}>⚠️ Failed to Load Main App</Text>
        <ScrollView style={styles.errorScroll}>
          <Text style={styles.errorText}>{loadError || 'Unknown error'}</Text>
        </ScrollView>
        <Text style={styles.info}>Check Metro bundler console for details</Text>
      </View>
    );
  }

  // Render the main app
  return <MainApp />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#e74c3c',
    textAlign: 'center',
  },
  errorScroll: {
    flex: 1,
    width: '100%',
    marginBottom: 20,
  },
  errorText: {
    fontSize: 12,
    color: '#666',
    fontFamily: 'monospace',
    padding: 10,
  },
  info: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
});
