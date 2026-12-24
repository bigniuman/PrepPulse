import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Difficulty, RoleCategory } from '../types/api';
import { colors, difficultyLabel, fonts, trackMeta } from '../theme/tokens';

/**
 * Quiet typographic metadata eyebrow (dot + uppercase mono label) — no pill clutter.
 */
export function TrackMetaLine({
  roleCategory,
  difficulty,
  extra,
  compact = false,
}: {
  roleCategory: RoleCategory;
  difficulty?: Difficulty;
  extra?: string;
  compact?: boolean;
}) {
  const meta = trackMeta[roleCategory] || trackMeta.SOFTWARE_ENGINEERING;
  const parts: string[] = [compact ? meta.shortLabel : meta.label];
  if (difficulty) parts.push(difficultyLabel[difficulty] || difficulty);
  if (extra) parts.push(extra);

  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: meta.dot }]} />
      <Text style={styles.text} numberOfLines={1}>
        {parts.join('  ·  ')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontFamily: fonts.mono,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: colors.inkMuted,
  },
});
