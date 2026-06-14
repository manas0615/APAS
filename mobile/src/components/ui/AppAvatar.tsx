import React from 'react';
import { View, Text, StyleSheet, ViewProps, Image } from 'react-native';
import { useTheme, useStyles, Colors } from '../../theme';
import { borderRadius, typography } from '../../theme/tokens';

interface AppAvatarProps extends ViewProps {
  name: string;
  imageUrl?: string;
  size?: number;
}

export const AppAvatar: React.FC<AppAvatarProps> = ({ name, imageUrl, size = 40, style, ...rest }) => {
  const { colors } = useTheme();
  const styles = useStyles(getStyles);

  const getInitials = (fullName: string) => {
    const names = fullName.trim().split(' ');
    if (names.length === 0) return '?';
    if (names.length === 1) return names[0].charAt(0).toUpperCase();
    return `${names[0].charAt(0)}${names[names.length - 1].charAt(0)}`.toUpperCase();
  };

  const containerStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
  };

  const textStyle = {
    fontSize: size * 0.4, // Scale font size relative to avatar size
  };

  return (
    <View style={[styles.container, containerStyle, style]} {...rest}>
      {imageUrl ? (
        <Image source={{ uri: imageUrl }} style={[styles.image, containerStyle]} />
      ) : (
        <Text style={[styles.initials, textStyle]}>{getInitials(name)}</Text>
      )}
    </View>
  );
};

const getStyles = (colors: Colors) => StyleSheet.create({
  container: {
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    resizeMode: 'cover',
  },
  initials: {
    fontFamily: typography.fontFamily.semiBold,
    fontWeight: typography.weights.semiBold,
    color: colors.textInverse,
  },
});
