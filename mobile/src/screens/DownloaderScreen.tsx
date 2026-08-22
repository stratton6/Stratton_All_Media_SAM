import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Keyboard,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { COLORS, SPACING, RADII } from '../constants/theme';
import { Header } from '../components/Header';
import { QualityModal } from '../components/QualityModal';
import { useConfig } from '../context/ConfigContext';
import { createApiClient } from '../api/client';
import { ExtractedMedia } from '../types';

export const DownloaderScreen = ({ navigation }: any) => {
  const { backendUrl, autoClipboard } = useConfig();
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [extractedMedia, setExtractedMedia] = useState<ExtractedMedia | null>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [clipboardUrl, setClipboardUrl] = useState<string | null>(null);
  const [batchModalVisible, setBatchModalVisible] = useState(false);
  const [batchUrlsText, setBatchUrlsText] = useState('');
  const [isBatchLoading, setIsBatchLoading] = useState(false);

  const api = createApiClient(backendUrl);

  useEffect(() => {
    if (autoClipboard) {
      checkClipboard();
    }
  }, [autoClipboard]);

  const checkClipboard = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (
        text &&
        (text.startsWith('http://') || text.startsWith('https://')) &&
        (text.includes('tiktok') ||
          text.includes('youtube') ||
          text.includes('youtu.be') ||
          text.includes('instagram') ||
          text.includes('x.com') ||
          text.includes('twitter') ||
          text.includes('facebook') ||
          text.includes('reddit') ||
          text.includes('pinterest') ||
          text.includes('pin.it') ||
          text.includes('soundcloud') ||
          text.includes('vimeo'))
      ) {
        setClipboardUrl(text);
      }
    } catch (e) {}
  };

  const handlePaste = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (text) {
        setUrl(text);
      }
    } catch (e) {}
  };

  const handleExtract = async (targetUrl?: string) => {
    const inputUrl = targetUrl || url;
    if (!inputUrl || !inputUrl.trim()) {
      Alert.alert('Missing URL', 'Please paste a media URL from any platform.');
      return;
    }

    Keyboard.dismiss();
    setIsLoading(true);
    try {
      const data = await api.extractMedia(inputUrl.trim());
      setExtractedMedia(data);
      setIsModalVisible(true);
      setClipboardUrl(null);
    } catch (error: any) {
      Alert.alert(
        'Extraction Failed',
        error.message || 'Could not fetch media. Check your link or backend connection in Settings.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleBatchExtract = async () => {
    const lines = batchUrlsText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.startsWith('http://') || l.startsWith('https://'));

    if (lines.length === 0) {
      Alert.alert('Invalid URLs', 'Please enter at least one valid URL.');
      return;
    }

    setIsBatchLoading(true);
    try {
      const res = await api.batchExtract(lines);
      setBatchModalVisible(false);
      setBatchUrlsText('');
      Alert.alert(
        'Batch Extraction Complete',
        `Successfully extracted ${res.results?.length || 0} links. Check Downloads tab.`
      );
      navigation.navigate('Downloads');
    } catch (e: any) {
      Alert.alert('Batch Error', e.message || 'Failed batch extraction');
    } finally {
      setIsBatchLoading(false);
    }
  };

  const platforms = [
    { name: 'TikTok', icon: 'music', color: '#00F2FE', note: 'No Watermark HD' },
    { name: 'YouTube', icon: 'youtube', color: '#FF0000', note: 'Up to 4K & MP3' },
    { name: 'Instagram', icon: 'instagram', color: '#E1306C', note: 'Reels & Stories' },
    { name: 'X / Twitter', icon: 'twitter', color: '#1DA1F2', note: 'HD Clips & GIFs' },
    { name: 'Facebook', icon: 'facebook', color: '#1877F2', note: 'Reels & Videos' },
    { name: 'Reddit', icon: 'reddit-alien', color: '#FF4500', note: 'Audio Merged' },
    { name: 'Pinterest', icon: 'pinterest', color: '#BD081C', note: 'Idea & Video Pins' },
    { name: 'SoundCloud', icon: 'soundcloud', color: '#FF5500', note: 'HQ MP3 Tracks' },
  ];

  return (
    <View style={styles.container}>
      <Header
        title="Stratton Media"
        subtitle="Universal Video & Audio Downloader"
        rightAction={() => navigation.navigate('Settings')}
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {/* Smart Clipboard Toast */}
        {clipboardUrl && (
          <View style={styles.clipboardBanner}>
            <View style={styles.clipboardLeft}>
              <Ionicons name="clipboard-outline" size={20} color={COLORS.accentCyan} />
              <View style={{ flex: 1 }}>
                <Text style={styles.clipboardTitle}>Link Detected in Clipboard</Text>
                <Text style={styles.clipboardText} numberOfLines={1}>
                  {clipboardUrl}
                </Text>
              </View>
            </View>
            <View style={styles.clipboardButtons}>
              <TouchableOpacity
                style={styles.clipDownloadBtn}
                onPress={() => {
                  setUrl(clipboardUrl);
                  handleExtract(clipboardUrl);
                }}
              >
                <Text style={styles.clipDownloadText}>Download</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.clipDismissBtn}
                onPress={() => setClipboardUrl(null)}
              >
                <Ionicons name="close" size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* URL Input Box */}
        <View style={styles.inputCard}>
          <Text style={styles.inputLabel}>Paste video or music link</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="link" size={20} color={COLORS.textMuted} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="https://www.tiktok.com/... or youtube.com/..."
              placeholderTextColor={COLORS.textMuted}
              value={url}
              onChangeText={setUrl}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {url.length > 0 ? (
              <TouchableOpacity onPress={() => setUrl('')} style={styles.clearBtn}>
                <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={handlePaste} style={styles.pasteBtn}>
                <Text style={styles.pasteBtnText}>PASTE</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.extractButton, isLoading && styles.extractButtonDisabled]}
              onPress={() => handleExtract()}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Ionicons name="flash" size={18} color="#fff" />
                  <Text style={styles.extractButtonText}>Fetch Media</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.batchButton}
              onPress={() => setBatchModalVisible(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="layers-outline" size={18} color={COLORS.textPrimary} />
              <Text style={styles.batchButtonText}>Batch</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Supported Platforms */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Supported Platforms</Text>
          <Text style={styles.sectionSub}>1000+ sites supported via SAM cloud engine</Text>
        </View>

        <View style={styles.platformsGrid}>
          {platforms.map((p, idx) => (
            <View key={idx} style={styles.platformCard}>
              <View style={[styles.platformIconCircle, { backgroundColor: `${p.color}22` }]}>
                <FontAwesome5 name={p.icon} size={20} color={p.color} />
              </View>
              <Text style={styles.platformName}>{p.name}</Text>
              <Text style={styles.platformNote}>{p.note}</Text>
            </View>
          ))}
        </View>

        {/* Feature Highlights */}
        <View style={styles.featuresSection}>
          <Text style={styles.sectionTitle}>Why Stratton Media?</Text>
          <View style={styles.featureItem}>
            <Ionicons name="shield-checkmark-outline" size={22} color={COLORS.accentEmerald} />
            <View style={styles.featureTextContainer}>
              <Text style={styles.featureItemTitle}>Clean & Watermark-Free</Text>
              <Text style={styles.featureItemDesc}>Direct clean video streams with highest quality available.</Text>
            </View>
          </View>

          <View style={styles.featureItem}>
            <Ionicons name="musical-notes-outline" size={22} color={COLORS.accentPink} />
            <View style={styles.featureTextContainer}>
              <Text style={styles.featureItemTitle}>Lossless Audio MP3 Extractor</Text>
              <Text style={styles.featureItemDesc}>Convert music videos directly into crystal clear 320kbps MP3s.</Text>
            </View>
          </View>

          <View style={styles.featureItem}>
            <Ionicons name="phone-portrait-outline" size={22} color={COLORS.primaryLight} />
            <View style={styles.featureTextContainer}>
              <Text style={styles.featureItemTitle}>Offline Phone Player</Text>
              <Text style={styles.featureItemDesc}>Browse and play all device videos and audios with gesture controls.</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Quality Bottom Sheet Modal */}
      <QualityModal
        visible={isModalVisible}
        media={extractedMedia}
        onClose={() => setIsModalVisible(false)}
        onDownloadStarted={() => {
          navigation.navigate('Downloads');
        }}
      />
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
  clipboardBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.md,
    padding: SPACING.sm,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.glassBorderActive,
  },
  clipboardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  clipboardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.accentCyan,
  },
  clipboardText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  clipboardButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginLeft: SPACING.xs,
  },
  clipDownloadBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.sm,
  },
  clipDownloadText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  clipDismissBtn: {
    padding: 4,
  },
  inputCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    paddingHorizontal: SPACING.sm,
    height: 50,
  },
  inputIcon: {
    marginRight: SPACING.xs,
  },
  input: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  clearBtn: {
    padding: 4,
  },
  pasteBtn: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  pasteBtnText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primaryLight,
  },
  actionRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  extractButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    height: 48,
    borderRadius: RADII.md,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  extractButtonDisabled: {
    opacity: 0.6,
  },
  extractButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
  batchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    height: 48,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  batchButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  sectionHeader: {
    marginTop: SPACING.xl,
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  sectionSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  platformsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  platformCard: {
    width: '48%',
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    alignItems: 'center',
  },
  platformIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xs,
  },
  platformName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  platformNote: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  featuresSection: {
    marginTop: SPACING.xl,
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  featureTextContainer: {
    flex: 1,
  },
  featureItemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  featureItemDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
});
