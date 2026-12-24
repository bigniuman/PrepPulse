import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { colors, fonts, radius } from '../theme/tokens';
import { formatDuration } from '../utils/format';

// Deterministic studio acoustic contour for visual scrubber
const WAVE_BARS = [
  24, 42, 68, 52, 85, 92, 60, 38, 74, 88, 66, 48, 30, 58, 94, 78, 50, 64, 82, 44,
  36, 70, 90, 56, 40, 62, 46, 28,
];

export function AudioPlayerBar({
  uri,
  fallbackDurationSec = 0,
  label = 'Voice recording',
}: {
  uri: string | null;
  fallbackDurationSec?: number;
  label?: string;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [positionSec, setPositionSec] = useState(0);
  const [durationSec, setDurationSec] = useState(fallbackDurationSec);
  const [error, setError] = useState<string | null>(null);

  const soundRef = useRef<Audio.Sound | null>(null);
  const webAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setDurationSec(fallbackDurationSec);
  }, [fallbackDurationSec]);

  useEffect(() => {
    return () => {
      if (soundRef.current) {
        void soundRef.current.unloadAsync();
        soundRef.current = null;
      }
      if (webAudioRef.current) {
        webAudioRef.current.pause();
        webAudioRef.current.src = '';
        webAudioRef.current = null;
      }
    };
  }, [uri]);

  if (!uri) {
    return (
      <View style={styles.emptyRow}>
        <Ionicons name="document-text-outline" size={16} color={colors.inkSubtle} />
        <Text style={styles.emptyText}>Written STAR outline only — no audio attached</Text>
      </View>
    );
  }

  const togglePlayback = async () => {
    setError(null);

    if (Platform.OS === 'web') {
      try {
        if (!webAudioRef.current) {
          const audio = new window.Audio(uri);
          audio.onloadedmetadata = () => {
            if (Number.isFinite(audio.duration) && audio.duration > 0) {
              setDurationSec(Math.round(audio.duration));
            }
          };
          audio.ontimeupdate = () => setPositionSec(audio.currentTime);
          audio.onended = () => {
            setIsPlaying(false);
            setPositionSec(0);
          };
          audio.onerror = () => {
            setIsPlaying(false);
            setError('Unable to load audio clip.');
          };
          webAudioRef.current = audio;
        }
        const audio = webAudioRef.current;
        if (isPlaying) {
          audio.pause();
          setIsPlaying(false);
        } else {
          setLoading(true);
          await audio.play();
          setLoading(false);
          setIsPlaying(true);
        }
      } catch {
        setLoading(false);
        setIsPlaying(false);
        setError('Playback blocked or audio unavailable.');
      }
      return;
    }

    try {
      if (!soundRef.current) {
        setLoading(true);
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
        });
        const { sound } = await Audio.Sound.createAsync(
          { uri },
          { shouldPlay: true },
          (status) => {
            if (!status.isLoaded) return;
            setPositionSec((status.positionMillis || 0) / 1000);
            if (status.durationMillis) {
              setDurationSec(Math.round(status.durationMillis / 1000));
            }
            if (status.didJustFinish) {
              setIsPlaying(false);
              setPositionSec(0);
            }
          }
        );
        soundRef.current = sound;
        setLoading(false);
        setIsPlaying(true);
        return;
      }

      if (isPlaying) {
        await soundRef.current.pauseAsync();
        setIsPlaying(false);
      } else {
        const st = await soundRef.current.getStatusAsync();
        if (st.isLoaded && st.durationMillis && st.positionMillis >= st.durationMillis - 150) {
          await soundRef.current.setPositionAsync(0);
        }
        await soundRef.current.playAsync();
        setIsPlaying(true);
      }
    } catch {
      setLoading(false);
      setIsPlaying(false);
      setError('Could not play audio on this device.');
    }
  };

  const progressRatio = durationSec > 0 ? Math.min(1, positionSec / durationSec) : 0;
  const activeBars = Math.round(progressRatio * WAVE_BARS.length);

  return (
    <View style={styles.strip}>
      <Pressable
        onPress={togglePlayback}
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? 'Pause audio' : 'Play audio'}
        style={({ pressed }) => [styles.playBtn, pressed && { opacity: 0.8 }]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={colors.white} />
        ) : (
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={18}
            color={colors.white}
            style={!isPlaying ? { marginLeft: 2 } : undefined}
          />
        )}
      </Pressable>

      <View style={styles.middle}>
        <View style={styles.metaRow}>
          <Text style={styles.label} numberOfLines={1}>
            {label}
          </Text>
          <Text style={styles.time}>
            {formatDuration(positionSec)} / {formatDuration(durationSec)}
          </Text>
        </View>

        <View style={styles.waveRow}>
          {WAVE_BARS.map((h, i) => (
            <View
              key={i}
              style={[
                styles.bar,
                {
                  height: Math.max(5, Math.round((h / 100) * 24)),
                  backgroundColor:
                    i < activeBars
                      ? colors.ink
                      : isPlaying && i === activeBars
                      ? colors.record
                      : '#CBD2DC',
                },
              ]}
            />
          ))}
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.well,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  playBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  middle: {
    flex: 1,
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.inkSecondary,
    flex: 1,
  },
  time: {
    fontFamily: fonts.mono,
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.ink,
  },
  waveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 24,
    gap: 2,
  },
  bar: {
    flex: 1,
    borderRadius: 2,
    maxWidth: 4,
  },
  error: {
    fontSize: 11.5,
    color: colors.record,
  },
  emptyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.hairline,
  },
  emptyText: {
    fontSize: 13,
    color: colors.inkMuted,
  },
});
