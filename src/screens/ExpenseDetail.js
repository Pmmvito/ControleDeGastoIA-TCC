import React from 'react';
import { Modal, View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ChevronLeftIcon from '../components/icons/ChevronLeftIcon';
import SparklesIcon from '../components/icons/SparklesIcon';
import { styles } from '../styles/styles';

export default function ExpenseDetail({ expense, onBack, onDelete, onEdit, onGenerateMealPlan }) {
  if (!expense) {
    return null;
  }

  return (
    <Modal visible animationType="slide">
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <ChevronLeftIcon />
            <Text style={styles.modalButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
        <ScrollView style={styles.container}>
          <View style={styles.detailHeader}>
            <View>
              <Text style={styles.detailTitle}>{expense.supermarketName}</Text>
              <Text style={styles.subtitle}>
                {new Date(expense.purchaseDate).toLocaleDateString('pt-BR')}
              </Text>
            </View>
            <Text style={styles.detailTotal}>
              {(expense.totalAmount || 0).toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              })}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => onGenerateMealPlan(expense.items)}
            style={[styles.button, styles.buttonGradient]}
          >
            <SparklesIcon />
            <Text style={styles.buttonTextPrimary}>Criar plano de refeições</Text>
          </TouchableOpacity>

          <View style={styles.itemsContainer}>
            {expense.items.map((item, index) => (
              <View key={index} style={styles.listItem}>
                <View>
                  <Text style={styles.listItemTitle}>{item.name}</Text>
                  <Text style={styles.listItemSubtitle}>
                    {item.quantity} x
                    {(item.unitPrice || 0).toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    })}
                  </Text>
                </View>
                <Text style={styles.listItemAmount}>
                  {(item.totalPrice || 0).toLocaleString('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  })}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.detailActions}>
            <TouchableOpacity
              onPress={() => onEdit(expense)}
              style={[styles.button, styles.buttonSecondary]}
            >
              <Text style={styles.buttonTextSecondary}>Editar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onDelete(expense.id)}
              style={[styles.button, { backgroundColor: '#FF3B30' }]}
            >
              <Text style={styles.buttonTextPrimary}>Deletar</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
