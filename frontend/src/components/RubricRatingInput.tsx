import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../theme/tokens';

const SCORE_LABELS: Record<number, string> = {
  1: 'Needs Work',
  2: 'Developing',
  3: 'Solid',
  4: 'Strong',
  5: 'Interview Ready',
};

export function RubricRatingInput({
  label,
  hint,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  hint: string;
  value: number;
  onChange: (score: number) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.scoreLabel}>
          {value}/5 · {SCORE_LABELS[value] || ''}
        </Text>
      </View>
      <Text style={styles.hint}>{hint}</Text>
      <View style={styles.row}>
        {[1, 2, 3, 4, 5].map((num) => {
          const active = value === num;
          const filled = num <= value;
          return (
            <Pressable
              key={num}
              disabled={disabled}
              onPress={() => onChange(num)}
              accessibilityRole="button"
              accessibilityLabel={`${label} score ${num}`}
              style={({ pressed }) => [
                styles.cell,
                filled && styles.cellFilled,
                active && styles.cellActive,
                pressed && !disabled && styles.cellPressed,
              ]}
            >
              <Text
                style={[
                  styles.cellText,
                  filled && styles.cellTextFilled,
                  active && styles.cellTextActive,
                ]}
              >
                {num}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  scoreLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primaryBright,
  },
  hint: {
    fontSize: 12,
    color: colors.inkMuted,
    marginTop: 2,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  cell: {
    flex: 1,
    height: 40,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellFilled: {
    backgroundColor: colors.primarySoft,
    borderColor: '#93C5FD',
  },
  cellActive: {
    backgroundColor: colors.primaryBright,
    borderColor: colors.primary,
  },
  cellPressed: {
    opacity: 0.8,
  },
  cellText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.inkSecondary,
  },
  cellTextFilled: {
    color: colors.primary,
  },
  cellTextActive: {
    color: colors.white,
  },
});
