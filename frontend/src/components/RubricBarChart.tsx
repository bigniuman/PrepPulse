import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../theme/tokens';

export interface RubricDimensionItem {
  label: string;
  value: number;
  accent?: string;
}

export function RubricBarChart({ items }: { items: RubricDimensionItem[] }) {
  return (
    <View style={styles.wrap}>
      {items.map((item) => {
        const clamped = Math.max(0, Math.min(5, item.value || 0));
        const pct = `${Math.round((clamped / 5) * 100)}%` as const;
        return (
          <View key={item.label} style={styles.row}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>{item.label}</Text>
              <Text style={styles.value}>{clamped.toFixed(1)} / 5.0</Text>
            </View>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  {
                    width: pct,
                    backgroundColor: item.accent || colors.primaryBright,
                  },
                ]}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 12,
  },
  row: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
  },
  value: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.inkSecondary,
  },
  track: {
    height: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.pill,
  },
});
