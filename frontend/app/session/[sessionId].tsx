import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { deleteSessionApi, getSessionApi, submitSelfEvalApi } from '../../src/services/sessionApi';
import { listFeedbackApi, submitFeedbackApi } from '../../src/services/feedbackApi';
import { resolveAudioUrl } from '../../src/services/apiClient';
import { PeerFeedback, PracticeSession } from '../../src/types/api';
import { colors, radius } from '../../src/theme/tokens';
import { DifficultyBadge, TrackBadge } from '../../src/components/TrackBadge';
import { AudioPlayerBar } from '../../src/components/AudioPlayerBar';
import { RubricRatingInput } from '../../src/components/RubricRatingInput';
import { RubricBarChart } from '../../src/components/RubricBarChart';
import { extractApiError, formatDuration, formatShortDate } from '../../src/utils/format';

export default function SessionDetailScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const { user } = useAuth();
  const router = useRouter();

  const [session, setSession] = useState<PracticeSession | null>(null);
  const [feedbacks, setFeedbacks] = useState<PeerFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  // Owner self-eval form state
  const [selfStar, setSelfStar] = useState(4);
  const [selfClarity, setSelfClarity] = useState(4);
  const [selfTech, setSelfTech] = useState(4);
  const [selfRelevance, setSelfRelevance] = useState(4);
  const [selfReflection, setSelfReflection] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [savingSelf, setSavingSelf] = useState(false);

  // Peer feedback form state
  const [peerStar, setPeerStar] = useState(4);
  const [peerClarity, setPeerClarity] = useState(4);
  const [peerTech, setPeerTech] = useState(4);
  const [peerRelevance, setPeerRelevance] = useState(4);
  const [peerComment, setPeerComment] = useState('');
  const [savingPeer, setSavingPeer] = useState(false);

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const id = Number(sessionId);
      const [s, fb] = await Promise.all([getSessionApi(id), listFeedbackApi(id)]);
      setSession(s);
      setFeedbacks(fb);
      setSelfStar(s.selfStar ?? 4);
      setSelfClarity(s.selfClarity ?? 4);
      setSelfTech(s.selfTech ?? 4);
      setSelfRelevance(s.selfRelevance ?? 4);
      setSelfReflection(s.selfReflection ?? '');
      setIsPublic(s.isPublic);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load practice session.').message);
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const isOwner = Boolean(user && session && user.id === session.userId);

  const handleSaveSelfEval = async () => {
    if (!session) return;
    setError(null);
    setBanner(null);
    setSavingSelf(true);
    try {
      const updated = await submitSelfEvalApi(session.id, {
        selfStar,
        selfClarity,
        selfTech,
        selfRelevance,
        selfReflection,
        isPublic,
      });
      setSession(updated);
      setBanner(
        updated.isPublic
          ? 'Self-evaluation saved and shared to the Peer Feedback Hub!'
          : 'Self-evaluation saved privately to your progress dashboard.'
      );
    } catch (err) {
      setError(extractApiError(err, 'Could not save self-evaluation.').message);
    } finally {
      setSavingSelf(false);
    }
  };

  const handleSubmitPeerFeedback = async () => {
    if (!session) return;
    setError(null);
    setBanner(null);
    if (peerComment.trim().length < 8) {
      setError('Please write at least 8 characters of constructive feedback.');
      return;
    }
    setSavingPeer(true);
    try {
      const created = await submitFeedbackApi(session.id, {
        starScore: peerStar,
        clarityScore: peerClarity,
        techScore: peerTech,
        relevanceScore: peerRelevance,
        comment: peerComment.trim(),
      });
      setFeedbacks((prev) => [created, ...prev]);
      setPeerComment('');
      setBanner('Your peer feedback has been posted! Thank you for helping a classmate.');
      const refreshed = await getSessionApi(session.id);
      setSession(refreshed);
    } catch (err) {
      setError(extractApiError(err, 'Could not submit peer feedback.').message);
    } finally {
      setSavingPeer(false);
    }
  };

  const handleDelete = async () => {
    if (!session) return;
    const perform = async () => {
      try {
        await deleteSessionApi(session.id);
        router.replace('/(tabs)/profile');
      } catch (err) {
        setError(extractApiError(err, 'Failed to delete session.').message);
      }
    };
    if (Platform.OS === 'web') {
      void perform();
      return;
    }
    Alert.alert('Delete Session', 'Remove this practice recording and its feedback?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void perform() },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primaryBright} />
      </View>
    );
  }

  if (!session) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error || 'Session not found.'}</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      {/* Header Prompt & Audio Card */}
      <View style={styles.card}>
        <View style={styles.badgeRow}>
          <TrackBadge roleCategory={session.roleCategory} />
          <DifficultyBadge difficulty={session.difficulty} />
          <View
            style={[
              styles.visBadge,
              session.isPublic ? styles.visPublic : styles.visPrivate,
            ]}
          >
            <Ionicons
              name={session.isPublic ? 'globe-outline' : 'lock-closed-outline'}
              size={12}
              color={session.isPublic ? colors.success : colors.inkMuted}
            />
            <Text
              style={[
                styles.visText,
                { color: session.isPublic ? colors.success : colors.inkMuted },
              ]}
            >
              {session.isPublic ? 'Shared for Peer Review' : 'Private'}
            </Text>
          </View>
        </View>

        <Text style={styles.title}>{session.questionTitle}</Text>
        <Text style={styles.prompt}>{session.questionPrompt}</Text>
        <Text style={styles.meta}>
          Recorded by {session.username} · {formatDuration(session.durationSec)} ·{' '}
          {formatShortDate(session.createdAt)}
        </Text>

        <View style={{ marginTop: 14 }}>
          <AudioPlayerBar
            uri={resolveAudioUrl(session.audioUrl)}
            fallbackDurationSec={session.durationSec}
            label={`${session.username}'s Recorded Answer`}
          />
        </View>

        {session.starNotes ? (
          <View style={styles.notesBox}>
            <Text style={styles.notesHeading}>STAR Key Points</Text>
            <Text style={styles.notesBody}>{session.starNotes}</Text>
          </View>
        ) : null}
      </View>

      {banner ? (
        <View style={styles.successBanner}>
          <Ionicons name="checkmark-circle" size={18} color={colors.success} />
          <Text style={styles.successText}>{banner}</Text>
        </View>
      ) : null}

      {error ? (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle" size={18} color={colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {/* Owner Section: 4-Dimension Self-Evaluation Form */}
      {isOwner ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>4-Dimension Rubric Self-Evaluation</Text>
          <Text style={styles.sectionSub}>
            Replay your recording above, then honestly rate each dimension from 1 to 5.
          </Text>

          <RubricRatingInput
            label="STAR Structure"
            hint="Clear Situation, Task, Action, and quantified Result."
            value={selfStar}
            onChange={setSelfStar}
          />
          <RubricRatingInput
            label="Clarity & Pacing"
            hint="Concise phrasing, steady tempo, minimal filler words."
            value={selfClarity}
            onChange={setSelfClarity}
          />
          <RubricRatingInput
            label="Technical Depth"
            hint="Concrete architecture, code, or trade-off specifics."
            value={selfTech}
            onChange={setSelfTech}
          />
          <RubricRatingInput
            label="Relevance"
            hint="Directly answered what the interviewer actually asked."
            value={selfRelevance}
            onChange={setSelfRelevance}
          />

          <Text style={styles.fieldLabel}>Personal Reflection Notes</Text>
          <TextInput
            style={styles.textArea}
            value={selfReflection}
            onChangeText={setSelfReflection}
            placeholder="What went well, and what would you tighten next time?"
            placeholderTextColor={colors.inkMuted}
            multiline
            textAlignVertical="top"
          />

          <View style={styles.shareRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.shareTitle}>Share to Peer Feedback Hub</Text>
              <Text style={styles.shareSub}>
                Let classmates listen and submit structured rubric tips.
              </Text>
            </View>
            <Switch
              value={isPublic}
              onValueChange={setIsPublic}
              trackColor={{ false: colors.borderStrong, true: '#93C5FD' }}
              thumbColor={isPublic ? colors.primaryBright : '#F8FAFC'}
            />
          </View>

          <Pressable
            onPress={handleSaveSelfEval}
            disabled={savingSelf}
            style={({ pressed }) => [
              styles.primaryBtn,
              (pressed || savingSelf) && { opacity: 0.85 },
            ]}
          >
            {savingSelf ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.primaryBtnText}>Save Self-Evaluation</Text>
            )}
          </Pressable>

          <Pressable onPress={handleDelete} style={styles.deleteBtn}>
            <Ionicons name="trash-outline" size={16} color={colors.danger} />
            <Text style={styles.deleteText}>Delete Session</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {/* Read-Only Author Self-Evaluation Snapshot */}
          {session.selfAverage !== null ? (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                Author&apos;s Self-Assessment ({session.selfAverage.toFixed(1)} / 5.0)
              </Text>
              <RubricBarChart
                items={[
                  { label: 'STAR Structure', value: session.selfStar || 0 },
                  { label: 'Clarity & Pacing', value: session.selfClarity || 0 },
                  { label: 'Technical Depth', value: session.selfTech || 0 },
                  { label: 'Relevance', value: session.selfRelevance || 0 },
                ]}
              />
              {session.selfReflection ? (
                <Text style={styles.reflectionQuote}>
                  &ldquo;{session.selfReflection}&rdquo;
                </Text>
              ) : null}
            </View>
          ) : null}

          {/* Peer Feedback Submission Form */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Submit Structured Peer Feedback</Text>
            <Text style={styles.sectionSub}>
              Listen to {session.username}&apos;s answer and share helpful scores plus one concrete tip.
            </Text>

            <RubricRatingInput
              label="STAR Structure"
              hint="Clear context, ownership, action, and outcome."
              value={peerStar}
              onChange={setPeerStar}
            />
            <RubricRatingInput
              label="Clarity & Pacing"
              hint="Easy to follow with confident delivery."
              value={peerClarity}
              onChange={setPeerClarity}
            />
            <RubricRatingInput
              label="Technical Depth"
              hint="Strong engineering details and rationale."
              value={peerTech}
              onChange={setPeerTech}
            />
            <RubricRatingInput
              label="Relevance"
              hint="Stayed focused on the prompt."
              value={peerRelevance}
              onChange={setPeerRelevance}
            />

            <Text style={styles.fieldLabel}>Constructive Comment</Text>
            <TextInput
              style={styles.textArea}
              value={peerComment}
              onChangeText={setPeerComment}
              placeholder="Highlight one strength and one actionable suggestion..."
              placeholderTextColor={colors.inkMuted}
              multiline
              textAlignVertical="top"
            />

            <Pressable
              onPress={handleSubmitPeerFeedback}
              disabled={savingPeer}
              style={({ pressed }) => [
                styles.primaryBtn,
                { marginTop: 12 },
                (pressed || savingPeer) && { opacity: 0.85 },
              ]}
            >
              {savingPeer ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Post Peer Feedback</Text>
              )}
            </Pressable>
          </View>
        </>
      )}

      {/* Peer Feedback List */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>
          Peer Feedback ({feedbacks.length})
        </Text>
        {feedbacks.length === 0 ? (
          <Text style={styles.emptyFb}>
            No peer feedback yet. {isOwner ? 'Enable "Share to Peer Feedback Hub" above so classmates can review your recording.' : 'Be the first classmate to leave constructive feedback above!'}
          </Text>
        ) : (
          <View style={{ gap: 12, marginTop: 10 }}>
            {feedbacks.map((fb) => (
              <View key={fb.id} style={styles.fbCard}>
                <View style={styles.fbTop}>
                  <Text style={styles.fbAuthor}>{fb.reviewerUsername}</Text>
                  <View style={styles.avgPill}>
                    <Ionicons name="star" size={12} color={colors.amber} />
                    <Text style={styles.avgText}>{fb.averageScore.toFixed(1)} / 5</Text>
                  </View>
                </View>
                <Text style={styles.fbScores}>
                  STAR {fb.starScore} · Clarity {fb.clarityScore} · Tech {fb.techScore} · Relevance{' '}
                  {fb.relevanceScore}
                </Text>
                <Text style={styles.fbComment}>{fb.comment}</Text>
                <Text style={styles.fbDate}>{formatShortDate(fb.createdAt)}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: 16,
    paddingBottom: 42,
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
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  visBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  visPublic: {
    backgroundColor: colors.successSoft,
  },
  visPrivate: {
    backgroundColor: colors.surfaceAlt,
  },
  visText: {
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.ink,
    marginBottom: 6,
  },
  prompt: {
    fontSize: 14,
    color: colors.inkSecondary,
    lineHeight: 20,
  },
  meta: {
    fontSize: 12,
    color: colors.inkMuted,
    marginTop: 8,
  },
  notesBox: {
    marginTop: 14,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  notesHeading: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.inkSecondary,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  notesBody: {
    fontSize: 13.5,
    color: colors.ink,
    lineHeight: 20,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.successSoft,
    padding: 12,
    borderRadius: radius.md,
  },
  successText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.success,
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
    fontWeight: '600',
    color: colors.danger,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
    marginBottom: 4,
  },
  sectionSub: {
    fontSize: 12.5,
    color: colors.inkMuted,
    marginBottom: 14,
    lineHeight: 18,
  },
  fieldLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 6,
  },
  textArea: {
    minHeight: 88,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    padding: 12,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.bg,
  },
  shareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
    marginBottom: 16,
    padding: 12,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  shareTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  shareSub: {
    fontSize: 12,
    color: colors.inkMuted,
    marginTop: 2,
  },
  primaryBtn: {
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.primaryBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.white,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 10,
  },
  deleteText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.danger,
  },
  reflectionQuote: {
    marginTop: 12,
    fontSize: 13.5,
    fontStyle: 'italic',
    color: colors.inkSecondary,
    backgroundColor: colors.bg,
    padding: 10,
    borderRadius: radius.sm,
  },
  emptyFb: {
    fontSize: 13,
    color: colors.inkMuted,
    marginTop: 6,
    lineHeight: 19,
  },
  fbCard: {
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  fbTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fbAuthor: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
  avgPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.amberSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  avgText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#92400E',
  },
  fbScores: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.inkMuted,
    marginTop: 4,
  },
  fbComment: {
    fontSize: 13.5,
    color: colors.ink,
    lineHeight: 19,
    marginTop: 8,
  },
  fbDate: {
    fontSize: 11,
    color: colors.inkMuted,
    marginTop: 6,
  },
});
