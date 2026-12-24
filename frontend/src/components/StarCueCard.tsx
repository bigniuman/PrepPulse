import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts } from '../theme/tokens';

/**
 * Minimal quiet accordion cue rail — no yellow alert box styling.
 */
export function StarCueCard({ hints }: { hints: string }) {
  const [expanded, setExpanded] = useState(false);
  const lines = hints
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <View style={styles.wrap}>
      <Pressable onPress={() => setExpanded((v) => !v)} style={styles.header}>
        <Text style={styles.title}>STAR cues</Text>
        <View style={styles.right}>
          <Text style={styles.toggleLabel}>{expanded ? 'Hide' : 'Show guide'}</Text>
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={15}
            color={colors.inkMuted}
          />
        </View>
      </Pressable>

      {expanded ? (
        <View style={styles.body}>
          {lines.map((line, i) => {
            const match = line.match(/^([STAR]):\s*(.*)$/);
            if (match) {
              return (
                <View key={i} style={styles.cueRow}>
                  <Text style={styles.cueKey}>{match[1]}</Text>
                  <Text style={styles.cueText}>{match[2]}</Text>
                </View>
              );
            }
            return (
              <Text key={i} style={styles.cueText}>
                {line}
              </Text>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.hairline,
    paddingVertical: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: fonts.mono,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.inkSecondary,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  toggleLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.inkMuted,
  },
  body: {
    marginTop: 12,
    gap: 8,
  },
  cueRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  cueKey: {
    fontFamily: fonts.mono,
    fontSize: 12,
    fontWeight: '700',
    color: colors.signal,
    width: 16,
    marginTop: 1,
  },
  cueText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.inkSecondary,
  },
});
