import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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
import { listSessionsApi } from '../../src/services/sessionApi';
import { PracticeSession, ROLE_CATEGORIES, RoleCategory } from '../../src/types/api';
import { colors, radius, trackStyles } from '../../src/theme/tokens';
import { TrackBadge } from '../../src/components/TrackBadge';
import { EmptyState } from '../../src/components/EmptyState';
import { extractApiError, formatDuration, formatShortDate } from '../../src/utils/format';

export default function PeerFeedbackHubScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<RoleCategory | 'ALL'>('ALL');
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFeed = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const list = await listSessionsApi({
          scope: 'public',
          roleCategory: selectedRole === 'ALL' ? undefined : selectedRole,
        });
        setSessions(list);
      } catch (err) {
        setError(extractApiError(err, 'Could not load public peer sessions.').message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedRole]
  );

  useFocusEffect(
    useCallback(() => {
      void loadFeed();
    }, [loadFeed])
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={sessions}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadFeed(true)} />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.banner}>
              <Ionicons name="headset-outline" size={22} color={colors.accent} />
              <View style={{ flex: 1 }}>
                <Text style={styles.bannerTitle}>Listen & Give Structured Feedback</Text>
                <Text style={styles.bannerSub}>
                  Review classmates&apos; opted-in mock answers using the 4-dimension STAR rubric.
                </Text>
              </View>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              <Pressable
                onPress={() => setSelectedRole('ALL')}
                style={[styles.pill, selectedRole === 'ALL' && styles.pillActive]}
              >
                <Text style={[styles.pillText, selectedRole === 'ALL' && styles.pillTextActive]}>
                  All ({sessions.length})
                </Text>
              </Pressable>
              {ROLE_CATEGORIES.map((role) => {
                const active = selectedRole === role;
                return (
                  <Pressable
                    key={role}
                    onPress={() => setSelectedRole(role)}
                    style={[styles.pill, active && styles.pillActive]}
                  >
                    <Text style={[styles.pillText, active && styles.pillTextActive]}>
                      {trackStyles[role].shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {error ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => {
          const mine = user?.id === item.userId;
          return (
            <Pressable
              onPress={() => router.push(`/session/${item.id}`)}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
            >
              <View style={styles.topRow}>
                <TrackBadge roleCategory={item.roleCategory} compact />
                <View style={styles.metaChips}>
                  {item.audioUrl ? (
                    <View style={styles.audioChip}>
                      <Ionicons name="volume-medium-outline" size={12} color={colors.primary} />
                      <Text style={styles.audioChipText}>
                        {formatDuration(item.durationSec)}
                      </Text>
                    </View>
                  ) : null}
                  {mine ? (
                    <View style={styles.mineChip}>
                      <Text style={styles.mineChipText}>Yours</Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <Text style={styles.title}>{item.questionTitle}</Text>
              <Text style={styles.authorLine}>
                {item.username} · {formatShortDate(item.createdAt)}
              </Text>

              {item.starNotes ? (
                <Text style={styles.preview} numberOfLines={2}>
                  {item.starNotes}
                </Text>
              ) : null}

              <View style={styles.footerRow}>
                <View style={styles.statsRow}>
                  {item.selfAverage !== null ? (
                    <Text style={styles.statBadge}>Self {item.selfAverage.toFixed(1)}/5</Text>
                  ) : null}
                  <Text style={styles.statBadge}>
                    {item.feedbackCount} {item.feedbackCount === 1 ? 'Review' : 'Reviews'}
                  </Text>
                </View>

                <View style={styles.ctaRow}>
                  <Text style={styles.ctaText}>{mine ? 'View Reviews' : 'Listen & Review'}</Text>
                  <Ionicons name="arrow-forward" size={14} color={colors.primaryBright} />
                </View>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={colors.primaryBright} />
            </View>
          ) : (
            <EmptyState
              icon="people-outline"
              title="No shared answers in this track yet"
              subtitle="Complete a practice session and toggle 'Share to Peer Feedback Hub' to invite classmate tips."
              actionLabel="Go Practice"
              onAction={() => router.replace('/(tabs)')}
            />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  headerBlock: {
    marginBottom: 8,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F0FDFA',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#99F6E4',
    padding: 14,
    marginBottom: 12,
  },
  bannerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#115E59',
  },
  bannerSub: {
    fontSize: 12.5,
    color: '#0F766E',
    marginTop: 2,
    lineHeight: 18,
  },
  filterRow: {
    gap: 8,
    paddingBottom: 8,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  pillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.inkSecondary,
  },
  pillTextActive: {
    color: colors.white,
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  metaChips: {
    flexDirection: 'row',
    gap: 6,
  },
  audioChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  audioChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  mineChip: {
    backgroundColor: colors.amberSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  mineChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400E',
  },
  title: {
    fontSize: 15.5,
    fontWeight: '800',
    color: colors.ink,
  },
  authorLine: {
    fontSize: 12,
    color: colors.inkMuted,
    marginTop: 3,
  },
  preview: {
    fontSize: 13,
    color: colors.inkSecondary,
    lineHeight: 19,
    marginTop: 8,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceAlt,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.inkSecondary,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ctaText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryBright,
  },
  center: {
    paddingVertical: 48,
    alignItems: 'center',
  },
});
