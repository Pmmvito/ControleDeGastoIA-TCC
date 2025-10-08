import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function TipsBox({ tips }) {
  if (!tips) return null;
  // Exibe as dicas formatadas como lista
  const tipsList = tips.split(/\n|\r/).filter(line => line.trim().startsWith('*'));
  return (
    <View style={styles.box}>
      <Text style={styles.title}>Dicas de Economia da Gemini</Text>
      {tipsList.length > 0 ? (
        tipsList.map((tip, idx) => (
          <Text key={idx} style={styles.tip}>• {tip.replace(/^\*\s*/, '')}</Text>
        ))
      ) : (
        <Text style={styles.tip}>{tips}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginVertical: 16 },
  title: { fontWeight: 'bold', fontSize: 16, marginBottom: 8, color: '#2563eb' },
  tip: { fontSize: 15, marginBottom: 4, color: '#374151' },
});
