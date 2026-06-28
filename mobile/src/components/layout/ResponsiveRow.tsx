import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { spacing } from '../../theme/tokens';

export interface ResponsiveRowProps {
  children: React.ReactNode;
  style?: ViewStyle;
  wrap?: boolean;
  align?: 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline';
  justify?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
  gap?: keyof typeof spacing;
}

export const ResponsiveRow: React.FC<ResponsiveRowProps> = ({
  children,
  style,
  wrap = false,
  align = 'center',
  justify = 'space-between',
  gap = 'md',
}) => {
  return (
    <View
      style={[
        styles.row,
        {
          flexWrap: wrap ? 'wrap' : 'nowrap',
          alignItems: align,
          justifyContent: justify,
          gap: spacing[gap],
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
});
