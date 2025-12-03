import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface TestCustomOrderWizardProps {
  onBack: () => void;
  onSubmit: (customOrder: any) => void;
}

const TestCustomOrderWizard: React.FC<TestCustomOrderWizardProps> = ({
  onBack,
  onSubmit
}) => {
  const handleSubmit = () => {
    // Simple test submission
    onSubmit({ test: 'data' });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Test Custom Order Wizard</Text>
      <TouchableOpacity style={styles.button} onPress={handleSubmit}>
        <Text style={styles.buttonText}>Submit Test Order</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.button, styles.backButton]} onPress={onBack}>
        <Text style={styles.buttonText}>Back</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 30,
  },
  button: {
    backgroundColor: '#800000',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  backButton: {
    backgroundColor: '#666',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
  },
});

export default TestCustomOrderWizard;
