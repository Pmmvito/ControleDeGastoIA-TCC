import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { styles } from '../styles/styles';

const parseNumber = (value, fallback = 0) => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : fallback;
  }

  if (typeof value !== 'string') {
    return fallback;
  }

  const normalized = value.trim().replace(',', '.');
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const roundCurrency = (value) => Math.round((Number(value) || 0) * 100) / 100;

const getItemTotal = (item) => {
  const total = parseNumber(item?.totalPrice, Number.NaN);
  if (Number.isFinite(total)) {
    return total;
  }

  const quantity = parseNumber(item?.quantity);
  const unitPrice = parseNumber(item?.unitPrice);
  return quantity * unitPrice;
};

const computeAutoTotal = (items, discount) => {
  const subtotal = items.reduce((sum, item) => sum + getItemTotal(item), 0);
  const discountValue = Math.max(parseNumber(discount), 0);
  return roundCurrency(Math.max(subtotal - discountValue, 0));
};

const totalsAreClose = (a, b, tolerance = 0.01) => Math.abs((a || 0) - (b || 0)) < tolerance;

const formatCurrency = (value) =>
  roundCurrency(parseNumber(value)).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

const buildExpenseState = (data) => ({
  id: data?.id || null,
  supermarketName: data?.supermarketName || '',
  purchaseDate: data?.purchaseDate || new Date().toISOString().split('T')[0],
  discountAmount: Math.max(parseNumber(data?.discountAmount), 0),
  items: Array.isArray(data?.items) ? data.items : [],
  totalAmount: (() => {
    const itemsArray = Array.isArray(data?.items) ? data.items : [];
    const discount = Math.max(parseNumber(data?.discountAmount), 0);
    const candidate = parseNumber(data?.totalAmount, Number.NaN);
    if (Number.isFinite(candidate) && candidate >= 0) {
      return roundCurrency(candidate);
    }
    return computeAutoTotal(itemsArray, discount);
  })(),
});

export default function ExpenseForm({ initialData, onSave, onCancel }) {
  const [expense, setExpense] = useState(buildExpenseState(initialData));
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setExpense(buildExpenseState(initialData));
  }, [initialData]);

  const itemsSubtotal = expense.items.reduce((sum, item) => sum + getItemTotal(item), 0);
  const autoTotal = computeAutoTotal(expense.items, expense.discountAmount);
  const manualTotalOverride = !totalsAreClose(expense.totalAmount, autoTotal);

  const updateItem = (index, field, rawValue) => {
    setExpense((prev) => {
      const newItems = prev.items.map((item, idx) => {
        if (idx !== index) {
          return item;
        }

        if (field === 'name') {
          return { ...item, name: rawValue };
        }

        if (field === 'quantity') {
          const quantity = Math.max(parseNumber(rawValue), 0);
          const unitPrice = Math.max(parseNumber(item.unitPrice), 0);
          return {
            ...item,
            quantity,
            totalPrice: roundCurrency(quantity * unitPrice),
          };
        }

        if (field === 'unitPrice') {
          const unitPrice = Math.max(parseNumber(rawValue), 0);
          const quantity = Math.max(parseNumber(item.quantity), 0);
          return {
            ...item,
            unitPrice,
            totalPrice: roundCurrency(quantity * unitPrice),
          };
        }

        return { ...item, [field]: rawValue };
      });

      const autoBefore = computeAutoTotal(prev.items, prev.discountAmount);
      const autoAfter = computeAutoTotal(newItems, prev.discountAmount);
      const hasManualOverride = !totalsAreClose(prev.totalAmount, autoBefore);

      return {
        ...prev,
        items: newItems,
        totalAmount: hasManualOverride ? prev.totalAmount : autoAfter,
      };
    });
  };

  const addItem = () =>
    setExpense((prev) => {
      const newItems = [
        ...prev.items,
        { name: '', quantity: 1, unitPrice: 0, totalPrice: 0, category: 'Outros' },
      ];

      const autoBefore = computeAutoTotal(prev.items, prev.discountAmount);
      const autoAfter = computeAutoTotal(newItems, prev.discountAmount);
      const hasManualOverride = !totalsAreClose(prev.totalAmount, autoBefore);

      return {
        ...prev,
        items: newItems,
        totalAmount: hasManualOverride ? prev.totalAmount : autoAfter,
      };
    });

  const removeItem = (index) =>
    setExpense((prev) => {
      const newItems = prev.items.filter((_, i) => i !== index);
      const autoBefore = computeAutoTotal(prev.items, prev.discountAmount);
      const autoAfter = computeAutoTotal(newItems, prev.discountAmount);
      const hasManualOverride = !totalsAreClose(prev.totalAmount, autoBefore);

      return {
        ...prev,
        items: newItems,
        totalAmount: hasManualOverride ? prev.totalAmount : autoAfter,
      };
    });

  const handleDiscountChange = (text) => {
    setExpense((prev) => {
      const newDiscount = roundCurrency(Math.max(parseNumber(text), 0));
      const autoBefore = computeAutoTotal(prev.items, prev.discountAmount);
      const autoAfter = computeAutoTotal(prev.items, newDiscount);
      const hasManualOverride = !totalsAreClose(prev.totalAmount, autoBefore);

      return {
        ...prev,
        discountAmount: newDiscount,
        totalAmount: hasManualOverride ? prev.totalAmount : autoAfter,
      };
    });
  };

  const handleTotalChange = (text) => {
    const newTotal = roundCurrency(Math.max(parseNumber(text), 0));
    setExpense((prev) => ({ ...prev, totalAmount: newTotal }));
  };

  const applyAutoTotal = () => {
    setExpense((prev) => ({
      ...prev,
      totalAmount: computeAutoTotal(prev.items, prev.discountAmount),
    }));
  };

  const handleSave = async () => {
    if (isSaving) {
      return;
    }

    setIsSaving(true);

    try {
      const sanitizedItems = expense.items.map((item) => {
        const quantity = Math.max(parseNumber(item.quantity), 0);
        const unitPrice = Math.max(parseNumber(item.unitPrice), 0);
        return {
          ...item,
          quantity,
          unitPrice,
          totalPrice: roundCurrency(quantity * unitPrice),
        };
      });

      const discountAmount = roundCurrency(Math.max(parseNumber(expense.discountAmount), 0));
      const totalAmount = roundCurrency(Math.max(parseNumber(expense.totalAmount), 0));

      await onSave({
        ...expense,
        discountAmount,
        totalAmount,
        items: sanitizedItems,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible animationType="slide">
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onCancel}>
            <Text style={styles.modalButtonText}>Cancelar</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>
            {expense.id ? 'Editar' : 'Adicionar'} compra
          </Text>
          <TouchableOpacity onPress={handleSave} disabled={isSaving}>
          {isSaving ? (
            <ActivityIndicator size="small" color="#38BDF8" />
          ) : (
            <Text style={styles.modalButtonText}>Salvar</Text>
          )}
          </TouchableOpacity>
        </View>
        <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 20 }}>
          <Text style={styles.label}>Supermercado</Text>
          <TextInput
            style={styles.input}
            value={expense.supermarketName}
            onChangeText={(text) => setExpense((prev) => ({ ...prev, supermarketName: text }))}
          />
          <Text style={styles.label}>Data da compra</Text>
          <TextInput
            style={styles.input}
            value={expense.purchaseDate}
            onChangeText={(text) => setExpense((prev) => ({ ...prev, purchaseDate: text }))}
          />
          <Text style={styles.label}>Desconto aplicado</Text>
          <TextInput
            style={styles.input}
            value={String(expense.discountAmount ?? 0)}
            keyboardType="decimal-pad"
            onChangeText={handleDiscountChange}
          />
          <Text style={styles.label}>Total da compra</Text>
          <TextInput
            style={styles.input}
            value={String(expense.totalAmount ?? 0)}
            keyboardType="decimal-pad"
            onChangeText={handleTotalChange}
          />
          <View style={styles.summaryInfoCard}>
            <View style={styles.summaryInfoRow}>
              <Text style={styles.summaryInfoLabel}>Subtotal dos itens</Text>
              <Text style={styles.summaryInfoValue}>{formatCurrency(itemsSubtotal)}</Text>
            </View>
            <View style={styles.summaryInfoRow}>
              <Text style={styles.summaryInfoLabel}>Descontos</Text>
              <Text style={styles.summaryInfoValue}>- {formatCurrency(expense.discountAmount)}</Text>
            </View>
            <View style={styles.summaryInfoRow}>
              <Text style={styles.summaryInfoLabel}>Total sugerido</Text>
              <Text style={styles.summaryInfoValue}>{formatCurrency(autoTotal)}</Text>
            </View>
            {manualTotalOverride && (
              <Text style={styles.summaryInfoWarning}>
                O total informado está diferente do sugerido. Use o botão abaixo para sincronizar, se desejar.
              </Text>
            )}
            <TouchableOpacity
              style={[styles.formNeutralButton, { marginTop: 8 }]}
              onPress={applyAutoTotal}
              accessibilityRole="button"
            >
              <Text style={styles.formNeutralButtonText}>Usar valor sugerido</Text>
            </TouchableOpacity>
          </View>
          <Text
            style={[
              styles.label,
              { marginTop: 16, borderTopWidth: 1, borderColor: '#E5E5EA', paddingTop: 16 },
            ]}
          >
            Itens
          </Text>
          {expense.items.map((item, index) => (
            <View key={index} style={styles.itemEditor}>
              <TextInput
                placeholder="Nome do item"
                style={[styles.input, { flex: 3 }]}
                value={item.name}
                onChangeText={(text) => updateItem(index, 'name', text)}
              />
              <TextInput
                placeholder="Qtd"
                keyboardType="numeric"
                style={[styles.input, { flex: 1 }]}
                value={String(item.quantity)}
                onChangeText={(text) => updateItem(index, 'quantity', parseFloat(text) || 0)}
              />
              <TextInput
                placeholder="Preço"
                keyboardType="numeric"
                style={[styles.input, { flex: 1.5 }]}
                value={String(item.unitPrice)}
                onChangeText={(text) => updateItem(index, 'unitPrice', parseFloat(text) || 0)}
              />
              <TouchableOpacity onPress={() => removeItem(index)}>
                <Text style={{ color: 'red' }}>X</Text>
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity onPress={addItem} style={styles.addItemButton}>
            <Text style={styles.modalButtonText}>+ Adicionar Item</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
