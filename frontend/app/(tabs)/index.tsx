import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { drawRandomQuestionApi, listQuestionsApi } from '../../src/services/questionApi';
import { Question, ROLE_CATEGORIES, RoleCategory } from '../../src/types/api';
import { colors, radius, trackStyles } from '../../src/theme/tokens';
import { DifficultyBadge, TrackBadge } from '../../src/components/TrackBadge';
import { EmptyState } from '../../src/components/EmptyState';
import { extractApiError } from '../../src/utils/format';

export default function HomeQuestionBankScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<RoleCategory | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadQuestions = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const list = await listQuestionsApi({
          roleCategory: selectedRole === 'ALL' ? undefined : selectedRole,
          search: search.trim() || undefined,
        });
        setQuestions(list);
      } catch (err) {
        setError(extractApiError(err, 'Could not load interview questions.').message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedRole, search]
  );

  useFocusEffect(
    useCallback(() => {
      void loadQuestions();
    }, [loadQuestions])
  );

  const handleDrawRandom = async () => {
    setDrawing(true);
    setError(null);
    try {
      const picked = await drawRandomQuestionApi(
        selectedRole === 'ALL' ? undefined : selectedRole
      );
      router.push(`/practice/${picked.id}`);
    } catch (err) {
      setError(extractApiError(err, 'Unable to draw a question right now.').message);
    } finally {
      setDrawing(false);
    }
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={questions}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadQuestions(true)} />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            {/* Hero Banner */}
            <View style={styles.heroCard}>
              <View style={styles.heroTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.greeting}>
                    Hi, {user?.username || 'Student'}
                  </Text>
                  <Text style={styles.heroTitle}>Ready for a timed mock answer?</Text>
                  <Text style={styles.heroSub}>
                    Draw a role prompt, record with STAR cues, self-rate, or share for peer critique.
                  </Text>
                </View>
              </View>

              <View style={styles.heroActions}>
                <Pressable
                  onPress={handleDrawRandom}
                  disabled={drawing}
                  style={({ pressed }) => [
                    styles.drawBtn,
                    (pressed || drawing) && { opacity: 0.88 },
                  ]}
                >
                  {drawing ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <>
                      <Ionicons name="shuffle" size={18} color={colors.primary} />
                      <Text style={styles.drawBtnText}>Draw Random Question</Text>
                    </>
                  )}
                </Pressable>

                <Pressable
                  onPress={() => router.push('/custom-question')}
                  style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.85 }]}
                >
                  <Ionicons name="add" size={18} color={colors.white} />
                  <Text style={styles.addBtnText}>Add Custom</Text>
                </Pressable>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={18} color={colors.inkMuted} />
              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                placeholder="Search questions (e.g. REST API, STAR, debugging)..."
                placeholderTextColor={colors.inkMuted}
                returnKeyType="search"
              />
              {search.length > 0 ? (
                <Pressable onPress={() => setSearch('')}>
                  <Ionicons name="close-circle" size={18} color={colors.inkMuted} />
                </Pressable>
              ) : null}
            </View>

            {/* Role Category Filter Pills */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              <Pressable
                onPress={() => setSelectedRole('ALL')}
                style={[styles.filterPill, selectedRole === 'ALL' && styles.filterPillActive]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    selectedRole === 'ALL' && styles.filterPillTextActive,
                  ]}
                >
                  All Tracks ({questions.length})
                </Text>
              </Pressable>
              {ROLE_CATEGORIES.map((role) => {
                const active = selectedRole === role;
                return (
                  <Pressable
                    key={role}
                    onPress={() => setSelectedRole(role)}
                    style={[styles.filterPill, active && styles.filterPillActive]}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        active && styles.filterPillTextActive,
                      ]}
                    >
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
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/practice/${item.id}`)}
            style={({ pressed }) => [styles.qCard, pressed && { opacity: 0.9 }]}
          >
            <View style={styles.qBadgeRow}>
              <TrackBadge roleCategory={item.roleCategory} compact />
              <DifficultyBadge difficulty={item.difficulty} />
              {item.custom ? (
                <View style={styles.customTag}>
                  <Text style={styles.customTagText}>Custom</Text>
                </View>
              ) : null}
            </View>

            <Text style={styles.qTitle}>{item.title}</Text>
            <Text style={styles.qPrompt} numberOfLines={2}>
              {item.prompt}
            </Text>

            <View style={styles.qFooter}>
              <Text style={styles.qAuthor}>By {item.createdByUsername}</Text>
              <View style={styles.startCta}>
                <Text style={styles.startCtaText}>Practice</Text>
                <Ionicons name="arrow-forward" size={14} color={colors.primaryBright} />
              </View>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={colors.primaryBright} />
            </View>
          ) : (
            <EmptyState
              icon="help-circle-outline"
              title="No matching questions"
              subtitle="Try clearing your search filter or create your own interview prompt."
              actionLabel="Add Custom Question"
              onAction={() => router.push('/custom-question')}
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
  heroCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: 18,
    marginBottom: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  greeting: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#BFDBFE',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.white,
    marginTop: 4,
  },
  heroSub: {
    fontSize: 13,
    color: '#DBEAFE',
    marginTop: 4,
    lineHeight: 18,
  },
  heroActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  drawBtn: {
    flex: 1,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  drawBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: colors.primary,
  },
  addBtn: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.white,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.ink,
  },
  filterRow: {
    gap: 8,
    paddingBottom: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  filterPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.inkSecondary,
  },
  filterPillTextActive: {
    color: colors.white,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    padding: 10,
    borderRadius: radius.sm,
    marginTop: 4,
  },
  errorText: {
    fontSize: 12.5,
    color: colors.danger,
    fontWeight: '600',
  },
  qCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  qBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  customTag: {
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  customTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
  },
  qTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: colors.ink,
    marginBottom: 4,
  },
  qPrompt: {
    fontSize: 13.5,
    color: colors.inkSecondary,
    lineHeight: 19,
  },
  qFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceAlt,
  },
  qAuthor: {
    fontSize: 12,
    color: colors.inkMuted,
  },
  startCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  startCtaText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryBright,
  },
  center: {
    paddingVertical: 48,
    alignItems: 'center',
  },
});
