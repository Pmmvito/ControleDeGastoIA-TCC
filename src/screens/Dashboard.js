import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  useWindowDimensions,
} from 'react-native';
import SummaryCards from '../components/SummaryCards';
import ScanIcon from '../components/icons/ScanIcon';
import PlusIcon from '../components/icons/PlusIcon';
import { styles } from '../styles/styles';
import CategoryPieChart from '../components/CategoryPieChart';

const getMonthKeyFromDate = (value) => {
  if (!value) {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  return `${year}-${month}`;
};

const formatMonthLabel = (key) => {
  if (!key || key === 'all') {
    return 'Todos os meses';
  }

  const [yearStr, monthStr] = key.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);

  if (!year || !month) {
    return key;
  }

  const date = new Date(year, month - 1, 1);
  const label = date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return label.charAt(0).toUpperCase() + label.slice(1);
};

export default function Dashboard({
  expenses,
  navigate,
  onScanReceipt,
  isScanning,
  onRefresh,
  isRefreshing,
  tips,
  onGenerateTips,
  loadingTips,
}) {
  const { width } = useWindowDimensions();
  const isCompact = width < 400;
  const horizontalPadding = Math.max(Math.min(width * 0.07, 32), isCompact ? 12 : 20);
  const chartSize = Math.max(180, Math.min(width - horizontalPadding * 2 - 40, 340));
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [isMonthPickerVisible, setIsMonthPickerVisible] = useState(false);

  const availableMonths = useMemo(() => {
    const monthSet = new Set();

    expenses.forEach((expense) => {
      const key = getMonthKeyFromDate(expense.purchaseDate);
      if (key) {
        monthSet.add(key);
      }
    });

    const sortedKeys = Array.from(monthSet).sort((a, b) => (a > b ? -1 : 1));
    const monthOptions = sortedKeys.map((key) => ({ key, label: formatMonthLabel(key) }));

    return [{ key: 'all', label: 'Todos os meses' }, ...monthOptions];
  }, [expenses]);

  useEffect(() => {
    if (!availableMonths.some((option) => option.key === selectedMonth)) {
      setSelectedMonth(availableMonths[0]?.key ?? 'all');
    }
  }, [availableMonths, selectedMonth]);

  const selectedMonthLabel = useMemo(() => {
    const match = availableMonths.find((option) => option.key === selectedMonth);
    return match ? match.label : formatMonthLabel(selectedMonth);
  }, [availableMonths, selectedMonth]);

  const filteredExpenses = useMemo(() => {
    if (selectedMonth === 'all') {
      return expenses;
    }

    return expenses.filter(
      (expense) => getMonthKeyFromDate(expense.purchaseDate) === selectedMonth,
    );
  }, [expenses, selectedMonth]);

  const { totalSpentThisMonth, categoryData } = useMemo(() => {
    const totalSpent = filteredExpenses.reduce(
      (acc, curr) => acc + (curr.totalAmount || 0),
      0,
    );

    const categories = filteredExpenses
      .flatMap((expense) => expense.items)
      .reduce((acc, item) => {
        const category = item.category || 'Outros';
        acc[category] = (acc[category] || 0) + (item.totalPrice || 0);
        return acc;
      }, {});

    const COLORS = ['#007AFF', '#34C759', '#FF9500', '#FF3B30', '#AF52DE', '#5856D6'];

    const formattedCategoryData = Object.entries(categories).map(([name, value], index) => ({
      key: name,
      amount: value,
      svg: { fill: COLORS[index % COLORS.length] },
    }));

    return { totalSpentThisMonth: totalSpent, categoryData: formattedCategoryData };
  }, [filteredExpenses]);

  const chartCardTitle =
    selectedMonth === 'all'
      ? 'Gastos por categoria (total)'
      : `Gastos por categoria (${selectedMonthLabel})`;
  const historyCardTitle =
    selectedMonth === 'all'
      ? 'Histórico de compras'
      : `Compras em ${selectedMonthLabel}`;

  return (
    <ScrollView
      style={[styles.container, { paddingHorizontal: horizontalPadding }]}
      contentContainerStyle={{ paddingBottom: 24 }}
    >
      <View style={styles.dashHeader}>
        <View>
          <Text style={styles.title}>Dashboard</Text>
          <Text style={styles.subtitle}>Seu resumo de gastos.</Text>
          <TouchableOpacity
            onPress={() => setIsMonthPickerVisible(true)}
            style={styles.filterPill}
            accessibilityRole="button"
            accessibilityLabel="Selecionar mês de referência"
          >
            <View>
              <Text style={styles.filterPillLabel}>Referência</Text>
              <Text style={styles.filterPillValue}>{selectedMonthLabel}</Text>
            </View>
          </TouchableOpacity>
        </View>
        <View
          style={[
            styles.actionsContainer,
            isCompact && styles.actionsContainerCompact,
          ]}
        >
          <TouchableOpacity
            onPress={onScanReceipt}
            disabled={isScanning}
            style={[
              styles.button,
              styles.buttonPrimary,
              isCompact && styles.buttonFull,
            ]}
          >
          {isScanning ? (
            <ActivityIndicator color="#0B1120" size="small" />
          ) : (
            <ScanIcon color="#0B1120" />
          )}
            <Text style={styles.buttonTextPrimary}>
              {isScanning ? 'Analisando' : 'Escanear'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onRefresh}
            disabled={isRefreshing}
            style={[
              styles.button,
              styles.buttonSecondary,
              isCompact && styles.buttonFull,
            ]}
          >
            {isRefreshing ? (
            <ActivityIndicator color="#38BDF8" size="small" />
            ) : (
              <Text style={styles.buttonTextSecondary}>Atualizar</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigate('add')}
            style={[
              styles.button,
              styles.buttonSecondary,
              isCompact && styles.buttonFull,
            ]}
          >
          <PlusIcon color="#E2E8F0" />
            <Text style={styles.buttonTextSecondary}>Adicionar</Text>
          </TouchableOpacity>
        </View>
      </View>

      <SummaryCards
        totalSpentThisMonth={totalSpentThisMonth}
        totalPurchases={filteredExpenses.length}
        periodLabel={selectedMonthLabel}
      />

      <View style={styles.card}>
        <Text style={styles.chartTitle}>{chartCardTitle}</Text>
        {categoryData.length > 0 ? (
          <CategoryPieChart
            data={categoryData}
            size={chartSize}
            backgroundColor="#FFFFFF"
            showLegend
          />
        ) : (
          <Text style={styles.noDataText}>Sem dados para exibir.</Text>
        )}
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.chartTitle}>✨ Análise Inteligente</Text>
          <TouchableOpacity
            onPress={onGenerateTips}
            disabled={loadingTips}
          style={[
            styles.button,
            styles.buttonSmall,
            {
            backgroundColor: 'rgba(56, 189, 248, 0.18)',
            borderColor: 'rgba(56, 189, 248, 0.4)',
            borderWidth: 1,
            },
          ]}
          >
            {loadingTips ? (
            <ActivityIndicator color="#38BDF8" size="small" />
            ) : (
            <Text style={styles.buttonTextSecondary}>Gerar</Text>
            )}
          </TouchableOpacity>
        </View>
        {tips ? (
          <Text style={styles.tipsText}>{tips}</Text>
        ) : (
          <Text style={styles.noDataText}>Clique para gerar dicas.</Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.chartTitle}>{historyCardTitle}</Text>
        {filteredExpenses.length > 0 ? (
          filteredExpenses.map((expense) => (
            <TouchableOpacity
              key={expense.id}
              onPress={() => navigate('detail', expense)}
              style={styles.listItem}
            >
              <View>
                <Text style={styles.listItemTitle}>{expense.supermarketName}</Text>
                <Text style={styles.listItemSubtitle}>
                  {new Date(expense.purchaseDate).toLocaleDateString('pt-BR')}
                </Text>
              </View>
              <Text style={styles.listItemAmount}>
                {(expense.totalAmount || 0).toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                })}
              </Text>
            </TouchableOpacity>
          ))
        ) : (
          <Text style={styles.noDataText}>Sem compras no período selecionado.</Text>
        )}
      </View>

      <Modal
        visible={isMonthPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsMonthPickerVisible(false)}
      >
        <View style={styles.monthPickerOverlay}>
          <View style={styles.monthPickerCard}>
            <Text style={styles.monthPickerTitle}>Selecionar mês</Text>
            <ScrollView style={styles.monthPickerList}>
              {availableMonths.map((option) => {
                const isSelected = option.key === selectedMonth;
                return (
                  <TouchableOpacity
                    key={option.key}
                    style={[
                      styles.monthOption,
                      isSelected && styles.monthOptionSelected,
                    ]}
                    onPress={() => {
                      setSelectedMonth(option.key);
                      setIsMonthPickerVisible(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.monthOptionText,
                        isSelected && styles.monthOptionTextSelected,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <View style={styles.monthPickerActions}>
              <TouchableOpacity
                onPress={() => setIsMonthPickerVisible(false)}
                style={styles.formNeutralButton}
              >
                <Text style={styles.formNeutralButtonText}>Fechar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
