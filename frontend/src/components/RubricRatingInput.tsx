import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme/tokens';

const SCORE_WORD: Record<number, string> = {
  1: 'Weak',
  2: 'Basic',
  3: 'Solid',
  4: 'Strong',
  5: 'Sharp',
};

/**
 * Tactile 5-point precision fader track instead of chunky numbered squares.
 */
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
  const fillPercent = `${((Math.max(1, Math.min(5, value)) - 1) / 4) * 100}%` as const;

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.hint}>{hint}</Text>
        </View>
        <View style={styles.readout}>
          <Text style={styles.scoreNum}>{value}</Text>
          <Text style={styles.scoreSlash}>/5</Text>
          <Text style={styles.scoreWord}> {SCORE_WORD[value] || ''}</Text>
        </View>
      </View>

      <View style={styles.trackWrap}>
        {/* Continuous base rail */}
        <View style={styles.railBase}>
          <View style={[styles.railFill, { width: fillPercent }]} />
        </View>

        {/* 5 interactive tactile stops */}
        <View style={styles.stopsRow}>
          {[1, 2, 3, 4, 5].map((num) => {
            const reached = num <= value;
            const exact = num === value;
            return (
              <Pressable
                key={num}
                disabled={disabled}
                onPress={() => onChange(num)}
                accessibilityRole="button"
                accessibilityLabel={`${label} score ${num}`}
                hitSlop={8}
                style={styles.stopTouch}
              >
                <View
                  style={[
                    styles.dot,
                    reached && styles.dotReached,
                    exact && styles.dotExact,
                  ]}
                />
                <Text style={[styles.stopNum, exact && styles.stopNumExact]}>{num}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: -0.2,
  },
  hint: {
    fontSize: 12.5,
    color: colors.inkMuted,
    marginTop: 2,
    lineHeight: 17,
  },
  readout: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  scoreNum: {
    fontFamily: fonts.mono,
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
  },
  scoreSlash: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.inkSubtle,
  },
  scoreWord: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.signal,
    marginLeft: 4,
  },
  trackWrap: {
    position: 'relative',
    paddingTop: 2,
  },
  railBase: {
    position: 'absolute',
    left: 14,
    right: 14,
    top: 13,
    height: 2,
    backgroundColor: colors.hairlineStrong,
  },
  railFill: {
    height: '100%',
    backgroundColor: colors.ink,
  },
  stopsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stopTouch: {
    width: 32,
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.canvas,
    borderWidth: 2,
    borderColor: colors.hairlineStrong,
    marginTop: 5,
  },
  dotReached: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  dotExact: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.ink,
    borderWidth: 3,
    borderColor: colors.canvas,
    marginTop: 1,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  stopNum: {
    fontFamily: fonts.mono,
    fontSize: 11,
    fontWeight: '500',
    color: colors.inkSubtle,
  },
  stopNumExact: {
    fontWeight: '700',
    color: colors.ink,
  },
});
