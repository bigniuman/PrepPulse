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
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { fetchMyStatsApi } from '../../src/services/statsApi';
import { listSessionsApi } from '../../src/services/sessionApi';
import { PracticeSession, UserStats } from '../../src/types/api';
import { colors, radius } from '../../src/theme/tokens';
import { TrackBadge } from '../../src/components/TrackBadge';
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
      setError(extractApiError(err, 'Could not load your dashboard.').message);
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

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => loadProfile(true)} />
      }
    >
      {/* Profile Header Card */}
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(user?.username || 'S').slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{user?.username}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          {user?.targetRole ? (
            <View style={{ marginTop: 6 }}>
              <TrackBadge roleCategory={user.targetRole} compact />
            </View>
          ) : null}
        </View>
        <Pressable onPress={handleSignOut} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={18} color={colors.danger} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {loading && !stats ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primaryBright} />
        </View>
      ) : stats ? (
        <>
          {/* KPI Summary Grid */}
          <View style={styles.kpiGrid}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiValue}>{stats.totalSessions}</Text>
              <Text style={styles.kpiLabel}>Total Sessions</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={[styles.kpiValue, { color: colors.primaryBright }]}>
                {stats.overallSelfAverage > 0 ? stats.overallSelfAverage.toFixed(1) : '—'}
              </Text>
              <Text style={styles.kpiLabel}>Avg Self Score</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={[styles.kpiValue, { color: colors.accent }]}>
                {stats.peerFeedbackReceived}
              </Text>
              <Text style={styles.kpiLabel}>Peer Reviews In</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={[styles.kpiValue, { color: colors.amber }]}>
                {stats.peerFeedbackGiven}
              </Text>
              <Text style={styles.kpiLabel}>Reviews Given</Text>
            </View>
          </View>

          {/* 4-Dimension Rubric Progress Card */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>4-Dimension Rubric Averages (Self-Eval)</Text>
            <Text style={styles.sectionSub}>
              Based on {stats.evaluatedSessions} self-evaluated mock{' '}
              {stats.evaluatedSessions === 1 ? 'session' : 'sessions'}.
            </Text>
            <RubricBarChart
              items={[
                { label: 'STAR Structure', value: stats.avgSelfStar, accent: '#2563EB' },
                { label: 'Clarity & Pacing', value: stats.avgSelfClarity, accent: '#0D9488' },
                { label: 'Technical Depth', value: stats.avgSelfTech, accent: '#7C3AED' },
                { label: 'Relevance', value: stats.avgSelfRelevance, accent: '#D97706' },
              ]}
            />
          </View>

          {stats.peerFeedbackReceived > 0 ? (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                Peer Feedback Benchmark ({stats.overallPeerAverage.toFixed(1)} / 5.0)
              </Text>
              <Text style={styles.sectionSub}>
                Aggregated across {stats.peerFeedbackReceived} classmate{' '}
                {stats.peerFeedbackReceived === 1 ? 'review' : 'reviews'}.
              </Text>
              <RubricBarChart
                items={[
                  { label: 'STAR Structure', value: stats.avgPeerStar, accent: '#059669' },
                  { label: 'Clarity & Pacing', value: stats.avgPeerClarity, accent: '#059669' },
                  { label: 'Technical Depth', value: stats.avgPeerTech, accent: '#059669' },
                  { label: 'Relevance', value: stats.avgPeerRelevance, accent: '#059669' },
                ]}
              />
            </View>
          ) : null}
        </>
      ) : null}

      {/* Practice History List */}
      <View style={styles.historyHeader}>
        <Text style={styles.sectionTitle}>My Practice History ({sessions.length})</Text>
      </View>

      {sessions.length === 0 ? (
        <EmptyState
          icon="mic-outline"
          title="No recorded sessions yet"
          subtitle="Pick a question from the Practice tab to record your first timed mock answer."
          actionLabel="Start Practicing"
          onAction={() => router.replace('/(tabs)')}
        />
      ) : (
        <View style={{ gap: 10 }}>
          {sessions.map((s) => (
            <Pressable
              key={s.id}
              onPress={() => router.push(`/session/${s.id}`)}
              style={({ pressed }) => [styles.histCard, pressed && { opacity: 0.9 }]}
            >
              <View style={styles.histTop}>
                <TrackBadge roleCategory={s.roleCategory} compact />
                <Text style={styles.histMeta}>
                  {formatDuration(s.durationSec)} · {formatShortDate(s.createdAt)}
                </Text>
              </View>
              <Text style={styles.histTitle}>{s.questionTitle}</Text>
              <View style={styles.histBottom}>
                <Text style={styles.histPill}>
                  {s.selfAverage !== null ? `Self ${s.selfAverage.toFixed(1)}/5` : 'Pending Self-Eval'}
                </Text>
                <Text style={styles.histPill}>
                  {s.isPublic
                    ? `Public · ${s.feedbackCount} ${s.feedbackCount === 1 ? 'review' : 'reviews'}`
                    : 'Private'}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.white,
  },
  name: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
  },
  email: {
    fontSize: 12.5,
    color: colors.inkMuted,
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: colors.dangerSoft,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.danger,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    padding: 10,
    borderRadius: radius.sm,
  },
  errorText: {
    fontSize: 12.5,
    color: colors.danger,
    fontWeight: '600',
  },
  center: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  kpiValue: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.ink,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkMuted,
    marginTop: 2,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: colors.ink,
  },
  sectionSub: {
    fontSize: 12.5,
    color: colors.inkMuted,
    marginTop: 2,
    marginBottom: 14,
  },
  historyHeader: {
    marginTop: 4,
  },
  histCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  histTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  histMeta: {
    fontSize: 11.5,
    color: colors.inkMuted,
  },
  histTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
  },
  histBottom: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  histPill: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.inkSecondary,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
});
