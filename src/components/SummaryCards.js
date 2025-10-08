import React from 'react';
import { View, Text, useWindowDimensions } from 'react-native';
import { styles } from '../styles/styles';

export default function SummaryCards({ totalSpentThisMonth, totalPurchases, periodLabel }) {
  const { width } = useWindowDimensions();
  const isCompact = width < 420;
  const containerStyle = [styles.summaryCardsContainer];
  const primaryCardStyle = [styles.card, isCompact ? styles.summaryCardFull : styles.summaryCard];
  const secondaryCardStyle = [styles.card, isCompact ? styles.summaryCardFull : styles.summaryCard];
  const spentTitle = periodLabel === 'Todos os meses' ? 'Gasto total' : `Gasto em ${periodLabel}`;
  const purchasesTitle =
    periodLabel === 'Todos os meses' ? 'Compras registradas' : `Compras em ${periodLabel}`;

  return (
    <View style={containerStyle}>
      <View style={primaryCardStyle}>
        <Text style={styles.cardTitle}>{spentTitle}</Text>
        <Text style={styles.cardValuePrimary}>{totalSpentThisMonth.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</Text>
      </View>
      <View style={secondaryCardStyle}>
        <Text style={styles.cardTitle}>{purchasesTitle}</Text>
        <Text style={styles.cardValueSecondary}>{totalPurchases}</Text>
      </View>
    </View>
  );
}

