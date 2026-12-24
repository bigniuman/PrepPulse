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
import { colors, fonts, radius } from '../../src/theme/tokens';
import { extractApiError } from '../../src/utils/format';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter both your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
      router.replace('/(tabs)');
    } catch (err) {
      setError(extractApiError(err, 'Invalid email or password.').message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    setEmail('alex.chen@preppulse.edu');
    setPassword('Demo1234!');
    setError(null);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Top-left studio mark */}
          <View style={styles.brandRow}>
            <View style={styles.recDot} />
            <Text style={styles.wordmark}>PrepPulse</Text>
          </View>
          <Text style={styles.eyebrow}>VOICE INTERVIEW STUDIO · CS385FZ GROUP 19</Text>

          {/* Editorial left-aligned thesis */}
          <View style={styles.headlineBlock}>
            <Text style={styles.headline}>Practice{'\n'}out loud.</Text>
            <Text style={styles.subtitle}>
              Draw real internship prompts, record timed STAR answers, and trade rubric feedback with classmates.
            </Text>
          </View>

          {/* Direct borderless form on the pure white canvas */}
          <View style={styles.form}>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <View style={styles.field}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="you@university.edu"
                placeholderTextColor={colors.inkSubtle}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Enter password"
                placeholderTextColor={colors.inkSubtle}
                secureTextEntry
                autoComplete="password"
              />
            </View>

            <Pressable
              onPress={handleLogin}
              disabled={submitting}
              style={({ pressed }) => [
                styles.primaryBtn,
                (pressed || submitting) && { opacity: 0.82 },
              ]}
            >
              {submitting ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Sign in</Text>
              )}
            </Pressable>

            <View style={styles.linksRow}>
              <Pressable onPress={fillDemo} hitSlop={8}>
                <Text style={styles.signalLink}>Fill demo account</Text>
              </Pressable>
              <Text style={styles.sep}>·</Text>
              <Link href="/(auth)/register" asChild>
                <Pressable hitSlop={8}>
                  <Text style={styles.mutedLink}>Create account</Text>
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
    paddingVertical: 32,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  recDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.record,
  },
  wordmark: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.4,
  },
  eyebrow: {
    fontFamily: fonts.mono,
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 0.8,
    color: colors.inkSubtle,
    marginTop: 6,
  },
  headlineBlock: {
    marginTop: 34,
    marginBottom: 32,
  },
  headline: {
    fontSize: 38,
    fontWeight: '800',
    lineHeight: 42,
    letterSpacing: -1.3,
    color: colors.ink,
  },
  subtitle: {
    fontSize: 14.5,
    lineHeight: 22,
    color: colors.inkMuted,
    marginTop: 12,
  },
  form: {
    gap: 16,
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
    height: 48,
    backgroundColor: colors.well,
    borderRadius: radius.sm,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.ink,
  },
  primaryBtn: {
    height: 50,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.white,
    letterSpacing: -0.2,
  },
  linksRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  signalLink: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.signal,
  },
  sep: {
    fontSize: 13.5,
    color: colors.inkSubtle,
  },
  mutedLink: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
});
