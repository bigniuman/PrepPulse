import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme/tokens';

export function StarCueCard({ hints }: { hints: string }) {
  const [expanded, setExpanded] = useState(true);
  const lines = hints
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <View style={styles.card}>
      <Pressable onPress={() => setExpanded((v) => !v)} style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="sparkles-outline" size={16} color={colors.amber} />
          <Text style={styles.title}>STAR Cue Guide</Text>
        </View>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.inkSecondary}
        />
      </Pressable>
      {expanded ? (
        <View style={styles.body}>
          {lines.map((line, i) => (
            <Text key={i} style={styles.line}>
              {line}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFDF5',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#FDE68A',
    padding: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: '#92400E',
  },
  body: {
    marginTop: 8,
    gap: 5,
  },
  line: {
    fontSize: 12.5,
    lineHeight: 18,
    color: '#78350F',
  },
});
