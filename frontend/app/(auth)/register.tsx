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
import { Link, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { ROLE_CATEGORIES, RoleCategory } from '../../src/types/api';
import { colors, fonts, radius, trackMeta } from '../../src/theme/tokens';
import { extractApiError } from '../../src/utils/format';

export default function RegisterScreen() {
  const { register } = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [targetRole, setTargetRole] = useState<RoleCategory>('SOFTWARE_ENGINEERING');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleRegister = async () => {
    setError(null);
    setFieldErrors({});
    if (username.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        username: username.trim(),
        email: email.trim(),
        password,
        targetRole,
      });
      router.replace('/(tabs)');
    } catch (err) {
      const parsed = extractApiError(err, 'Could not create account.');
      setError(parsed.message);
      if (parsed.fieldErrors) setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.eyebrow}>NEW STUDENT ACCOUNT</Text>
          <Text style={styles.headline}>Join PrepPulse</Text>
          <Text style={styles.subtitle}>
            Choose your focus track and start recording structured interview answers.
          </Text>

          <View style={styles.form}>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <View style={styles.field}>
              <Text style={styles.label}>Display name</Text>
              <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                placeholder="e.g. Zhu Yucheng"
                placeholderTextColor={colors.inkSubtle}
              />
              {fieldErrors.username ? (
                <Text style={styles.fieldErr}>{fieldErrors.username}</Text>
              ) : null}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="student@mu.ie"
                placeholderTextColor={colors.inkSubtle}
                autoCapitalize="none"
                keyboardType="email-address"
              />
              {fieldErrors.email ? <Text style={styles.fieldErr}>{fieldErrors.email}</Text> : null}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="At least 6 characters"
                placeholderTextColor={colors.inkSubtle}
                secureTextEntry
              />
              {fieldErrors.password ? (
                <Text style={styles.fieldErr}>{fieldErrors.password}</Text>
              ) : null}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Focus track</Text>
              <View style={styles.trackList}>
                {ROLE_CATEGORIES.map((role) => {
                  const selected = targetRole === role;
                  const meta = trackMeta[role];
                  return (
                    <Pressable
                      key={role}
                      onPress={() => setTargetRole(role)}
                      style={styles.trackRow}
                    >
                      <View style={styles.trackLeft}>
                        <View style={[styles.dot, { backgroundColor: meta.dot }]} />
                        <Text style={[styles.trackText, selected && styles.trackTextSelected]}>
                          {meta.label}
                        </Text>
                      </View>
                      <View style={[styles.radio, selected && styles.radioActive]}>
                        {selected ? <View style={styles.radioInner} /> : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              onPress={handleRegister}
              disabled={submitting}
              style={({ pressed }) => [
                styles.primaryBtn,
                (pressed || submitting) && { opacity: 0.82 },
              ]}
            >
              {submitting ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Create account</Text>
              )}
            </Pressable>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Already have an account?</Text>
              <Link href="/(auth)/login" asChild>
                <Pressable hitSlop={8}>
                  <Text style={styles.signalLink}>Sign in</Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 26,
    paddingVertical: 28,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  eyebrow: {
    fontFamily: fonts.mono,
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 0.8,
    color: colors.inkSubtle,
  },
  headline: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.9,
    color: colors.ink,
    marginTop: 6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkMuted,
    marginTop: 6,
    marginBottom: 24,
  },
  form: {
    gap: 15,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.record,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.inkSecondary,
  },
  input: {
    height: 46,
    backgroundColor: colors.well,
    borderRadius: radius.sm,
    paddingHorizontal: 14,
    fontSize: 14.5,
    color: colors.ink,
  },
  fieldErr: {
    fontSize: 12,
    color: colors.record,
  },
  trackList: {
    borderTopWidth: 1,
    borderColor: colors.hairline,
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  trackLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  trackText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.inkSecondary,
  },
  trackTextSelected: {
    fontWeight: '700',
    color: colors.ink,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.hairlineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: colors.ink,
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.ink,
  },
  primaryBtn: {
    height: 50,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.white,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  footerText: {
    fontSize: 13.5,
    color: colors.inkMuted,
  },
  signalLink: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.signal,
  },
});
