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
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { getQuestionApi } from '../../src/services/questionApi';
import { createSessionApi } from '../../src/services/sessionApi';
import { Question } from '../../src/types/api';
import { colors, radius } from '../../src/theme/tokens';
import { DifficultyBadge, TrackBadge } from '../../src/components/TrackBadge';
import { StarCueCard } from '../../src/components/StarCueCard';
import { AudioPlayerBar } from '../../src/components/AudioPlayerBar';
import { extractApiError, formatDuration } from '../../src/utils/format';

const TARGET_PRESETS = [120, 180, 300];

export default function MockPracticeScreen() {
  const { questionId } = useLocalSearchParams<{ questionId: string }>();
  const router = useRouter();

  const [question, setQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Timer & recording state
  const [targetSec, setTargetSec] = useState(120);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [webAudioBlob, setWebAudioBlob] = useState<Blob | null>(null);
  const [starNotes, setStarNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const nativeRecordingRef = useRef<Audio.Recording | null>(null);
  const webRecorderRef = useRef<MediaRecorder | null>(null);
  const webChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const q = await getQuestionApi(Number(questionId));
        if (active) setQuestion(q);
      } catch (err) {
        if (active) setError(extractApiError(err, 'Could not load question.').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
      if (timerRef.current) clearInterval(timerRef.current);
      if (nativeRecordingRef.current) {
        void nativeRecordingRef.current.stopAndUnloadAsync();
      }
    };
  }, [questionId]);

  const startTimer = () => {
    setElapsedSec(0);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startRecording = async () => {
    setError(null);
    setAudioUri(null);
    setWebAudioBlob(null);

    if (Platform.OS === 'web') {
      try {
        if (!navigator?.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
          setError(
            'Browser microphone recording is unavailable in this environment. You can still submit structured STAR bullet notes below.'
          );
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
        startTimer();
      } catch {
        setError(
          'Microphone permission denied or no microphone detected. You can still write STAR key points and submit.'
        );
      }
      return;
    }

    // Native iOS / Android via expo-av
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        setError('Microphone permission is required to record your voice answer.');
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
      startTimer();
    } catch {
      setError('Could not start native audio recording on this device.');
    }
  };

  const stopRecording = async () => {
    stopTimer();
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
      setError('Error finalizing audio recording.');
    }
  };

  const handleSubmitSession = async () => {
    if (!question) return;
    setError(null);
    if (isRecording) {
      setError('Please stop recording before submitting your answer.');
      return;
    }
    if (!audioUri && !webAudioBlob && starNotes.trim().length === 0) {
      setError('Record a voice answer or enter STAR bullet notes before saving.');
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
      setError(extractApiError(err, 'Failed to upload practice session.').message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primaryBright} />
      </View>
    );
  }

  if (!question) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error || 'Question not found.'}</Text>
      </View>
    );
  }

  const remainingSec = Math.max(0, targetSec - elapsedSec);
  const overtime = elapsedSec > targetSec;

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      {/* Question Prompt Card */}
      <View style={styles.card}>
        <View style={styles.badgeRow}>
          <TrackBadge roleCategory={question.roleCategory} />
          <DifficultyBadge difficulty={question.difficulty} />
        </View>
        <Text style={styles.qTitle}>{question.title}</Text>
        <Text style={styles.qPrompt}>{question.prompt}</Text>
      </View>

      {/* Collapsible STAR Cue Card */}
      <StarCueCard hints={question.starHints} />

      {/* Recording Studio Card */}
      <View style={styles.studioCard}>
        <View style={styles.studioHeader}>
          <Text style={styles.sectionTitle}>Voice Recorder & Countdown</Text>
          <View style={styles.presetRow}>
            {TARGET_PRESETS.map((sec) => (
              <Pressable
                key={sec}
                disabled={isRecording}
                onPress={() => setTargetSec(sec)}
                style={[styles.presetPill, targetSec === sec && styles.presetPillActive]}
              >
                <Text
                  style={[
                    styles.presetText,
                    targetSec === sec && styles.presetTextActive,
                  ]}
                >
                  {sec / 60}m
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.timerBox}>
          <Text style={[styles.timerDigits, overtime && { color: colors.danger }]}>
            {formatDuration(elapsedSec)}
          </Text>
          <Text style={styles.timerSub}>
            {isRecording
              ? overtime
                ? `Over target by ${formatDuration(elapsedSec - targetSec)}`
                : `${formatDuration(remainingSec)} remaining`
              : audioUri
              ? 'Recording ready — preview below or re-record'
              : `Target pace: ${formatDuration(targetSec)}`}
          </Text>
        </View>

        <Pressable
          onPress={isRecording ? stopRecording : startRecording}
          style={({ pressed }) => [
            styles.recordBtn,
            isRecording && styles.recordBtnActive,
            pressed && { opacity: 0.88 },
          ]}
        >
          <Ionicons
            name={isRecording ? 'stop' : 'mic'}
            size={22}
            color={colors.white}
          />
          <Text style={styles.recordBtnText}>
            {isRecording
              ? 'Stop Recording'
              : audioUri
              ? 'Re-Record Voice Answer'
              : 'Start Voice Recording'}
          </Text>
        </Pressable>

        {audioUri ? (
          <View style={{ marginTop: 14 }}>
            <AudioPlayerBar
              uri={audioUri}
              fallbackDurationSec={elapsedSec}
              label="Local Preview Recording"
            />
          </View>
        ) : null}
      </View>

      {/* STAR Bullet Notes */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>STAR Key Points / Outline Notes</Text>
        <Text style={styles.notesHint}>
          Jot down quick Situation, Task, Action, and Result keywords before or after recording.
        </Text>
        <TextInput
          style={styles.notesInput}
          value={starNotes}
          onChangeText={setStarNotes}
          placeholder={'S: Context / project background...\nT: My specific responsibility...\nA: Concrete engineering decisions...\nR: Measurable result or takeaway...'}
          placeholderTextColor={colors.inkMuted}
          multiline
          textAlignVertical="top"
        />
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle" size={16} color={colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <Pressable
        onPress={handleSubmitSession}
        disabled={submitting || isRecording}
        style={({ pressed }) => [
          styles.submitBtn,
          (pressed || submitting || isRecording) && { opacity: 0.78 },
        ]}
      >
        {submitting ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <>
            <Ionicons name="cloud-upload-outline" size={19} color={colors.white} />
            <Text style={styles.submitBtnText}>Save Attempt & Self-Evaluate</Text>
          </>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  qTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.ink,
    marginBottom: 6,
  },
  qPrompt: {
    fontSize: 14.5,
    color: colors.inkSecondary,
    lineHeight: 21,
  },
  studioCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  studioHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 6,
  },
  presetPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
  presetPillActive: {
    backgroundColor: colors.primary,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.inkSecondary,
  },
  presetTextActive: {
    color: colors.white,
  },
  timerBox: {
    alignItems: 'center',
    paddingVertical: 14,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    marginBottom: 14,
  },
  timerDigits: {
    fontSize: 38,
    fontWeight: '800',
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  timerSub: {
    fontSize: 12.5,
    color: colors.inkMuted,
    marginTop: 4,
    fontWeight: '600',
  },
  recordBtn: {
    height: 50,
    borderRadius: radius.md,
    backgroundColor: colors.primaryBright,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  recordBtnActive: {
    backgroundColor: colors.danger,
  },
  recordBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.white,
  },
  notesHint: {
    fontSize: 12.5,
    color: colors.inkMuted,
    marginTop: 4,
    marginBottom: 10,
  },
  notesInput: {
    minHeight: 112,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    padding: 12,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.bg,
    lineHeight: 20,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dangerSoft,
    padding: 12,
    borderRadius: radius.md,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: colors.danger,
    fontWeight: '600',
  },
  submitBtn: {
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.success,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitBtnText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: colors.white,
  },
});
