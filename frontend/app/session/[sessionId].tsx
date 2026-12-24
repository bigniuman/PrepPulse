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
import { useAuth } from '../../src/context/AuthContext';
import { deleteSessionApi, getSessionApi, submitSelfEvalApi } from '../../src/services/sessionApi';
import { listFeedbackApi, submitFeedbackApi } from '../../src/services/feedbackApi';
import { resolveAudioUrl } from '../../src/services/apiClient';
import { PeerFeedback, PracticeSession } from '../../src/types/api';
import { colors, fonts, radius } from '../../src/theme/tokens';
import { TrackMetaLine } from '../../src/components/TrackBadge';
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

  // Owner self-eval state
  const [selfStar, setSelfStar] = useState(4);
  const [selfClarity, setSelfClarity] = useState(4);
  const [selfTech, setSelfTech] = useState(4);
  const [selfRelevance, setSelfRelevance] = useState(4);
  const [selfReflection, setSelfReflection] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [savingSelf, setSavingSelf] = useState(false);

  // Peer feedback state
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
      setError(extractApiError(err, 'Could not load session.').message);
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
          ? 'Saved and published to Peer Hub.'
          : 'Saved privately to your profile.'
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
      setError('Write at least 8 characters of constructive feedback.');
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
      setBanner('Peer feedback posted.');
      const refreshed = await getSessionApi(session.id);
      setSession(refreshed);
    } catch (err) {
      setError(extractApiError(err, 'Could not post peer feedback.').message);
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
        setError(extractApiError(err, 'Could not delete session.').message);
      }
    };
    if (Platform.OS === 'web') {
      void perform();
      return;
    }
    Alert.alert('Delete recording', 'Remove this practice session and its reviews?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void perform() },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="small" color={colors.ink} />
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
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header & Audio section — directly on pure white canvas */}
      <View style={styles.section}>
        <TrackMetaLine
          roleCategory={session.roleCategory}
          difficulty={session.difficulty}
          extra={session.isPublic ? 'Public' : 'Private'}
        />
        <Text style={styles.title}>{session.questionTitle}</Text>
        <Text style={styles.prompt}>{session.questionPrompt}</Text>
        <Text style={styles.meta}>
          {session.username}  ·  {formatDuration(session.durationSec)}  ·  {formatShortDate(session.createdAt)}
        </Text>

        <View style={{ marginTop: 16 }}>
          <AudioPlayerBar
            uri={resolveAudioUrl(session.audioUrl)}
            fallbackDurationSec={session.durationSec}
            label={`${session.username}'s take`}
          />
        </View>

        {session.starNotes ? (
          <View style={styles.quoteBlock}>
            <Text style={styles.quoteEyebrow}>STAR NOTES</Text>
            <Text style={styles.quoteBody}>{session.starNotes}</Text>
          </View>
        ) : null}
      </View>

      {banner ? <Text style={styles.successBanner}>{banner}</Text> : null}
      {error ? <Text style={styles.errorBanner}>{error}</Text> : null}

      {/* Owner Self-Evaluation OR Peer Review Section */}
      {isOwner ? (
        <View style={styles.section}>
          <Text style={styles.sectionEyebrow}>SELF-EVALUATION RUBRIC</Text>
          <Text style={styles.sectionTitle}>Score your delivery</Text>

          <RubricRatingInput
            label="STAR Structure"
            hint="Clear context, ownership, action, and quantified outcome."
            value={selfStar}
            onChange={setSelfStar}
          />
          <RubricRatingInput
            label="Clarity & Pacing"
            hint="Steady tempo, concise phrasing, minimal filler."
            value={selfClarity}
            onChange={setSelfClarity}
          />
          <RubricRatingInput
            label="Technical Depth"
            hint="Concrete architecture, code decisions, and trade-offs."
            value={selfTech}
            onChange={setSelfTech}
          />
          <RubricRatingInput
            label="Relevance"
            hint="Answered what the interviewer actually asked."
            value={selfRelevance}
            onChange={setSelfRelevance}
          />

          <View style={styles.reflectionField}>
            <Text style={styles.fieldLabel}>Reflection notes</Text>
            <TextInput
              style={styles.textArea}
              value={selfReflection}
              onChangeText={setSelfReflection}
              placeholder="What landed well, and what would you tighten next time?"
              placeholderTextColor={colors.inkSubtle}
              multiline
              textAlignVertical="top"
            />
          </View>

          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.toggleTitle}>Share to Peer Hub</Text>
              <Text style={styles.toggleSub}>
                Let classmates listen and leave structured rubric notes.
              </Text>
            </View>
            <Switch
              value={isPublic}
              onValueChange={setIsPublic}
              trackColor={{ false: colors.hairlineStrong, true: colors.signal }}
              thumbColor={colors.white}
            />
          </View>

          <Pressable
            onPress={handleSaveSelfEval}
            disabled={savingSelf}
            style={({ pressed }) => [
              styles.primaryBtn,
              (pressed || savingSelf) && { opacity: 0.82 },
            ]}
          >
            {savingSelf ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.primaryBtnText}>Save review</Text>
            )}
          </Pressable>

          <Pressable onPress={handleDelete} style={styles.deleteLink}>
            <Text style={styles.deleteLinkText}>Delete recording</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {session.selfAverage !== null ? (
            <View style={styles.section}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionEyebrow}>AUTHOR SELF-SCORE</Text>
                <Text style={styles.monoScore}>{session.selfAverage.toFixed(1)} / 5.0</Text>
              </View>
              <View style={{ marginTop: 12 }}>
                <RubricBarChart
                  items={[
                    { label: 'STAR Structure', value: session.selfStar || 0 },
                    { label: 'Clarity & Pacing', value: session.selfClarity || 0 },
                    { label: 'Technical Depth', value: session.selfTech || 0 },
                    { label: 'Relevance', value: session.selfRelevance || 0 },
                  ]}
                />
              </View>
              {session.selfReflection ? (
                <Text style={styles.reflectionQuote}>
                  &ldquo;{session.selfReflection}&rdquo;
                </Text>
              ) : null}
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionEyebrow}>PEER REVIEW</Text>
            <Text style={styles.sectionTitle}>Leave structured feedback</Text>

            <RubricRatingInput
              label="STAR Structure"
              hint="Clear context, action, and measurable result."
              value={peerStar}
              onChange={setPeerStar}
            />
            <RubricRatingInput
              label="Clarity & Pacing"
              hint="Easy to follow with confident tempo."
              value={peerClarity}
              onChange={setPeerClarity}
            />
            <RubricRatingInput
              label="Technical Depth"
              hint="Concrete engineering rationale and specifics."
              value={peerTech}
              onChange={setPeerTech}
            />
            <RubricRatingInput
              label="Relevance"
              hint="Directly addressed the prompt."
              value={peerRelevance}
              onChange={setPeerRelevance}
            />

            <View style={styles.reflectionField}>
              <Text style={styles.fieldLabel}>Constructive note</Text>
              <TextInput
                style={styles.textArea}
                value={peerComment}
                onChangeText={setPeerComment}
                placeholder="Share one strength and one concrete improvement..."
                placeholderTextColor={colors.inkSubtle}
                multiline
                textAlignVertical="top"
              />
            </View>

            <Pressable
              onPress={handleSubmitPeerFeedback}
              disabled={savingPeer}
              style={({ pressed }) => [
                styles.primaryBtn,
                { marginTop: 14 },
                (pressed || savingPeer) && { opacity: 0.82 },
              ]}
            >
              {savingPeer ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Post peer feedback</Text>
              )}
            </Pressable>
          </View>
        </>
      )}

      {/* Peer Feedback Thread — clean hairline-separated editorial comments */}
      <View style={[styles.section, { borderBottomWidth: 0 }]}>
        <Text style={styles.sectionEyebrow}>
          PEER FEEDBACK ({feedbacks.length})
        </Text>

        {feedbacks.length === 0 ? (
          <Text style={styles.emptyFb}>
            No classmate reviews yet.{' '}
            {isOwner
              ? 'Turn on Share to Peer Hub above to invite feedback.'
              : 'Leave the first structured review above.'}
          </Text>
        ) : (
          <View style={{ marginTop: 8 }}>
            {feedbacks.map((fb) => (
              <View key={fb.id} style={styles.commentRow}>
                <View style={styles.rowBetween}>
                  <Text style={styles.commentAuthor}>{fb.reviewerUsername}</Text>
                  <Text style={styles.commentAvg}>{fb.averageScore.toFixed(1)} / 5</Text>
                </View>
                <Text style={styles.commentBreakdown}>
                  S {fb.starScore} · C {fb.clarityScore} · T {fb.techScore} · R {fb.relevanceScore}  ·  {formatShortDate(fb.createdAt)}
                </Text>
                <Text style={styles.commentBody}>{fb.comment}</Text>
              </View>
            ))}
          </View>
        )}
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
    paddingBottom: 48,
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
  section: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: colors.ink,
    marginTop: 8,
    lineHeight: 28,
  },
  prompt: {
    fontSize: 14,
    color: colors.inkSecondary,
    lineHeight: 21,
    marginTop: 6,
  },
  meta: {
    fontFamily: fonts.mono,
    fontSize: 11.5,
    color: colors.inkSubtle,
    marginTop: 10,
  },
  quoteBlock: {
    marginTop: 18,
    paddingLeft: 14,
    borderLeftWidth: 2,
    borderLeftColor: colors.ink,
  },
  quoteEyebrow: {
    fontFamily: fonts.mono,
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: colors.inkMuted,
    marginBottom: 4,
  },
  quoteBody: {
    fontSize: 13.5,
    lineHeight: 21,
    color: colors.inkSecondary,
  },
  successBanner: {
    marginHorizontal: 20,
    marginTop: 14,
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.positive,
  },
  errorBanner: {
    marginHorizontal: 20,
    marginTop: 14,
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.record,
  },
  errorText: {
    fontSize: 13.5,
    color: colors.record,
  },
  sectionEyebrow: {
    fontFamily: fonts.mono,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: colors.inkMuted,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.ink,
    marginTop: 4,
    marginBottom: 4,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monoScore: {
    fontFamily: fonts.mono,
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  reflectionField: {
    marginTop: 16,
    gap: 8,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
  textArea: {
    minHeight: 88,
    backgroundColor: colors.well,
    borderRadius: radius.sm,
    padding: 13,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 16,
  },
  toggleTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.ink,
  },
  toggleSub: {
    fontSize: 12.5,
    color: colors.inkMuted,
    marginTop: 2,
  },
  primaryBtn: {
    height: 50,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.white,
  },
  deleteLink: {
    alignItems: 'center',
    paddingTop: 14,
  },
  deleteLinkText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.record,
  },
  reflectionQuote: {
    marginTop: 14,
    fontSize: 13.5,
    fontStyle: 'italic',
    color: colors.inkSecondary,
    lineHeight: 20,
  },
  emptyFb: {
    fontSize: 13.5,
    color: colors.inkMuted,
    marginTop: 8,
    lineHeight: 20,
  },
  commentRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  commentAuthor: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.ink,
  },
  commentAvg: {
    fontFamily: fonts.mono,
    fontSize: 13,
    fontWeight: '700',
    color: colors.signal,
  },
  commentBreakdown: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.inkSubtle,
    marginTop: 3,
  },
  commentBody: {
    fontSize: 14,
    color: colors.inkSecondary,
    lineHeight: 20,
    marginTop: 8,
  },
});
