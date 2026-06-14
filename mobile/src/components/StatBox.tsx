import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Card } from './Card';

interface StatBoxProps {
  label: string;
  value: string | number;
  highlight?: boolean;
  color?: string;
}

export const StatBox = ({ label, value, highlight, color }: StatBoxProps) => {
  return (
    <Card style={[styles.container, highlight && styles.highlighted, color ? { borderColor: color, borderWidth: 1 } : null]}>
      <Text style={[styles.value, color ? { color } : null]}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  highlighted: {
    backgroundColor: '#F0F8FF',
  },
  value: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1C1C1E',
  },
  label: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    textAlign: 'center',
  },
});
