import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { colors, radius } from '../theme/tokens';
import { formatDuration } from '../utils/format';

export function AudioPlayerBar({
  uri,
  fallbackDurationSec = 0,
  label = 'Recorded Answer Audio',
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
      <View style={styles.emptyBox}>
        <Ionicons name="mic-off-outline" size={18} color={colors.inkMuted} />
        <Text style={styles.emptyText}>No audio recording attached (STAR notes only)</Text>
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
          audio.ontimeupdate = () => {
            setPositionSec(audio.currentTime);
          };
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
        setError('Playback blocked or audio file unavailable.');
      }
      return;
    }

    // Native iOS / Android via expo-av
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

  const progressPct =
    durationSec > 0 ? Math.min(100, Math.round((positionSec / durationSec) * 100)) : 0;

  return (
    <View style={styles.card}>
      <Pressable
        onPress={togglePlayback}
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? 'Pause audio' : 'Play audio'}
        style={({ pressed }) => [styles.playBtn, pressed && { opacity: 0.85 }]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={colors.white} />
        ) : (
          <Ionicons name={isPlaying ? 'pause' : 'play'} size={20} color={colors.white} />
        )}
      </Pressable>

      <View style={styles.info}>
        <View style={styles.topRow}>
          <Text style={styles.title}>{label}</Text>
          <Text style={styles.time}>
            {formatDuration(positionSec)} / {formatDuration(durationSec)}
          </Text>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progressPct}%` }]} />
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  playBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
  time: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  track: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: '#CBD5E1',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.primaryBright,
    borderRadius: radius.pill,
  },
  error: {
    fontSize: 11,
    color: colors.danger,
  },
  emptyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyText: {
    fontSize: 13,
    color: colors.inkMuted,
  },
});
