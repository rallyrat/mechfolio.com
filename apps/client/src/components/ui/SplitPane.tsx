import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';

type Props = {
  master: React.ReactNode;
  detail: React.ReactNode | null;
  masterWidth?: number;
};

export function SplitPane({ master, detail, masterWidth = 360 }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <View style={[styles.master, { width: masterWidth, borderRightColor: colors.border }]}>
        {master}
      </View>
      <View style={styles.detail}>{detail}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flex: 1,
    flexDirection: 'row',
  },
  master: {
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  detail: {
    flex: 1,
  },
});
