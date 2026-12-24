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
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { listSessionsApi } from '../../src/services/sessionApi';
import { PracticeSession, ROLE_CATEGORIES, RoleCategory } from '../../src/types/api';
import { colors, fonts, trackMeta } from '../../src/theme/tokens';
import { TrackMetaLine } from '../../src/components/TrackBadge';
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
        setError(extractApiError(err, 'Could not load shared recordings.').message);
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
    <SafeAreaView edges={['top']} style={styles.screen}>
      <FlatList
        data={sessions}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadFeed(true)} />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <Text style={styles.pageTitle}>Peer Hub</Text>
            <Text style={styles.subtitle}>
              Listen to classmates&apos; shared takes and leave structured STAR feedback.
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tabStrip}
              style={styles.tabStripWrap}
            >
              <Pressable
                onPress={() => setSelectedRole('ALL')}
                style={[styles.tab, selectedRole === 'ALL' && styles.tabActive]}
              >
                <Text style={[styles.tabText, selectedRole === 'ALL' && styles.tabTextActive]}>
                  All ({sessions.length})
                </Text>
              </Pressable>
              {ROLE_CATEGORIES.map((role) => {
                const active = selectedRole === role;
                return (
                  <Pressable
                    key={role}
                    onPress={() => setSelectedRole(role)}
                    style={[styles.tab, active && styles.tabActive]}
                  >
                    <Text style={[styles.tabText, active && styles.tabTextActive]}>
                      {trackMeta[role].shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
          </View>
        }
        renderItem={({ item }) => {
          const mine = user?.id === item.userId;
          return (
            <Pressable
              onPress={() => router.push(`/session/${item.id}`)}
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.well }]}
            >
              {/* Left audio indicator column */}
              <View style={styles.audioCol}>
                <View style={[styles.playGlyph, !item.audioUrl && styles.playGlyphText]}>
                  <Ionicons
                    name={item.audioUrl ? 'play' : 'document-text-outline'}
                    size={15}
                    color={item.audioUrl ? colors.ink : colors.inkMuted}
                    style={item.audioUrl ? { marginLeft: 1 } : undefined}
                  />
                </View>
                <Text style={styles.durText}>
                  {item.audioUrl ? formatDuration(item.durationSec) : 'NOTES'}
                </Text>
              </View>

              {/* Right editorial content */}
              <View style={styles.rowBody}>
                <TrackMetaLine
                  roleCategory={item.roleCategory}
                  extra={mine ? 'Yours' : undefined}
                  compact
                />
                <Text style={styles.rowTitle}>{item.questionTitle}</Text>
                <Text style={styles.authorLine}>
                  {item.username}  ·  {formatShortDate(item.createdAt)}
                </Text>
                {item.starNotes ? (
                  <Text style={styles.preview} numberOfLines={2}>
                    {item.starNotes}
                  </Text>
                ) : null}
                <Text style={styles.statsLine}>
                  {item.selfAverage !== null ? `Self ${item.selfAverage.toFixed(1)}/5  ·  ` : ''}
                  {item.feedbackCount} {item.feedbackCount === 1 ? 'review' : 'reviews'}
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={17} color={colors.inkSubtle} />
            </Pressable>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="small" color={colors.ink} />
            </View>
          ) : (
            <EmptyState
              icon="headset-outline"
              title="No shared takes in this track"
              subtitle="Record an answer and switch on Share to Peer Hub so classmates can review it."
              actionLabel="Record an answer"
              onAction={() => router.replace('/(tabs)')}
            />
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  listContent: {
    paddingBottom: 28,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  headerBlock: {
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  pageTitle: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.9,
    color: colors.ink,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkMuted,
    marginTop: 4,
    marginBottom: 14,
  },
  tabStripWrap: {
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  tabStrip: {
    gap: 20,
  },
  tab: {
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: colors.ink,
  },
  tabText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.inkMuted,
  },
  tabTextActive: {
    color: colors.ink,
    fontWeight: '700',
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.record,
    marginTop: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  audioCol: {
    alignItems: 'center',
    width: 46,
    gap: 5,
  },
  playGlyph: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.well,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playGlyphText: {
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  durText: {
    fontFamily: fonts.mono,
    fontSize: 10.5,
    fontWeight: '600',
    color: colors.inkMuted,
  },
  rowBody: {
    flex: 1,
    gap: 4,
  },
  rowTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: -0.2,
    lineHeight: 21,
  },
  authorLine: {
    fontFamily: fonts.mono,
    fontSize: 11.5,
    color: colors.inkSubtle,
  },
  preview: {
    fontSize: 13,
    color: colors.inkMuted,
    lineHeight: 18,
    marginTop: 2,
  },
  statsLine: {
    fontFamily: fonts.mono,
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.signal,
    marginTop: 3,
  },
  center: {
    paddingVertical: 48,
    alignItems: 'center',
  },
});
