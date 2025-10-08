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

  const formatCurrency = (value) =>
    Number(value || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });

  const getItemTotal = (item) => {
    const total = Number(item?.totalPrice);
    if (Number.isFinite(total)) {
      return total;
    }
    const quantity = Number(item?.quantity) || 0;
    const unitPrice = Number(item?.unitPrice) || 0;
    return quantity * unitPrice;
  };

  const items = Array.isArray(expense.items) ? expense.items : [];
  const itemsSubtotal = items.reduce((sum, item) => sum + getItemTotal(item), 0);
  const discountAmount = Math.max(Number(expense.discountAmount) || 0, 0);
  const totalAmount = Math.max(
    Number.isFinite(Number(expense.totalAmount))
      ? Number(expense.totalAmount)
      : itemsSubtotal - discountAmount,
    0,
  );

  return (
    <Modal visible animationType="slide">
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <ChevronLeftIcon color="#38BDF8" />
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
            <Text style={styles.detailTotal}>{formatCurrency(totalAmount)}</Text>
          </View>

          <TouchableOpacity
            onPress={() => onGenerateMealPlan(items)}
            style={[styles.button, styles.buttonGradient]}
          >
            <SparklesIcon color="#0B1120" />
            <Text style={styles.buttonTextPrimary}>Criar plano de refeições</Text>
          </TouchableOpacity>

          <View style={styles.itemsContainer}>
            {items.map((item, index) => (
              <View key={index} style={styles.listItem}>
                <View>
                  <Text style={styles.listItemTitle}>{item.name}</Text>
                  <Text style={styles.listItemSubtitle}>
                    {`${item.quantity} x ${formatCurrency(item.unitPrice)}`}
                  </Text>
                </View>
                <Text style={styles.listItemAmount}>{formatCurrency(getItemTotal(item))}</Text>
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
              style={[
                styles.button,
                {
                  backgroundColor: 'rgba(248, 113, 113, 0.16)',
                  borderColor: 'rgba(248, 113, 113, 0.5)',
                  borderWidth: 1,
                },
              ]}
            >
              <Text style={styles.formDangerButtonText}>Deletar</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.summaryInfoCard, { marginTop: 12 }]}>
            <View style={styles.summaryInfoRow}>
              <Text style={styles.summaryInfoLabel}>Subtotal</Text>
              <Text style={styles.summaryInfoValue}>{formatCurrency(itemsSubtotal)}</Text>
            </View>
            {discountAmount > 0 && (
              <View style={styles.summaryInfoRow}>
                <Text style={styles.summaryInfoLabel}>Desconto</Text>
                <Text style={styles.summaryInfoValue}>- {formatCurrency(discountAmount)}</Text>
              </View>
            )}
            <View style={[styles.summaryInfoRow, styles.summaryInfoTotalRow]}>
              <Text style={styles.summaryInfoTotalLabel}>Total</Text>
              <Text style={styles.summaryInfoTotalValue}>{formatCurrency(totalAmount)}</Text>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
