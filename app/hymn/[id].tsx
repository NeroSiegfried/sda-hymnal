import { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, Stack, useRouter } from 'expo-router';
import { hymnMap } from '../../src/data/hymns';
import { useFavourites } from '../../src/store/favourites';
import { useCustomHymns } from '../../src/store/customHymns';
import { createHymnAudioEngine, HymnAudioEngine } from '../../src/audio/engine';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/constants/theme';
import { VoicePart, ViewMode } from '../../src/types';
import SheetMusicView from '../../src/components/SheetMusicView';
import LyricsView from '../../src/components/LyricsView';
import VoicePartSelector from '../../src/components/VoicePartSelector';
import PlaybackControls from '../../src/components/PlaybackControls';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const VOICE_PART_COLORS: Record<VoicePart, string> = {
  soprano: Colors.soprano,
  alto: Colors.alto,
  tenor: Colors.tenor,
  bass: Colors.bass,
};

export default function HymnDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const hymnNumber = parseInt(id || '0', 10);
  const { getHymn: getCustomHymn } = useCustomHymns();
  const hymn = hymnMap.get(hymnNumber) || getCustomHymn(hymnNumber);
  const isCustomHymn = !!getCustomHymn(hymnNumber);
  const isOfficialHymn = !!hymnMap.get(hymnNumber);

  const { isFavourite, toggleFavourite } = useFavourites();

  // View mode: sheet music vs lyrics
  const [viewMode, setViewMode] = useState<ViewMode>('sheet');

  // Voice parts active state
  const [activeParts, setActiveParts] = useState<Record<VoicePart, boolean>>({
    soprano: true,
    alto: true,
    tenor: true,
    bass: true,
  });

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);

  const engineRef = useRef<HymnAudioEngine | null>(null);

  // Initialize audio engine
  useEffect(() => {
    const engine = createHymnAudioEngine();
    engineRef.current = engine;

    engine.onStatusUpdate((pos, playing) => {
      setPositionMs(pos);
      setIsPlaying(playing);
    });

    return () => {
      engine.unload();
    };
  }, []);

  // Re-prepare audio when active parts change
  const prepareAudio = useCallback(async () => {
    if (!hymn || !engineRef.current) return;

    const hasActivepart = Object.values(activeParts).some(v => v);
    if (!hasActivepart) return;

    setIsLoading(true);
    try {
      await engineRef.current.prepare(hymn.voiceParts, activeParts, hymn.tempo);
      setDurationMs(engineRef.current.getDurationMs());
    } catch (e) {
      console.warn('Failed to prepare audio:', e);
      Alert.alert('Audio Error', 'Failed to prepare audio playback.');
    } finally {
      setIsLoading(false);
    }
  }, [hymn, activeParts]);

  useEffect(() => {
    prepareAudio();
  }, [prepareAudio]);

  const togglePart = (part: VoicePart) => {
    setActiveParts(prev => ({ ...prev, [part]: !prev[part] }));
    // Stop playback when changing parts
    if (isPlaying) {
      engineRef.current?.stop();
      setIsPlaying(false);
    }
  };

  const handlePlayPause = async () => {
    if (!engineRef.current) return;
    if (isPlaying) {
      await engineRef.current.pause();
    } else {
      await engineRef.current.play();
    }
  };

  const handleStop = async () => {
    if (!engineRef.current) return;
    await engineRef.current.stop();
    setIsPlaying(false);
    setPositionMs(0);
  };

  const handleSeek = useCallback(async (ms: number) => {
    if (!engineRef.current) return;
    setPositionMs(ms);
    await engineRef.current.seek(ms);
  }, []);

  if (!hymn) {
    return (
      <View style={styles.errorContainer}>
        <Stack.Screen
          options={{
            title: 'Not Found',
            headerLeft: () => (
              <TouchableOpacity
                onPress={() => router.canGoBack() ? router.back() : router.replace('/')}
                style={{ paddingRight: 16 }}
              >
                <Ionicons name="arrow-back" size={24} color={Colors.textLight} />
              </TouchableOpacity>
            ),
          }}
        />
        <Ionicons name="alert-circle-outline" size={64} color={Colors.error} />
        <Text style={styles.errorText}>Hymn not found</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: `#${hymn.number} ${hymn.title}`,
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => router.canGoBack() ? router.back() : router.replace('/')}
              style={{ paddingLeft: 8, paddingRight: 16 }}
            >
              <Ionicons name="arrow-back" size={24} color={Colors.textLight} />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 8 }}>
              {/* Clone button (available for all hymns) */}
              <TouchableOpacity
                onPress={() => router.push(`/hymn/edit?id=${hymn.number}&clone=true`)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="copy-outline" size={22} color={Colors.textLight} />
              </TouchableOpacity>
              {/* Edit button (only for custom hymns) */}
              {isCustomHymn && (
                <TouchableOpacity
                  onPress={() => router.push(`/hymn/edit?id=${hymn.number}`)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="create-outline" size={22} color={Colors.textLight} />
                </TouchableOpacity>
              )}
              {/* Favourite button */}
              <TouchableOpacity
                onPress={() => toggleFavourite(hymn.number)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={isFavourite(hymn.number) ? 'heart' : 'heart-outline'}
                  size={24}
                  color={isFavourite(hymn.number) ? Colors.favourite : Colors.textLight}
                />
              </TouchableOpacity>
            </View>
          ),
        }}
      />
      <View style={styles.container}>
        {/* View Mode Toggle */}
        <View style={styles.modeToggle}>
          <TouchableOpacity
            style={[styles.modeButton, viewMode === 'sheet' && styles.modeButtonActive]}
            onPress={() => setViewMode('sheet')}
          >
            <Ionicons
              name="musical-notes"
              size={18}
              color={viewMode === 'sheet' ? Colors.textLight : Colors.primary}
            />
            <Text
              style={[styles.modeButtonText, viewMode === 'sheet' && styles.modeButtonTextActive]}
            >
              Sheet Music
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeButton, viewMode === 'lyrics' && styles.modeButtonActive]}
            onPress={() => setViewMode('lyrics')}
          >
            <Ionicons
              name="document-text"
              size={18}
              color={viewMode === 'lyrics' ? Colors.textLight : Colors.primary}
            />
            <Text
              style={[styles.modeButtonText, viewMode === 'lyrics' && styles.modeButtonTextActive]}
            >
              Lyrics
            </Text>
          </TouchableOpacity>
        </View>

        {/* Main Content Area */}
        <ScrollView style={styles.contentArea} contentContainerStyle={styles.contentContainer}>
          {viewMode === 'sheet' ? (
            <SheetMusicView hymn={hymn} activeParts={activeParts} currentBeat={positionMs} onSeek={handleSeek} />
          ) : (
            <LyricsView hymn={hymn} />
          )}
        </ScrollView>

        {/* Bottom Controls */}
        <View style={styles.controlsArea}>
          {/* Voice Part Selector */}
          <VoicePartSelector activeParts={activeParts} onToggle={togglePart} />

          {/* Playback Controls */}
          <PlaybackControls
            isPlaying={isPlaying}
            isLoading={isLoading}
            positionMs={positionMs}
            durationMs={durationMs}
            onPlayPause={handlePlayPause}
            onStop={handleStop}
          />
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  errorText: {
    fontSize: FontSize.xl,
    color: Colors.error,
    marginTop: Spacing.md,
  },
  modeToggle: {
    flexDirection: 'row',
    marginHorizontal: Spacing.lg,
    marginVertical: Spacing.md,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: BorderRadius.lg,
    padding: 4,
  },
  modeButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    gap: 6,
  },
  modeButtonActive: {
    backgroundColor: Colors.primary,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  modeButtonText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.primary,
  },
  modeButtonTextActive: {
    color: Colors.textLight,
  },
  contentArea: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  controlsArea: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingBottom: 34, // Safe area for bottom
    paddingTop: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
});
