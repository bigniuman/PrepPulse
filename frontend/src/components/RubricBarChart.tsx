import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme/tokens';

export interface RubricDimensionItem {
  label: string;
  value: number;
  tone?: 'ink' | 'signal';
}

/**
 * Disciplined monochrome/signal precision meter rows — no rainbow bars.
 */
export function RubricBarChart({ items }: { items: RubricDimensionItem[] }) {
  return (
    <View style={styles.wrap}>
      {items.map((item) => {
        const clamped = Math.max(0, Math.min(5, item.value || 0));
        const pct = `${Math.round((clamped / 5) * 100)}%` as const;
        const barColor = item.tone === 'signal' ? colors.signal : colors.ink;
        return (
          <View key={item.label} style={styles.row}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>{item.label}</Text>
              <Text style={styles.value}>{clamped.toFixed(1)}</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: pct, backgroundColor: barColor }]} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 14,
  },
  row: {
    gap: 7,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  label: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  value: {
    fontFamily: fonts.mono,
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.ink,
  },
  track: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.hairline,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 2,
  },
});
