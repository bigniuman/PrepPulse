import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { fetchMyStatsApi } from '../../src/services/statsApi';
import { listSessionsApi } from '../../src/services/sessionApi';
import { PracticeSession, UserStats } from '../../src/types/api';
import { colors, fonts, trackMeta } from '../../src/theme/tokens';
import { TrackMetaLine } from '../../src/components/TrackBadge';
import { RubricBarChart } from '../../src/components/RubricBarChart';
import { EmptyState } from '../../src/components/EmptyState';
import { extractApiError, formatDuration, formatShortDate } from '../../src/utils/format';

export default function ProfileDashboardScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();

  const [stats, setStats] = useState<UserStats | null>(null);
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [st, mine] = await Promise.all([
        fetchMyStatsApi(),
        listSessionsApi({ scope: 'mine' }),
      ]);
      setStats(st);
      setSessions(mine);
    } catch (err) {
      setError(extractApiError(err, 'Could not load your profile stats.').message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadProfile();
    }, [loadProfile])
  );

  const handleSignOut = async () => {
    await signOut();
    router.replace('/(auth)/login');
  };

  const initials = (user?.username || 'S')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadProfile(true)} />
        }
      >
        {/* Clean identity header */}
        <View style={styles.headerSection}>
          <View style={styles.headerTop}>
            <Text style={styles.pageTitle}>Profile</Text>
            <Pressable onPress={handleSignOut} hitSlop={8}>
              <Text style={styles.signOutText}>Sign out</Text>
            </Pressable>
          </View>

          <View style={styles.identityRow}>
            <View style={styles.monogram}>
              <Text style={styles.monogramText}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{user?.username}</Text>
              <Text style={styles.email}>
                {user?.email}
                {user?.targetRole ? `  ·  ${trackMeta[user.targetRole]?.shortLabel}` : ''}
              </Text>
            </View>
          </View>
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {loading && !stats ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color={colors.ink} />
          </View>
        ) : stats ? (
          <>
            {/* Single horizontal typographic metric strip — zero KPI card boxes */}
            <View style={styles.metricStrip}>
              <View style={styles.metricCell}>
                <Text style={styles.metricVal}>{stats.totalSessions}</Text>
                <Text style={styles.metricLab}>Sessions</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricCell}>
                <Text style={styles.metricVal}>
                  {stats.overallSelfAverage > 0 ? stats.overallSelfAverage.toFixed(1) : '—'}
                </Text>
                <Text style={styles.metricLab}>Self avg</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricCell}>
                <Text style={[styles.metricVal, { color: colors.signal }]}>
                  {stats.peerFeedbackReceived}
                </Text>
                <Text style={styles.metricLab}>Received</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricCell}>
                <Text style={styles.metricVal}>{stats.peerFeedbackGiven}</Text>
                <Text style={styles.metricLab}>Given</Text>
              </View>
            </View>

            {/* 4-Dimension Self-Eval Breakdown */}
            <View style={styles.section}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionEyebrow}>SELF-EVALUATION RUBRIC</Text>
                <Text style={styles.sectionMeta}>
                  {stats.evaluatedSessions}{' '}
                  {stats.evaluatedSessions === 1 ? 'session' : 'sessions'}
                </Text>
              </View>
              <View style={{ marginTop: 14 }}>
                <RubricBarChart
                  items={[
                    { label: 'STAR Structure', value: stats.avgSelfStar, tone: 'ink' },
                    { label: 'Clarity & Pacing', value: stats.avgSelfClarity, tone: 'ink' },
                    { label: 'Technical Depth', value: stats.avgSelfTech, tone: 'ink' },
                    { label: 'Relevance', value: stats.avgSelfRelevance, tone: 'ink' },
                  ]}
                />
              </View>
            </View>

            {/* Peer Benchmark Breakdown */}
            {stats.peerFeedbackReceived > 0 ? (
              <View style={styles.section}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionEyebrow}>PEER BENCHMARK</Text>
                  <Text style={[styles.sectionMeta, { color: colors.signal }]}>
                    {stats.overallPeerAverage.toFixed(1)} / 5.0 · {stats.peerFeedbackReceived}{' '}
                    {stats.peerFeedbackReceived === 1 ? 'review' : 'reviews'}
                  </Text>
                </View>
                <View style={{ marginTop: 14 }}>
                  <RubricBarChart
                    items={[
                      { label: 'STAR Structure', value: stats.avgPeerStar, tone: 'signal' },
                      { label: 'Clarity & Pacing', value: stats.avgPeerClarity, tone: 'signal' },
                      { label: 'Technical Depth', value: stats.avgPeerTech, tone: 'signal' },
                      { label: 'Relevance', value: stats.avgPeerRelevance, tone: 'signal' },
                    ]}
                  />
                </View>
              </View>
            ) : null}
          </>
        ) : null}

        {/* Practice History List */}
        <View style={styles.historyHeader}>
          <Text style={styles.sectionEyebrow}>PRACTICE LOG ({sessions.length})</Text>
        </View>

        {sessions.length === 0 ? (
          <EmptyState
            icon="mic-outline"
            title="No recordings yet"
            subtitle="Pick any prompt in Practice to record your first timed mock interview."
            actionLabel="Go to Practice"
            onAction={() => router.replace('/(tabs)')}
          />
        ) : (
          <View>
            {sessions.map((s) => (
              <Pressable
                key={s.id}
                onPress={() => router.push(`/session/${s.id}`)}
                style={({ pressed }) => [styles.histRow, pressed && { backgroundColor: colors.well }]}
              >
                <View style={{ flex: 1, gap: 4 }}>
                  <TrackMetaLine
                    roleCategory={s.roleCategory}
                    extra={s.isPublic ? 'Public' : 'Private'}
                    compact
                  />
                  <Text style={styles.histTitle}>{s.questionTitle}</Text>
                  <Text style={styles.histMeta}>
                    {formatDuration(s.durationSec)} · {formatShortDate(s.createdAt)} ·{' '}
                    {s.selfAverage !== null ? `Self ${s.selfAverage.toFixed(1)}/5` : 'Unscored'}
                    {s.isPublic
                      ? ` · ${s.feedbackCount} ${s.feedbackCount === 1 ? 'review' : 'reviews'}`
                      : ''}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={17} color={colors.inkSubtle} />
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  content: {
    paddingBottom: 36,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  headerSection: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  pageTitle: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.9,
    color: colors.ink,
  },
  signOutText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.record,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  monogram: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramText: {
    fontFamily: fonts.mono,
    fontSize: 15,
    fontWeight: '700',
    color: colors.white,
  },
  name: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.3,
  },
  email: {
    fontSize: 12.5,
    color: colors.inkMuted,
    marginTop: 2,
  },
  errorText: {
    paddingHorizontal: 20,
    paddingTop: 12,
    fontSize: 13,
    fontWeight: '600',
    color: colors.record,
  },
  center: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  metricStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.hairline,
  },
  metricVal: {
    fontFamily: fonts.mono,
    fontSize: 22,
    fontWeight: '700',
    color: colors.ink,
  },
  metricLab: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.inkMuted,
  },
  section: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionEyebrow: {
    fontFamily: fonts.mono,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: colors.inkMuted,
  },
  sectionMeta: {
    fontFamily: fonts.mono,
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  historyHeader: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 8,
  },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  histTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: -0.2,
  },
  histMeta: {
    fontFamily: fonts.mono,
    fontSize: 11.5,
    color: colors.inkSubtle,
  },
});
