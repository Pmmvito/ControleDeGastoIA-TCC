import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { styles } from '../styles/styles';

export default function Header({ title, onPressSettings }) {
  return (
    <View style={styles.header}>
      <View style={styles.headerSide} />
      <Text style={styles.headerTitle}>{title}</Text>
      <View style={styles.headerSide}>
        {onPressSettings ? (
          <TouchableOpacity
            onPress={onPressSettings}
            style={styles.headerAction}
            accessibilityRole="button"
            accessibilityLabel="Abrir configurações"
          >
            <Text style={styles.headerActionText}>Configurar</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}
