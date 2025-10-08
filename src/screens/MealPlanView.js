import React from 'react';
import { Modal, View, Text, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ChevronLeftIcon from '../components/icons/ChevronLeftIcon';
import { styles } from '../styles/styles';

export default function MealPlanView({ mealPlan, loading, onBack }) {
  return (
    <Modal visible animationType="slide">
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <ChevronLeftIcon color="#38BDF8" />
            <Text style={styles.modalButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
        <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 20 }}>
          {loading ? (
            <ActivityIndicator size="large" color="#38BDF8" />
          ) : (
            <Text style={styles.mealPlanText}>
              {mealPlan
                .replace(/# (.*)/g, '$1\n\n')
                .replace(/## (.*)/g, '$1\n')
                .replace(/### (.*)/g, '$1\n')}
            </Text>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
