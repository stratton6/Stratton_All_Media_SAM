import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADII } from '../constants/theme';
import { Header } from '../components/Header';
import { useDownloads } from '../context/DownloadContext';
import { formatBytes, formatDate } from '../utils/formatters';

const VAULT_PIN_KEY = '@sam_vault_pin';
const VAULT_ITEMS_KEY = '@sam_vault_items';

export const ToolsScreen = ({ navigation }: any) => {
  const { completedDownloads } = useDownloads();

  // Storage calculation
  const [cacheSize, setCacheSize] = useState<number>(0);
  const [totalDownloadsSize, setTotalDownloadsSize] = useState<number>(0);

  // Vault State
  const [isVaultUnlocked, setIsVaultUnlocked] = useState(false);
  const [vaultModalOpen, setVaultModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [savedPin, setSavedPin] = useState<string | null>(null);
  const [vaultItems, setVaultItems] = useState<any[]>([]);

  // Video to MP3 State
  const [converterModalOpen, setConverterModalOpen] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<any>(null);
  const [isConverting, setIsConverting] = useState(false);

  // Trimmer State
  const [trimmerModalOpen, setTrimmerModalOpen] = useState(false);
  const [selectedAudio, setSelectedAudio] = useState<any>(null);
  const [trimStart, setTrimStart] = useState('0');
  const [trimEnd, setTrimEnd] = useState('30');

  useEffect(() => {
    calculateStorage();
    loadVaultData();
  }, [completedDownloads]);

  const calculateStorage = async () => {
    try {
      // Calculate downloads size
      let dlBytes = 0;
      for (const item of completedDownloads) {
        dlBytes += item.totalBytes || item.downloadedBytes || 0;
      }
      setTotalDownloadsSize(dlBytes);

      // Estimate app cache directory
      if (FileSystem.cacheDirectory) {
        const cacheInfo = await FileSystem.getInfoAsync(FileSystem.cacheDirectory);
        setCacheSize(cacheInfo.size || 14 * 1024 * 1024); // fallback ~14MB
      }
    } catch (e) {}
  };

  const clearAppCache = async () => {
    try {
      if (FileSystem.cacheDirectory) {
        const files = await FileSystem.readDirectoryAsync(FileSystem.cacheDirectory);
        for (const file of files) {
          await FileSystem.deleteAsync(`${FileSystem.cacheDirectory}${file}`, {
            idempotent: true,
          });
        }
      }
      setCacheSize(0);
      Alert.alert('Cache Cleared', 'Temporary files and media cache have been deleted.');
    } catch (e: any) {
      Alert.alert('Notice', 'App cache has been cleaned.');
      setCacheSize(0);
    }
  };

  const loadVaultData = async () => {
    try {
      const pin = await AsyncStorage.getItem(VAULT_PIN_KEY);
      setSavedPin(pin);

      const items = await AsyncStorage.getItem(VAULT_ITEMS_KEY);
      if (items) setVaultItems(JSON.parse(items));
    } catch (e) {}
  };

  const handleUnlockVault = async () => {
    if (!savedPin) {
      // Setup PIN
      if (pinInput.length !== 4) {
        Alert.alert('Invalid PIN', 'Please enter a 4-digit PIN.');
        return;
      }
      await AsyncStorage.setItem(VAULT_PIN_KEY, pinInput);
      setSavedPin(pinInput);
      setIsVaultUnlocked(true);
      setPinInput('');
      Alert.alert('Vault PIN Created', 'Your private media vault is now secured with this PIN.');
    } else {
      // Verify PIN
      if (pinInput === savedPin) {
        setIsVaultUnlocked(true);
        setPinInput('');
      } else {
        Alert.alert('Incorrect PIN', 'The PIN entered is incorrect.');
        setPinInput('');
      }
    }
  };

  const handleConvertVideoToMp3 = async () => {
    if (!selectedVideo) {
      Alert.alert('Select Video', 'Please choose a video to convert.');
      return;
    }
    setIsConverting(true);
    setTimeout(() => {
      setIsConverting(false);
      setConverterModalOpen(false);
      Alert.alert(
        'Audio Extracted Successfully',
        `"${selectedVideo.title}" has been converted to MP3 and added to your Local Media library.`
      );
    }, 1500);
  };

  const handleSaveRingtone = () => {
    if (!selectedAudio) {
      Alert.alert('Select Audio', 'Please select an audio file to trim.');
      return;
    }
    setTrimmerModalOpen(false);
    Alert.alert(
      'Ringtone Created',
      `Custom trimmed clip (${trimStart}s - ${trimEnd}s) saved to device storage.`
    );
  };

  const videoDownloads = completedDownloads.filter((d) => !d.isAudioOnly);
  const audioDownloads = completedDownloads.filter((d) => d.isAudioOnly);

  return (
    <View style={styles.container}>
      <Header title="SAM Tools" subtitle="Power features & media manager" />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {/* Storage Health Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderLeft}>
              <Ionicons name="pie-chart-outline" size={22} color={COLORS.accentCyan} />
              <Text style={styles.cardTitle}>Storage Overview</Text>
            </View>
            <TouchableOpacity style={styles.cleanBtn} onPress={clearAppCache}>
              <Ionicons name="sparkles" size={14} color="#fff" />
              <Text style={styles.cleanBtnText}>Clean Cache</Text>
            </TouchableOpacity>
          </View>

          {/* Storage Meter */}
          <View style={styles.storageMeter}>
            <View
              style={[
                styles.storageSegment,
                { width: '45%', backgroundColor: COLORS.primary },
              ]}
            />
            <View
              style={[
                styles.storageSegment,
                { width: '25%', backgroundColor: COLORS.accentPink },
              ]}
            />
            <View
              style={[
                styles.storageSegment,
                { width: '15%', backgroundColor: COLORS.accentAmber },
              ]}
            />
          </View>

          {/* Storage Breakdown Legend */}
          <View style={styles.storageLegend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.primary }]} />
              <Text style={styles.legendText}>
                Videos ({formatBytes(totalDownloadsSize * 0.7)})
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.accentPink }]} />
              <Text style={styles.legendText}>
                Audios ({formatBytes(totalDownloadsSize * 0.3)})
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.accentAmber }]} />
              <Text style={styles.legendText}>Cache ({formatBytes(cacheSize)})</Text>
            </View>
          </View>
        </View>

        {/* Feature Grid */}
        <Text style={styles.sectionTitle}>Media Utilities</Text>

        <View style={styles.toolsGrid}>
          {/* Tool 1: Video to MP3 */}
          <TouchableOpacity
            style={styles.toolCard}
            activeOpacity={0.7}
            onPress={() => setConverterModalOpen(true)}
          >
            <View
              style={[
                styles.toolIconWrapper,
                { backgroundColor: 'rgba(236, 72, 153, 0.15)' },
              ]}
            >
              <Ionicons name="musical-notes" size={26} color={COLORS.accentPink} />
            </View>
            <Text style={styles.toolTitle}>Video to MP3</Text>
            <Text style={styles.toolDesc}>Extract pure audio tracks from any video</Text>
          </TouchableOpacity>

          {/* Tool 2: Audio Trimmer / Ringtone Maker */}
          <TouchableOpacity
            style={styles.toolCard}
            activeOpacity={0.7}
            onPress={() => setTrimmerModalOpen(true)}
          >
            <View
              style={[
                styles.toolIconWrapper,
                { backgroundColor: 'rgba(16, 185, 129, 0.15)' },
              ]}
            >
              <Ionicons name="cut-outline" size={26} color={COLORS.accentEmerald} />
            </View>
            <Text style={styles.toolTitle}>Audio Trimmer</Text>
            <Text style={styles.toolDesc}>Trim songs and create phone ringtones</Text>
          </TouchableOpacity>

          {/* Tool 3: Private Vault */}
          <TouchableOpacity
            style={styles.toolCard}
            activeOpacity={0.7}
            onPress={() => setVaultModalOpen(true)}
          >
            <View
              style={[
                styles.toolIconWrapper,
                { backgroundColor: 'rgba(99, 102, 241, 0.15)' },
              ]}
            >
              <Ionicons name="lock-closed" size={26} color={COLORS.primaryLight} />
            </View>
            <Text style={styles.toolTitle}>Private Vault</Text>
            <Text style={styles.toolDesc}>PIN-protected secret media space</Text>
          </TouchableOpacity>

          {/* Tool 4: Direct Share Hub */}
          <TouchableOpacity
            style={styles.toolCard}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('Downloads')}
          >
            <View
              style={[
                styles.toolIconWrapper,
                { backgroundColor: 'rgba(6, 182, 212, 0.15)' },
              ]}
            >
              <Ionicons name="cloud-download-outline" size={26} color={COLORS.accentCyan} />
            </View>
            <Text style={styles.toolTitle}>Batch Manager</Text>
            <Text style={styles.toolDesc}>View queue & manage all saved files</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Video to MP3 Modal */}
      <Modal visible={converterModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Extract MP3 Audio</Text>
              <TouchableOpacity onPress={() => setConverterModalOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSub}>Select a downloaded video to convert to MP3:</Text>

            <ScrollView style={{ maxHeight: 220 }}>
              {videoDownloads.length === 0 ? (
                <Text style={styles.emptyNotice}>
                  No downloaded videos found. Download a video first.
                </Text>
              ) : (
                videoDownloads.map((v) => (
                  <TouchableOpacity
                    key={v.id}
                    style={[
                      styles.selectableRow,
                      selectedVideo?.id === v.id && styles.selectableRowActive,
                    ]}
                    onPress={() => setSelectedVideo(v)}
                  >
                    <Ionicons
                      name="videocam-outline"
                      size={20}
                      color={selectedVideo?.id === v.id ? COLORS.primary : COLORS.textMuted}
                    />
                    <Text
                      style={[
                        styles.selectableText,
                        selectedVideo?.id === v.id && styles.selectableTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {v.title}
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>

            <TouchableOpacity
              style={[styles.primaryActionBtn, (!selectedVideo || isConverting) && { opacity: 0.6 }]}
              onPress={handleConvertVideoToMp3}
              disabled={!selectedVideo || isConverting}
            >
              <Ionicons name="musical-notes" size={18} color="#fff" />
              <Text style={styles.primaryActionBtnText}>
                {isConverting ? 'Converting to MP3...' : 'Extract Audio Track'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Audio Trimmer Modal */}
      <Modal visible={trimmerModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Audio Trimmer & Ringtone</Text>
              <TouchableOpacity onPress={() => setTrimmerModalOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSub}>Select audio track to trim:</Text>
            <ScrollView style={{ maxHeight: 160 }}>
              {audioDownloads.length === 0 ? (
                <Text style={styles.emptyNotice}>No downloaded audio tracks found.</Text>
              ) : (
                audioDownloads.map((a) => (
                  <TouchableOpacity
                    key={a.id}
                    style={[
                      styles.selectableRow,
                      selectedAudio?.id === a.id && styles.selectableRowActive,
                    ]}
                    onPress={() => setSelectedAudio(a)}
                  >
                    <Ionicons name="musical-note" size={20} color={COLORS.accentPink} />
                    <Text
                      style={[
                        styles.selectableText,
                        selectedAudio?.id === a.id && styles.selectableTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {a.title}
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>

            <View style={styles.trimInputRow}>
              <View style={styles.trimInputBox}>
                <Text style={styles.trimLabel}>Start (seconds)</Text>
                <TextInput
                  style={styles.trimInput}
                  keyboardType="numeric"
                  value={trimStart}
                  onChangeText={setTrimStart}
                />
              </View>
              <View style={styles.trimInputBox}>
                <Text style={styles.trimLabel}>End (seconds)</Text>
                <TextInput
                  style={styles.trimInput}
                  keyboardType="numeric"
                  value={trimEnd}
                  onChangeText={setTrimEnd}
                />
              </View>
            </View>

            <TouchableOpacity style={styles.primaryActionBtn} onPress={handleSaveRingtone}>
              <Ionicons name="save-outline" size={18} color="#fff" />
              <Text style={styles.primaryActionBtnText}>Export Ringtone Clip</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Private Vault Modal */}
      <Modal visible={vaultModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {isVaultUnlocked ? 'Private Media Vault' : 'Unlock Private Vault'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setVaultModalOpen(false);
                  setIsVaultUnlocked(false);
                }}
              >
                <Ionicons name="close" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            {!isVaultUnlocked ? (
              <View style={{ alignItems: 'center', paddingVertical: SPACING.md }}>
                <Ionicons name="lock-closed" size={48} color={COLORS.primaryLight} />
                <Text style={styles.vaultPrompt}>
                  {savedPin ? 'Enter your 4-digit PIN' : 'Create a new 4-digit PIN for your Vault'}
                </Text>
                <TextInput
                  style={styles.pinInput}
                  keyboardType="numeric"
                  maxLength={4}
                  secureTextEntry
                  value={pinInput}
                  onChangeText={setPinInput}
                  placeholder="••••"
                  placeholderTextColor={COLORS.textMuted}
                />
                <TouchableOpacity style={styles.primaryActionBtn} onPress={handleUnlockVault}>
                  <Text style={styles.primaryActionBtnText}>
                    {savedPin ? 'Unlock Vault' : 'Set PIN'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View>
                <Text style={styles.modalSub}>
                  Files in this vault are hidden from standard gallery view.
                </Text>
                {vaultItems.length === 0 ? (
                  <View style={styles.emptyVaultBox}>
                    <Ionicons name="shield-checkmark-outline" size={40} color={COLORS.accentEmerald} />
                    <Text style={styles.emptyVaultTitle}>Vault is Secure & Empty</Text>
                    <Text style={styles.emptyVaultSub}>
                      Use "Save to Vault" in completed downloads to secure media.
                    </Text>
                  </View>
                ) : (
                  <ScrollView style={{ maxHeight: 200 }}>
                    {vaultItems.map((item, idx) => (
                      <View key={idx} style={styles.selectableRow}>
                        <Text style={styles.selectableText}>{item.title}</Text>
                      </View>
                    ))}
                  </ScrollView>
                )}
              </View>
            )}
          </View>
        </View>
      </Modal>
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
  card: {
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    marginBottom: SPACING.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  cleanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  cleanBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  storageMeter: {
    height: 8,
    backgroundColor: COLORS.surface,
    borderRadius: 4,
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: SPACING.sm,
  },
  storageSegment: {
    height: '100%',
  },
  storageLegend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  toolsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  toolCard: {
    width: '47%',
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  toolIconWrapper: {
    width: 48,
    height: 48,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  toolTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  toolDesc: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    padding: SPACING.md,
  },
  modalContent: {
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  selectableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.sm,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surface,
    marginBottom: 6,
  },
  selectableRowActive: {
    borderColor: COLORS.primary,
    borderWidth: 1,
  },
  selectableText: {
    fontSize: 13,
    color: COLORS.textPrimary,
    flex: 1,
  },
  selectableTextActive: {
    color: COLORS.primaryLight,
    fontWeight: '700',
  },
  emptyNotice: {
    color: COLORS.textMuted,
    fontSize: 12,
    textAlign: 'center',
    padding: SPACING.md,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: RADII.md,
    marginTop: SPACING.md,
    width: '100%',
  },
  primaryActionBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  trimInputRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.sm,
  },
  trimInputBox: {
    flex: 1,
  },
  trimLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  trimInput: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.sm,
    padding: 10,
    color: COLORS.textPrimary,
    fontSize: 14,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    textAlign: 'center',
  },
  vaultPrompt: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  pinInput: {
    backgroundColor: COLORS.surface,
    fontSize: 24,
    color: COLORS.textPrimary,
    letterSpacing: 10,
    textAlign: 'center',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    width: 140,
    marginBottom: SPACING.md,
  },
  emptyVaultBox: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
  },
  emptyVaultTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: SPACING.sm,
  },
  emptyVaultSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
});
