import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Audio } from 'expo-av';
import { getQuestionApi } from '../../src/services/questionApi';
import { createSessionApi } from '../../src/services/sessionApi';
import { Question } from '../../src/types/api';
import { colors, fonts, radius } from '../../src/theme/tokens';
import { TrackMetaLine } from '../../src/components/TrackBadge';
import { StarCueCard } from '../../src/components/StarCueCard';
import { AudioPlayerBar } from '../../src/components/AudioPlayerBar';
import { extractApiError, formatDuration } from '../../src/utils/format';

const TARGET_PRESETS = [120, 180, 300];
const IDLE_BARS = [
  14, 22, 18, 30, 24, 38, 28, 16, 34, 44, 26, 20, 48, 32, 22, 42, 36, 18, 28, 40,
  24, 16, 30, 20,
];

export default function MockPracticeScreen() {
  const { questionId } = useLocalSearchParams<{ questionId: string }>();
  const router = useRouter();

  const [question, setQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [targetSec, setTargetSec] = useState(120);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [meterTick, setMeterTick] = useState(0);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [webAudioBlob, setWebAudioBlob] = useState<Blob | null>(null);
  const [starNotes, setStarNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const nativeRecordingRef = useRef<Audio.Recording | null>(null);
  const webRecorderRef = useRef<MediaRecorder | null>(null);
  const webChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const meterRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const q = await getQuestionApi(Number(questionId));
        if (active) setQuestion(q);
      } catch (err) {
        if (active) setError(extractApiError(err, 'Could not load prompt.').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
      if (timerRef.current) clearInterval(timerRef.current);
      if (meterRef.current) clearInterval(meterRef.current);
      if (nativeRecordingRef.current) {
        void nativeRecordingRef.current.stopAndUnloadAsync();
      }
    };
  }, [questionId]);

  const startTimers = () => {
    setElapsedSec(0);
    if (timerRef.current) clearInterval(timerRef.current);
    if (meterRef.current) clearInterval(meterRef.current);
    timerRef.current = setInterval(() => setElapsedSec((p) => p + 1), 1000);
    meterRef.current = setInterval(() => setMeterTick((t) => t + 1), 180);
  };

  const stopTimers = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (meterRef.current) {
      clearInterval(meterRef.current);
      meterRef.current = null;
    }
  };

  const startRecording = async () => {
    setError(null);
    setAudioUri(null);
    setWebAudioBlob(null);

    if (Platform.OS === 'web') {
      try {
        if (!navigator?.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
          setError('Microphone recording is unavailable in this browser. Write STAR notes below to save.');
          return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        webChunksRef.current = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) webChunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(webChunksRef.current, {
            type: recorder.mimeType || 'audio/webm',
          });
          setWebAudioBlob(blob);
          setAudioUri(URL.createObjectURL(blob));
          stream.getTracks().forEach((t) => t.stop());
        };
        recorder.start();
        webRecorderRef.current = recorder;
        setIsRecording(true);
        startTimers();
      } catch {
        setError('Microphone access denied or missing. You can still submit written STAR notes below.');
      }
      return;
    }

    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        setError('Allow microphone access to record your answer.');
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      nativeRecordingRef.current = recording;
      setIsRecording(true);
      startTimers();
    } catch {
      setError('Could not start microphone recording on this device.');
    }
  };

  const stopRecording = async () => {
    stopTimers();
    setIsRecording(false);

    if (Platform.OS === 'web') {
      if (webRecorderRef.current && webRecorderRef.current.state !== 'inactive') {
        webRecorderRef.current.stop();
      }
      return;
    }

    try {
      const rec = nativeRecordingRef.current;
      if (!rec) return;
      await rec.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });
      const uri = rec.getURI();
      nativeRecordingRef.current = null;
      if (uri) setAudioUri(uri);
    } catch {
      setError('Could not finalize the recording.');
    }
  };

  const handleSubmitSession = async () => {
    if (!question) return;
    setError(null);
    if (isRecording) {
      setError('Stop recording before saving your session.');
      return;
    }
    if (!audioUri && !webAudioBlob && starNotes.trim().length === 0) {
      setError('Record a voice answer or add STAR notes before saving.');
      return;
    }

    setSubmitting(true);
    try {
      const saved = await createSessionApi({
        questionId: question.id,
        durationSec: elapsedSec,
        starNotes,
        audioUri,
        webAudioBlob,
      });
      router.replace(`/session/${saved.id}`);
    } catch (err) {
      setError(extractApiError(err, 'Could not upload your practice session.').message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="small" color={colors.ink} />
      </View>
    );
  }

  if (!question) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error || 'Prompt not found.'}</Text>
      </View>
    );
  }

  const remainingSec = Math.max(0, targetSec - elapsedSec);
  const overtime = elapsedSec > targetSec;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
    >
      {/* Question prompt directly on pure white canvas */}
      <View style={styles.promptSection}>
        <TrackMetaLine roleCategory={question.roleCategory} difficulty={question.difficulty} />
        <Text style={styles.qTitle}>{question.title}</Text>
        <Text style={styles.qPrompt}>{question.prompt}</Text>
        <View style={{ marginTop: 14 }}>
          <StarCueCard hints={question.starHints} />
        </View>
      </View>

      {/* SIGNATURE ELEMENT: Full-bleed Tactile Acoustic Recording Deck */}
      <View style={styles.deck}>
        <View style={styles.deckTop}>
          <View style={styles.statusWrap}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isRecording ? colors.record : audioUri ? colors.signal : colors.inkSubtle },
              ]}
            />
            <Text style={styles.statusText}>
              {isRecording ? 'REC' : audioUri ? 'RECORDED' : 'STANDBY'}
            </Text>
          </View>

          <View style={styles.paceRow}>
            {TARGET_PRESETS.map((sec) => (
              <Pressable
                key={sec}
                disabled={isRecording}
                onPress={() => setTargetSec(sec)}
                style={[styles.paceTab, targetSec === sec && styles.paceTabActive]}
              >
                <Text style={[styles.paceText, targetSec === sec && styles.paceTextActive]}>
                  {sec / 60}m
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Text style={[styles.clock, overtime && { color: colors.record }]}>
          {formatDuration(elapsedSec)}
        </Text>
        <Text style={styles.clockMeta}>
          {isRecording
            ? overtime
              ? `+${formatDuration(elapsedSec - targetSec)} over target`
              : `${formatDuration(remainingSec)} remaining`
            : audioUri
            ? 'Ready to preview or re-record'
            : `Target pace ${formatDuration(targetSec)}`}
        </Text>

        {/* Live acoustic level bars */}
        <View style={styles.meterRow}>
          {IDLE_BARS.map((base, i) => {
            const dynamicH = isRecording
              ? 10 + Math.round(((Math.sin(meterTick * 0.9 + i * 0.7) + 1) / 2) * 34)
              : Math.max(6, Math.round((base / 50) * 18));
            return (
              <View
                key={i}
                style={[
                  styles.meterBar,
                  {
                    height: dynamicH,
                    backgroundColor: isRecording
                      ? colors.record
                      : audioUri
                      ? colors.ink
                      : '#CBD2DC',
                  },
                ]}
              />
            );
          })}
        </View>

        {/* Circular tactile transport button */}
        <View style={styles.transportWrap}>
          <Pressable
            onPress={isRecording ? stopRecording : startRecording}
            accessibilityRole="button"
            accessibilityLabel={isRecording ? 'Stop recording' : 'Start voice recording'}
            style={({ pressed }) => [styles.transportRing, pressed && { transform: [{ scale: 0.96 }] }]}
          >
            <View style={[styles.transportCore, isRecording && styles.transportCoreStop]} />
          </Pressable>
          <Text style={styles.transportHint}>
            {isRecording ? 'Tap to stop' : audioUri ? 'Tap to record again' : 'Tap to start speaking'}
          </Text>
        </View>

        {audioUri ? (
          <View style={{ marginTop: 18 }}>
            <AudioPlayerBar
              uri={audioUri}
              fallbackDurationSec={elapsedSec}
              label="Local take preview"
            />
          </View>
        ) : null}
      </View>

      {/* Borderless STAR scratchpad directly on white canvas */}
      <View style={styles.notesSection}>
        <Text style={styles.notesLabel}>STAR OUTLINE NOTES</Text>
        <TextInput
          style={styles.notesInput}
          value={starNotes}
          onChangeText={setStarNotes}
          placeholder={'S — Context & constraints\nT — Your specific responsibility\nA — Engineering actions you took\nR — Quantified outcome'}
          placeholderTextColor={colors.inkSubtle}
          multiline
          textAlignVertical="top"
        />

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <Pressable
          onPress={handleSubmitSession}
          disabled={submitting || isRecording}
          style={({ pressed }) => [
            styles.saveBtn,
            (pressed || submitting || isRecording) && { opacity: 0.75 },
          ]}
        >
          {submitting ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.saveBtnText}>Save & self-evaluate</Text>
          )}
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scroll: {
    paddingBottom: 42,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.canvas,
  },
  promptSection: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
  },
  qTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: colors.ink,
    marginTop: 8,
    lineHeight: 28,
  },
  qPrompt: {
    fontSize: 14.5,
    color: colors.inkSecondary,
    lineHeight: 22,
    marginTop: 8,
  },
  deck: {
    backgroundColor: colors.deckBg,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.hairline,
    paddingHorizontal: 20,
    paddingVertical: 22,
  },
  deckTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statusWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontFamily: fonts.mono,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.inkSecondary,
  },
  paceRow: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: colors.wellPressed,
    padding: 3,
    borderRadius: radius.pill,
  },
  paceTab: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  paceTabActive: {
    backgroundColor: colors.canvas,
  },
  paceText: {
    fontFamily: fonts.mono,
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.inkMuted,
  },
  paceTextActive: {
    color: colors.ink,
    fontWeight: '700',
  },
  clock: {
    fontFamily: fonts.mono,
    fontSize: 48,
    fontWeight: '700',
    letterSpacing: -1.5,
    color: colors.ink,
    textAlign: 'center',
  },
  clockMeta: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  meterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    gap: 4,
    marginVertical: 18,
  },
  meterBar: {
    width: 3,
    borderRadius: 2,
  },
  transportWrap: {
    alignItems: 'center',
    gap: 10,
  },
  transportRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2.5,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.canvas,
  },
  transportCore: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.record,
  },
  transportCoreStop: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: colors.record,
  },
  transportHint: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.inkMuted,
  },
  notesSection: {
    paddingHorizontal: 20,
    paddingTop: 22,
    gap: 12,
  },
  notesLabel: {
    fontFamily: fonts.mono,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: colors.inkMuted,
  },
  notesInput: {
    minHeight: 112,
    fontSize: 14.5,
    lineHeight: 22,
    color: colors.ink,
    backgroundColor: colors.well,
    borderRadius: radius.sm,
    padding: 14,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.record,
  },
  saveBtn: {
    height: 50,
    borderRadius: radius.pill,
    backgroundColor: colors.signal,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.white,
  },
});
