import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { createQuestionApi } from '../src/services/questionApi';
import {
  DIFFICULTIES,
  Difficulty,
  ROLE_CATEGORIES,
  RoleCategory,
} from '../src/types/api';
import { colors, difficultyLabel, fonts, radius, trackMeta } from '../src/theme/tokens';
import { extractApiError } from '../src/utils/format';

export default function CustomQuestionModal() {
  const router = useRouter();
  const [roleCategory, setRoleCategory] = useState<RoleCategory>('TEAM_PROJECT_STAR');
  const [difficulty, setDifficulty] = useState<Difficulty>('MEDIUM');
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [starHints, setStarHints] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async () => {
    setError(null);
    setFieldErrors({});
    if (title.trim().length < 5) {
      setError('Title must be at least 5 characters.');
      return;
    }
    if (prompt.trim().length < 10) {
      setError('Question prompt must be at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createQuestionApi({
        roleCategory,
        difficulty,
        title: title.trim(),
        prompt: prompt.trim(),
        starHints: starHints.trim() || undefined,
      });
      router.replace(`/practice/${created.id}`);
    } catch (err) {
      const parsed = extractApiError(err, 'Could not save prompt.');
      setError(parsed.message);
      if (parsed.fieldErrors) setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.intro}>
          Add a real internship or team-project question to practice and share with classmates.
        </Text>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>TRACK</Text>
          <View style={styles.segmentGrid}>
            {ROLE_CATEGORIES.map((role) => {
              const active = roleCategory === role;
              return (
                <Pressable
                  key={role}
                  onPress={() => setRoleCategory(role)}
                  style={[styles.segItem, active && styles.segItemActive]}
                >
                  <Text style={[styles.segText, active && styles.segTextActive]}>
                    {trackMeta[role].shortLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>DIFFICULTY</Text>
          <View style={styles.segmentRow}>
            {DIFFICULTIES.map((diff) => {
              const active = difficulty === diff;
              return (
                <Pressable
                  key={diff}
                  onPress={() => setDifficulty(diff)}
                  style={[styles.segEqual, active && styles.segItemActive]}
                >
                  <Text style={[styles.segText, active && styles.segTextActive]}>
                    {difficultyLabel[diff]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>SHORT TITLE</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Explaining JWT security in my group project"
            placeholderTextColor={colors.inkSubtle}
          />
          {fieldErrors.title ? <Text style={styles.fieldErr}>{fieldErrors.title}</Text> : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>INTERVIEW PROMPT</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={prompt}
            onChangeText={setPrompt}
            placeholder="Write the exact question an interviewer might ask..."
            placeholderTextColor={colors.inkSubtle}
            multiline
            textAlignVertical="top"
          />
          {fieldErrors.prompt ? <Text style={styles.fieldErr}>{fieldErrors.prompt}</Text> : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>STAR CUES (OPTIONAL)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={starHints}
            onChangeText={setStarHints}
            placeholder={'S: Context\nT: Your goal\nA: Key technical steps\nR: Measured result'}
            placeholderTextColor={colors.inkSubtle}
            multiline
            textAlignVertical="top"
          />
        </View>

        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={({ pressed }) => [
            styles.submitBtn,
            (pressed || submitting) && { opacity: 0.82 },
          ]}
        >
          {submitting ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.submitBtnText}>Save & start recording</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
    gap: 18,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  intro: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkMuted,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.record,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontFamily: fonts.mono,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: colors.inkMuted,
  },
  segmentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segItem: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.sm,
    backgroundColor: colors.well,
  },
  segEqual: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radius.sm,
    backgroundColor: colors.well,
    alignItems: 'center',
  },
  segItemActive: {
    backgroundColor: colors.ink,
  },
  segText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  segTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  input: {
    backgroundColor: colors.well,
    borderRadius: radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14.5,
    color: colors.ink,
  },
  textArea: {
    minHeight: 96,
    lineHeight: 21,
  },
  fieldErr: {
    fontSize: 12,
    color: colors.record,
  },
  submitBtn: {
    height: 50,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.white,
  },
});
