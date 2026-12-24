import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Difficulty, RoleCategory } from '../types/api';
import { difficultyStyles, radius, trackStyles } from '../theme/tokens';

export function TrackBadge({
  roleCategory,
  compact = false,
}: {
  roleCategory: RoleCategory;
  compact?: boolean;
}) {
  const style = trackStyles[roleCategory] || trackStyles.SOFTWARE_ENGINEERING;
  return (
    <View style={[styles.badge, { backgroundColor: style.bg, borderColor: style.border }]}>
      <Text style={[styles.text, { color: style.text }]}>
        {compact ? style.shortLabel : style.label}
      </Text>
    </View>
  );
}

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  const style = difficultyStyles[difficulty] || difficultyStyles.MEDIUM;
  return (
    <View style={[styles.diffBadge, { backgroundColor: style.bg }]}>
      <Text style={[styles.diffText, { color: style.text }]}>{style.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  diffBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  diffText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
