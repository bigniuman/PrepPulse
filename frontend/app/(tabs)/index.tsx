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
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { drawRandomQuestionApi, listQuestionsApi } from '../../src/services/questionApi';
import { Question, ROLE_CATEGORIES, RoleCategory } from '../../src/types/api';
import { colors, fonts, radius, trackMeta } from '../../src/theme/tokens';
import { TrackMetaLine } from '../../src/components/TrackBadge';
import { EmptyState } from '../../src/components/EmptyState';
import { extractApiError } from '../../src/utils/format';

export default function HomeQuestionBankScreen() {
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
        setError(extractApiError(err, 'Could not load prompts.').message);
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
      setError(extractApiError(err, 'Unable to draw a random prompt right now.').message);
    } finally {
      setDrawing(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <FlatList
        data={questions}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadQuestions(true)} />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            {/* Top editorial title bar */}
            <View style={styles.titleRow}>
              <Text style={styles.pageTitle}>Practice</Text>
              <Pressable
                onPress={() => router.push('/custom-question')}
                style={({ pressed }) => [styles.newBtn, pressed && { opacity: 0.65 }]}
              >
                <Ionicons name="add" size={17} color={colors.ink} />
                <Text style={styles.newBtnText}>New prompt</Text>
              </Pressable>
            </View>

            {/* Compact random draw action bar — no giant marketing banner */}
            <View style={styles.actionStrip}>
              <Pressable
                onPress={handleDrawRandom}
                disabled={drawing}
                style={({ pressed }) => [
                  styles.randomBtn,
                  (pressed || drawing) && { opacity: 0.82 },
                ]}
              >
                {drawing ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <>
                    <Ionicons name="shuffle" size={16} color={colors.white} />
                    <Text style={styles.randomBtnText}>Draw random prompt</Text>
                  </>
                )}
              </Pressable>
              <Text style={styles.countMeta}>
                {questions.length} {questions.length === 1 ? 'prompt' : 'prompts'}
              </Text>
            </View>

            {/* Recessed borderless search well */}
            <View style={styles.searchWell}>
              <Ionicons name="search" size={16} color={colors.inkSubtle} />
              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                placeholder="Filter by topic, REST API, STAR..."
                placeholderTextColor={colors.inkSubtle}
                returnKeyType="search"
              />
              {search.length > 0 ? (
                <Pressable onPress={() => setSearch('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={16} color={colors.inkSubtle} />
                </Pressable>
              ) : null}
            </View>

            {/* Underline track tab strip — zero pill buttons */}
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
                  All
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
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/practice/${item.id}`)}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.well }]}
          >
            <View style={styles.rowBody}>
              <TrackMetaLine
                roleCategory={item.roleCategory}
                difficulty={item.difficulty}
                extra={item.custom ? 'Custom' : undefined}
                compact
              />
              <Text style={styles.rowTitle}>{item.title}</Text>
              <Text style={styles.rowPrompt} numberOfLines={2}>
                {item.prompt}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={colors.inkSubtle} />
          </Pressable>
        )}
        ListEmptyComponent={
          loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="small" color={colors.ink} />
            </View>
          ) : (
            <EmptyState
              icon="mic-outline"
              title="No matching prompts"
              subtitle="Clear your search filter or add a custom question from your internship prep."
              actionLabel="Add custom prompt"
              onAction={() => router.push('/custom-question')}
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  pageTitle: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.9,
    color: colors.ink,
  },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.well,
  },
  newBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
  actionStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  randomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.ink,
    paddingHorizontal: 16,
    height: 40,
    borderRadius: radius.pill,
  },
  randomBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.white,
  },
  countMeta: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.inkSubtle,
    fontWeight: '500',
  },
  searchWell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.well,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    height: 40,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.ink,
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
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  rowBody: {
    flex: 1,
    gap: 5,
  },
  rowTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: -0.2,
    lineHeight: 21,
  },
  rowPrompt: {
    fontSize: 13.5,
    color: colors.inkMuted,
    lineHeight: 19,
  },
  center: {
    paddingVertical: 48,
    alignItems: 'center',
  },
});
