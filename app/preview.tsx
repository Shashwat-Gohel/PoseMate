import { ActivityIndicator, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as MediaLibrary from 'expo-media-library';
import { useEffect, useState } from 'react';
import { colors, radii, spacing, typography } from '@/constants/theme';
import * as Haptics from 'expo-haptics';
import * as Sharing from 'expo-sharing';
import { VideoView, useVideoPlayer } from 'expo-video';
import { FFmpegKit } from 'ffmpeg-kit-react-native';
import * as FileSystem from 'expo-file-system';
import { cameraPresets, defaultCameraPreset } from '@/constants/cameraPresets';

type PreviewMediaType = 'photo' | 'video';

export default function PreviewScreen() {
  const { capturedUri, referenceUri, mediaType: rawMediaType, presetId } = useLocalSearchParams<{
    capturedUri?: string;
    referenceUri?: string;
    mediaType?: string;
    presetId?: string;
  }>();
  const mediaType: PreviewMediaType | null =
    !rawMediaType ? 'photo' : rawMediaType === 'photo' || rawMediaType === 'video' ? rawMediaType : null;
  const isVideo = mediaType === 'video';
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const selectedPreset = cameraPresets.find((preset) => preset.id === presetId) ?? defaultCameraPreset;
  const [processedUri, setProcessedUri] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(isVideo && !!capturedUri && Platform.OS !== 'web');

  const escapeShellPath = (path: string) => `"${path.replace(/([\\"$`])/g, '\\$1')}"`;

  const filterForPreset = (id: string) => {
    switch (id) {
      case 'leica-mono': return 'hue=s=0,eq=contrast=1.18:brightness=0.02';
      case 'fuji-soft': return 'colorbalance=rs=.04:gs=.01:bs=-.02,eq=saturation=1.08:gamma=1.04';
      case 'classic-digicam': return 'eq=contrast=1.12:saturation=1.08:gamma=0.96,colorbalance=bs=.04';
      case 'polaroid-pop': return 'eq=contrast=1.04:saturation=1.24:brightness=0.03,colorbalance=rs=.05:gs=.02:bs=-.02';
      case 'cinema-35': return 'colorbalance=rs=.08:gs=.01:bs=-.07,eq=contrast=1.1:saturation=1.08';
      case 'golden-hour': return 'colorbalance=rs=.12:gs=.04:bs=-.08,eq=saturation=1.12:brightness=0.03';
      case 'sunset': return 'colorbalance=rs=.16:gs=.02:bs=-.12,eq=contrast=1.12:saturation=1.16';
      case 'blue-hour': return 'colorbalance=rs=-.08:gs=.01:bs=.16,eq=contrast=1.08:saturation=1.06';
      case 'city-night': return 'colorbalance=rs=.03:gs=-.03:bs=.12,eq=contrast=1.22:brightness=-.02';
      case 'beach-day': return 'colorbalance=rs=-.03:gs=.05:bs=.08,eq=brightness=0.06:saturation=1.08:gamma=1.06';
      default: return 'null';
    }
  };

  useEffect(() => {
    if (!isVideo || !capturedUri || Platform.OS === 'web') return;
    let cancelled = false;
    const processVideo = async () => {
      try {
        const outputUri = `${FileSystem.cacheDirectory}posemate-${Date.now()}.mp4`;
        const command = `-y -i ${escapeShellPath(capturedUri)} -vf ${escapeShellPath(filterForPreset(selectedPreset.id))} -c:v mpeg4 -q:v 3 -c:a copy ${escapeShellPath(outputUri)}`;
        const session = await FFmpegKit.execute(command);
        const returnCode = await session.getReturnCode();
        if (!cancelled && returnCode?.isValueSuccess?.()) setProcessedUri(outputUri);
      } catch {
        // The original capture remains available if native processing fails.
      } finally {
        if (!cancelled) setIsProcessing(false);
      }
    };
    void processVideo();
    return () => { cancelled = true; };
  }, [capturedUri, isVideo, selectedPreset.id]);

  const exportUri = processedUri ?? capturedUri;

  const videoPlayer = useVideoPlayer(isVideo && exportUri ? exportUri : null, (player) => {
    player.loop = false;
    player.muted = true;
  });

  const savePhoto = async () => {
    if (!exportUri || isSaving || saved) return;
    setIsSaving(true);
    setError(null);
    try {
      if (Platform.OS === 'web') {
        // On iOS Safari, <a download> does NOT save to Camera Roll.
        // Use Web Share API (navigator.share with a File) → iOS Share Sheet → "Save Image"
        try {
          const response = await fetch(exportUri!);
          const blob = await response.blob();
          const filename = `PoseMate_${Date.now()}.jpg`;
          const file = new File([blob], filename, { type: 'image/jpeg' });
          if (
            typeof navigator !== 'undefined' &&
            navigator.share &&
            navigator.canShare &&
            navigator.canShare({ files: [file] })
          ) {
            await navigator.share({ files: [file], title: 'PoseMate Photo' });
            setSaved(true);
            return;
          }
        } catch (shareErr: any) {
          if (shareErr?.name === 'AbortError') {
            // User cancelled share sheet — treat as "not saved" but don't show error
            return;
          }
          // navigator.share failed — fall through to <a download> as last resort
        }
        // Fallback: <a download> (works on desktop browsers, limited on mobile)
        const link = document.createElement('a');
        link.href = exportUri!;
        link.download = `PoseMate_${Date.now()}.jpg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setSaved(true);
        return;
      }

      const permission = await MediaLibrary.requestPermissionsAsync(true);
      if (!permission.granted) {
        setError('Photo access is needed to save this image. Please enable photo/gallery permission in Settings and try again.');
        return;
      }
      // Use modern Asset.create if available, fallback to createAssetAsync
      let savedAsset = null;
      if (typeof (MediaLibrary as any).Asset?.create === 'function') {
        savedAsset = await (MediaLibrary as any).Asset.create(capturedUri);
      } else if (typeof (MediaLibrary as any).createAssetAsync === 'function') {
        savedAsset = await (MediaLibrary as any).createAssetAsync(capturedUri);
      }
      if (savedAsset) {
        setSaved(true);
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        setError('Could not save photo to device library.');
      }
    } catch (err: any) {
      console.error('Failed to save photo:', err);
      setError(err?.message || 'We could not save the photo. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const saveVideo = async () => {
    if (!capturedUri || isSaving || saved) return;
    if (Platform.OS === 'web') {
      setError('Saving videos directly to Photos is not supported on web. Use Share to download or export.');
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      const permission = await MediaLibrary.requestPermissionsAsync(true);
      if (!permission.granted) {
        setError('Photo library access is needed to save this video. Please enable permission in Settings and try again.');
        return;
      }
      const savedAsset = await MediaLibrary.createAssetAsync(exportUri!);
      if (savedAsset) {
        setSaved(true);
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        setError('Could not save video to device library.');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : null;
      setError(message || 'We could not save the video. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = () => {
    if (isVideo) {
      void saveVideo();
    } else {
      void savePhoto();
    }
  };

  const sharePhoto = async () => {
    if (!exportUri || isSharing) return;
    setIsSharing(true);
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.share) {
        // Use Web Share API if supported by Safari / browser
        const response = await fetch(exportUri!);
        const blob = await response.blob();
        const file = new File([blob], `PoseMate_${Date.now()}.jpg`, { type: 'image/jpeg' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: 'PoseMate Photo',
          });
          return;
        }
      }

      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        setError('Sharing is not available on this device.');
        return;
      }
      await Sharing.shareAsync(exportUri!, {
        mimeType: isVideo ? 'video/mp4' : 'image/jpeg',
        dialogTitle: 'Share your photo',
        UTI: 'public.jpeg',
      });
    } catch (err: any) {
      if (err?.name === 'AbortError') return; // User simply cancelled share sheet
      setError('Could not open the share sheet. Please try again.');
    } finally {
      setIsSharing(false);
    }
  };

  if (!capturedUri || !mediaType) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.emptyTitle}>{!mediaType ? 'Unsupported media type' : isVideo ? 'Video unavailable' : 'Photo unavailable'}</Text>
        <Pressable accessibilityLabel="Return to Camera" style={styles.saveButton} onPress={() => router.replace('/')}><Text style={styles.saveButtonText}>Return to Camera</Text></Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* iOS Navigation Bar */}
        <View style={styles.iosNavBar}>
          <Pressable accessibilityLabel="Discard and return" style={({ pressed }) => [styles.navActionButton, pressed && styles.pressed]} onPress={() => router.replace('/')}>
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </Pressable>
          <View style={styles.navTitleCenter}>
            <Text style={styles.navTitle}>{isVideo ? 'Video Preview' : 'Photo Preview'}</Text>
          <Text style={styles.navSubtitle}>{isVideo ? (isProcessing ? 'APPLYING LOOK…' : `${selectedPreset.name.toUpperCase()} VIDEO`) : 'ORIGINAL CAPTURE'}</Text>
          </View>
          {!isVideo && referenceUri ? (
            <Pressable
              accessibilityLabel={compareMode ? 'Exit comparison mode' : 'Compare with reference'}
              style={({ pressed }) => [styles.compareToggleButton, compareMode && styles.compareToggleButtonActive, pressed && styles.pressed]}
              onPress={() => setCompareMode((c) => !c)}
            >
              <Ionicons name="git-compare-outline" size={18} color={compareMode ? colors.accent : '#FFFFFF'} />
            </Pressable>
          ) : (
            <View style={styles.navPlaceholder} />
          )}
        </View>

        {/* Media Viewport */}
        {isVideo ? (
          <View style={styles.photoViewport}>
            <VideoView
              player={videoPlayer}
              style={styles.image}
              nativeControls
              contentFit="contain"
            />
          </View>
        ) : compareMode && referenceUri ? (
          <View style={styles.compareContainer}>
            <View style={styles.compareHalf}>
              <Image source={{ uri: capturedUri }} style={styles.image} resizeMode="cover" />
              <View style={styles.compareLabel}>
                <Text style={styles.compareLabelText}>CAPTURED</Text>
              </View>
            </View>
            <View style={styles.compareDivider} />
            <View style={styles.compareHalf}>
              <Image source={{ uri: referenceUri }} style={styles.image} resizeMode="cover" />
              <View style={styles.compareLabel}>
                <Text style={styles.compareLabelText}>REFERENCE</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.photoViewport}>
            <Image source={{ uri: capturedUri }} style={styles.image} resizeMode="contain" />
          </View>
        )}

        {error ? (
          <View style={styles.errorPill}>
            <Ionicons name="alert-circle" size={17} color={colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {saved ? (
          <View style={styles.successPill}>
            <Ionicons name="checkmark-circle" size={17} color={colors.success} />
            <Text style={styles.successText}>Saved to Photos</Text>
          </View>
        ) : null}

        {/* iOS Bottom Action Deck */}
        <View style={styles.bottomDock}>
          <Pressable accessibilityLabel="Retake Photo" style={({ pressed }) => [styles.retakeButton, pressed && styles.pressed]} onPress={() => router.back()} disabled={isSaving}>
            <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
            <Text style={styles.retakeButtonText}>Retake</Text>
          </Pressable>

          <Pressable
            accessibilityLabel="Share photo"
            style={({ pressed }) => [styles.shareButton, isSharing && styles.disabled, pressed && styles.pressed]}
            onPress={sharePhoto}
            disabled={isSharing}
          >
            {isSharing
              ? <ActivityIndicator size="small" color="#FFFFFF" />
              : <Ionicons name="share-outline" size={19} color="#FFFFFF" />}
            <Text style={styles.shareButtonText}>Share</Text>
          </Pressable>

          <Pressable accessibilityLabel={isVideo ? 'Save filtered video to Photos' : 'Save photo to Photos'} style={({ pressed }) => [styles.saveButton, (isSaving || saved || isProcessing) && styles.disabled, pressed && styles.pressed]} onPress={handleSave} disabled={isSaving || saved || isProcessing}>
            {isSaving || isProcessing ? <ActivityIndicator size="small" color="#000000" /> : <Ionicons name={saved ? "checkmark" : "download-outline"} size={19} color="#000000" />}
            <Text style={styles.saveButtonText}>{saved ? 'Saved' : isVideo ? (isProcessing ? 'Processing…' : 'Save Video') : 'Save Photo'}</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#000000' },
  centered: { flex: 1, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.lg },
  emptyTitle: { color: colors.text, fontSize: 17, fontWeight: '600' },
  container: { flex: 1, paddingHorizontal: spacing.md, paddingBottom: spacing.lg },

  iosNavBar: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  navActionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(44, 44, 46, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitleCenter: { alignItems: 'center' },
  navTitle: { color: colors.text, fontSize: 17, fontWeight: '600', letterSpacing: -0.3 },
  navSubtitle: { color: colors.accent, fontSize: 9.5, fontWeight: '700', letterSpacing: 0.8, marginTop: 1 },
  navPlaceholder: { width: 36 },
  compareToggleButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(44, 44, 46, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compareToggleButtonActive: {
    backgroundColor: 'rgba(255, 214, 10, 0.2)',
    borderWidth: 1,
    borderColor: colors.accent,
  },
  compareContainer: {
    flex: 1,
    borderRadius: 24,
    overflow: 'hidden',
    marginVertical: spacing.sm,
  },
  compareHalf: {
    flex: 1,
    position: 'relative',
  },
  compareDivider: {
    height: 2,
    backgroundColor: colors.accent,
  },
  compareLabel: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  compareLabelText: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  pressed: { opacity: 0.7 },

  photoViewport: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: '#0A0A0A',
    overflow: 'hidden',
    marginVertical: spacing.sm,
  },
  image: { width: '100%', height: '100%' },

  errorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 59, 48, 0.15)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radii.pill,
    marginBottom: spacing.sm,
  },
  errorText: { color: colors.danger, fontSize: 13, fontWeight: '500' },

  successPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(52, 199, 89, 0.15)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radii.pill,
    marginBottom: spacing.sm,
  },
  successText: { color: colors.success, fontSize: 13, fontWeight: '600' },

  bottomDock: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  retakeButton: {
    flex: 1,
    height: 52,
    borderRadius: radii.lg,
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: '#2C2C2E',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  retakeButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  shareButton: {
    flex: 1,
    height: 52,
    borderRadius: radii.lg,
    backgroundColor: colors.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  shareButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },

  saveButton: {
    flex: 1.5,
    height: 52,
    borderRadius: radii.lg,
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveButtonText: { color: '#000000', fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.6 },
});
