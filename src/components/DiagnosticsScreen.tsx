import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, StatusBar } from 'react-native';
import EnvironmentManager from '../config/environment';
import ModernDesignSystem, { ModernStyles } from '../styles/ModernDesignSystem';

const DiagnosticsScreen: React.FC = () => {
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const env = EnvironmentManager.getConfig();
  const summary = EnvironmentManager.getEnvironmentSummary();
  const validation = EnvironmentManager.getValidationStatus();

  const onTestHealth = async () => {
    setTesting(true);
    setResult(null);
    try {
      const ok = await EnvironmentManager.testApiConnection();
      setResult(ok ? 'API health: OK' : 'API health: FAILED');
    } catch (e: any) {
      setResult(`API health: ERROR - ${e?.message || 'Unknown'}`);
    } finally {
      setTesting(false);
    }
  };

  return (
    <View style={ModernStyles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={ModernDesignSystem.colors.neutral[50]} />

      <View style={styles.header}> 
        <Text style={styles.headerTitle}>Diagnostics</Text>
        <Text style={styles.headerSubtitle}>Environment and connectivity</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Environment</Text>
        <Text style={styles.value}>{env.environment}</Text>

        <Text style={styles.label}>API URL</Text>
        <Text style={styles.value}>{env.apiUrl}</Text>

        <Text style={styles.label}>Timeout (ms)</Text>
        <Text style={styles.value}>{env.apiTimeout}</Text>

        <Text style={styles.label}>Logging</Text>
        <Text style={styles.value}>{env.enableLogging ? 'enabled' : 'disabled'}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Validation</Text>
        <Text style={styles.small}>isValid: {validation.isValid ? 'true' : 'false'}</Text>
        {validation.errors?.length > 0 && (
          <View style={styles.list}>
            {validation.errors.map((err: string, idx: number) => (
              <Text key={idx} style={styles.errorItem}>• {err}</Text>
            ))}
          </View>
        )}
        {validation.warnings?.length > 0 && (
          <View style={styles.list}>
            {validation.warnings.map((w: string, idx: number) => (
              <Text key={idx} style={styles.warnItem}>• {w}</Text>
            ))}
          </View>
        )}
      </View>

      <View style={styles.actions}>
        <TouchableOpacity onPress={onTestHealth} style={styles.primaryBtn} activeOpacity={0.8} disabled={testing}>
          {testing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>Test API Health</Text>
          )}
        </TouchableOpacity>
        {result && <Text style={styles.result}>{result}</Text>}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    paddingHorizontal: ModernDesignSystem.spacing[20],
    paddingVertical: ModernDesignSystem.spacing[24],
    borderBottomWidth: 1,
    borderBottomColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.sm,
  },
  headerTitle: {
    fontSize: ModernDesignSystem.typography.fontSize['2xl'],
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
  },
  headerSubtitle: {
    marginTop: ModernDesignSystem.spacing[4],
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[600],
  },
  card: {
    backgroundColor: ModernDesignSystem.colors.surface.default,
    margin: ModernDesignSystem.spacing[20],
    marginBottom: 0,
    padding: ModernDesignSystem.spacing[20],
    borderRadius: ModernDesignSystem.borderRadius.xl,
    borderWidth: 1,
    borderColor: ModernDesignSystem.colors.neutral[200],
    ...ModernDesignSystem.shadows.sm,
  },
  label: {
    marginTop: ModernDesignSystem.spacing[8],
    fontSize: ModernDesignSystem.typography.fontSize.xs,
    color: ModernDesignSystem.colors.neutral[600],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  value: {
    fontSize: ModernDesignSystem.typography.fontSize.base,
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[8],
  },
  sectionTitle: {
    fontSize: ModernDesignSystem.typography.fontSize.lg,
    fontWeight: '700',
    color: ModernDesignSystem.colors.neutral[900],
    marginBottom: ModernDesignSystem.spacing[12],
  },
  small: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[700],
  },
  list: {
    marginTop: ModernDesignSystem.spacing[8],
    gap: ModernDesignSystem.spacing[4],
  },
  errorItem: {
    color: ModernDesignSystem.colors.semantic.error[600],
  },
  warnItem: {
    color: ModernDesignSystem.colors.semantic.warning[700],
  },
  actions: {
    margin: ModernDesignSystem.spacing[20],
    gap: ModernDesignSystem.spacing[12],
  },
  primaryBtn: {
    backgroundColor: ModernDesignSystem.colors.primary[500],
    paddingVertical: ModernDesignSystem.spacing[12],
    borderRadius: ModernDesignSystem.borderRadius.xl,
    alignItems: 'center',
    ...ModernDesignSystem.shadows.md,
  },
  primaryBtnText: {
    color: 'white',
    fontWeight: '700',
    fontSize: ModernDesignSystem.typography.fontSize.base,
  },
  result: {
    fontSize: ModernDesignSystem.typography.fontSize.sm,
    color: ModernDesignSystem.colors.neutral[800],
  },
});

export default DiagnosticsScreen;
