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
import { Ionicons } from '@expo/vector-icons';
import { createQuestionApi } from '../src/services/questionApi';
import {
  DIFFICULTIES,
  Difficulty,
  ROLE_CATEGORIES,
  RoleCategory,
} from '../src/types/api';
import { colors, difficultyStyles, radius, trackStyles } from '../src/theme/tokens';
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
      setError('Question title must be at least 5 characters.');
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
      const parsed = extractApiError(err, 'Failed to save custom question.');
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
        <View style={styles.card}>
          <Text style={styles.heading}>Add an Interview Prompt</Text>
          <Text style={styles.sub}>
            Save real internship or course defense questions so you and your peers can practice them.
          </Text>

          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={16} color={colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.field}>
            <Text style={styles.label}>Target Role Track</Text>
            <View style={styles.chipWrap}>
              {ROLE_CATEGORIES.map((role) => {
                const selected = roleCategory === role;
                const meta = trackStyles[role];
                return (
                  <Pressable
                    key={role}
                    onPress={() => setRoleCategory(role)}
                    style={[
                      styles.chip,
                      selected && { backgroundColor: meta.bg, borderColor: meta.text },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selected && { color: meta.text, fontWeight: '700' },
                      ]}
                    >
                      {meta.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Difficulty</Text>
            <View style={styles.chipWrap}>
              {DIFFICULTIES.map((diff) => {
                const selected = difficulty === diff;
                const meta = difficultyStyles[diff];
                return (
                  <Pressable
                    key={diff}
                    onPress={() => setDifficulty(diff)}
                    style={[
                      styles.chip,
                      selected && { backgroundColor: meta.bg, borderColor: meta.text },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selected && { color: meta.text, fontWeight: '700' },
                      ]}
                    >
                      {meta.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Short Title</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Explaining JWT Security in My Capstone Project"
              placeholderTextColor={colors.inkMuted}
            />
            {fieldErrors.title ? <Text style={styles.fieldErr}>{fieldErrors.title}</Text> : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Full Interview Question</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={prompt}
              onChangeText={setPrompt}
              placeholder="Write the exact question an interviewer might ask..."
              placeholderTextColor={colors.inkMuted}
              multiline
              textAlignVertical="top"
            />
            {fieldErrors.prompt ? <Text style={styles.fieldErr}>{fieldErrors.prompt}</Text> : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>STAR Cue Hints (Optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={starHints}
              onChangeText={setStarHints}
              placeholder={'S: Context...\nT: Your goal...\nA: Engineering actions...\nR: Measurable result...'}
              placeholderTextColor={colors.inkMuted}
              multiline
              textAlignVertical="top"
            />
          </View>

          <Pressable
            onPress={handleSubmit}
            disabled={submitting}
            style={({ pressed }) => [
              styles.submitBtn,
              (pressed || submitting) && { opacity: 0.85 },
            ]}
          >
            {submitting ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.submitBtnText}>Save & Practice Now</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scroll: {
    padding: 16,
    paddingBottom: 36,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
  },
  heading: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.ink,
  },
  sub: {
    fontSize: 13,
    color: colors.inkMuted,
    marginTop: 4,
    marginBottom: 16,
    lineHeight: 19,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dangerSoft,
    padding: 10,
    borderRadius: radius.sm,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    color: colors.danger,
    fontWeight: '600',
  },
  field: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 6,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.bg,
  },
  chipText: {
    fontSize: 12.5,
    color: colors.inkSecondary,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.bg,
  },
  textArea: {
    minHeight: 96,
  },
  fieldErr: {
    fontSize: 12,
    color: colors.danger,
    marginTop: 4,
  },
  submitBtn: {
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.primaryBright,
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
