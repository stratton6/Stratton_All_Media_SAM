import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Switch,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADII } from '../constants/theme';
import { Header } from '../components/Header';
import { useConfig } from '../context/ConfigContext';
import { createApiClient } from '../api/client';

export const SettingsScreen = ({ navigation }: any) => {
  const {
    backendUrl,
    setBackendUrl,
    autoClipboard,
    setAutoClipboard,
    defaultQuality,
    setDefaultQuality,
    resetToDefaultUrl,
    isCustomUrl,
  } = useConfig();

  const [inputUrl, setInputUrl] = useState(backendUrl);
  const [isTesting, setIsTesting] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<{
    ok: boolean;
    version?: string;
    ytdlp?: string;
  } | null>(null);

  const handleTestConnection = async () => {
    setIsTesting(true);
    setConnectionStatus(null);
    try {
      const api = createApiClient(inputUrl);
      const data = await api.checkHealth();
      setConnectionStatus({
        ok: true,
        version: data.version,
        ytdlp: data.ytdlp_version,
      });
      await setBackendUrl(inputUrl);
      Alert.alert('Connected Successfully!', `SAM API ${data.version} is active (yt-dlp: ${data.ytdlp_version})`);
    } catch (e: any) {
      setConnectionStatus({ ok: false });
      Alert.alert('Connection Failed', e.message || 'Could not connect to backend.');
    } finally {
      setIsTesting(false);
    }
  };

  const qualities = ['1080p', '720p', '480p', 'Audio (MP3)'];

  return (
    <View style={styles.container}>
      <Header
        title="Settings"
        subtitle="Backend & App Configuration"
        rightAction={() => navigation.goBack()}
        rightIcon="close"
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {/* Backend Cloud API Section */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Backend API Endpoint</Text>
          <Text style={styles.sectionDesc}>
            Connect to your Render deployed backend or local development server.
          </Text>

          <View style={styles.inputWrapper}>
            <Ionicons name="cloud-outline" size={20} color={COLORS.primaryLight} />
            <TextInput
              style={styles.input}
              value={inputUrl}
              onChangeText={setInputUrl}
              placeholder="https://your-service.onrender.com"
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.btnRow}>
            <TouchableOpacity
              style={[styles.testBtn, isTesting && { opacity: 0.6 }]}
              onPress={handleTestConnection}
              disabled={isTesting}
            >
              {isTesting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="pulse" size={16} color="#fff" />
                  <Text style={styles.testBtnText}>Test & Save</Text>
                </>
              )}
            </TouchableOpacity>

            {isCustomUrl && (
              <TouchableOpacity style={styles.resetBtn} onPress={resetToDefaultUrl}>
                <Text style={styles.resetBtnText}>Reset Default</Text>
              </TouchableOpacity>
            )}
          </View>

          {connectionStatus && (
            <View
              style={[
                styles.statusPill,
                connectionStatus.ok ? styles.statusOk : styles.statusError,
              ]}
            >
              <Ionicons
                name={connectionStatus.ok ? 'checkmark-circle' : 'alert-circle'}
                size={16}
                color={connectionStatus.ok ? COLORS.accentEmerald : COLORS.danger}
              />
              <Text style={styles.statusText}>
                {connectionStatus.ok
                  ? `Active • SAM v${connectionStatus.version} (yt-dlp ${connectionStatus.ytdlp})`
                  : 'Backend unreachable. Verify Render URL or network.'}
              </Text>
            </View>
          )}
        </View>

        {/* Downloader Preferences */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Downloader Preferences</Text>

          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingTitle}>Auto-Detect Clipboard Links</Text>
              <Text style={styles.settingSub}>
                Suggest instant downloads when opening the app with a copied link.
              </Text>
            </View>
            <Switch
              value={autoClipboard}
              onValueChange={setAutoClipboard}
              trackColor={{ false: COLORS.surface, true: COLORS.primary }}
              thumbColor="#fff"
            />
          </View>

          <View style={styles.qualitySection}>
            <Text style={styles.settingTitle}>Preferred Video Quality</Text>
            <View style={styles.qualityPillsRow}>
              {qualities.map((q) => (
                <TouchableOpacity
                  key={q}
                  style={[
                    styles.qualityPill,
                    defaultQuality === q && styles.qualityPillActive,
                  ]}
                  onPress={() => setDefaultQuality(q)}
                >
                  <Text
                    style={[
                      styles.qualityPillText,
                      defaultQuality === q && styles.qualityPillTextActive,
                    ]}
                  >
                    {q}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* EAS Build & App Info */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>App & EAS Build Info</Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>App Name</Text>
            <Text style={styles.infoVal}>Stratton All Media (SAM)</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Version</Text>
            <Text style={styles.infoVal}>2.0.0 (Build 2)</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>EAS APK Profile</Text>
            <Text style={styles.infoVal}>preview (Standalone APK)</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Engine</Text>
            <Text style={styles.infoVal}>yt-dlp Universal Cloud Core</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 80,
  },
  section: {
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  sectionDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
    lineHeight: 16,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.sm,
    height: 48,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    gap: SPACING.xs,
  },
  input: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 13,
  },
  btnRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  testBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: RADII.md,
  },
  testBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  resetBtn: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  resetBtnText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: SPACING.sm,
    borderRadius: RADII.sm,
    marginTop: SPACING.sm,
  },
  statusOk: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  statusError: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  statusText: {
    fontSize: 11,
    color: COLORS.textPrimary,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.glassBorder,
  },
  settingTextContainer: {
    flex: 1,
    marginRight: SPACING.md,
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  settingSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  qualitySection: {
    marginTop: SPACING.md,
  },
  qualityPillsRow: {
    flexDirection: 'row',
    gap: SPACING.xs,
    marginTop: SPACING.sm,
  },
  qualityPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  qualityPillActive: {
    backgroundColor: COLORS.primaryGlow,
    borderColor: COLORS.primary,
  },
  qualityPillText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  qualityPillTextActive: {
    color: COLORS.primaryLight,
    fontWeight: '700',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.glassBorder,
  },
  infoKey: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  infoVal: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
});
