import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, useStyles, Colors } from '../../theme';
import { spacing, typography } from '../../theme/tokens';

export interface ScreenHeaderProps {
  title?: string;
  subtitle?: string;
  showBackButton?: boolean;
  onBackPress?: () => void;
  rightContent?: React.ReactNode;
  style?: ViewStyle;
  transparent?: boolean;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  subtitle,
  showBackButton = false,
  onBackPress,
  rightContent,
  style,
  transparent = false,
}) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);
  const navigation = useNavigation();

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  return (
    <View
      style={[
        styles.container,
        { paddingTop: spacing.md },
        !transparent && { backgroundColor: colors.background },
        style,
      ]}
    >
      <View style={styles.content}>
        {showBackButton && (
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={handleBack}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        )}
        
        <View style={styles.textContainer}>
          {title && (
            <Text style={styles.title} numberOfLines={2} adjustsFontSizeToFit>
              {title}
            </Text>
          )}
          {subtitle && (
            <Text style={styles.subtitle} numberOfLines={2} adjustsFontSizeToFit>
              {subtitle}
            </Text>
          )}
        </View>

        {rightContent && <View style={styles.rightContent}>{rightContent}</View>}
      </View>
    </View>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: {
    // Naturally fills width as flex child of AppScreen
    paddingBottom: spacing.md,
    zIndex: 10,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    minHeight: 44,
  },
  backButton: {
    marginRight: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: typography.sizes.h2,
    fontFamily: typography.fontFamily.bold,
    fontWeight: typography.weights.bold as any,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: typography.sizes.body,
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.weights.medium as any,
    color: colors.textSecondary,
    marginTop: 2,
  },
  rightContent: {
    marginLeft: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
});
