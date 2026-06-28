import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing } from '../../theme/tokens';

export interface BottomActionAreaProps {
  children: React.ReactNode;
  style?: ViewStyle;
  transparent?: boolean;
}

export const BottomActionArea: React.FC<BottomActionAreaProps> = ({
  children,
  style,
  transparent = false,
}) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: spacing.xl },
        !transparent && { backgroundColor: colors.background },
        style,
      ]}
    >
      <View style={styles.content}>
        {children}
      </View>
    </View>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: {
    // Naturally fills width as flex child of AppScreen
    paddingTop: spacing.md,
    borderTopWidth: 0,
  },
  content: {
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
});
