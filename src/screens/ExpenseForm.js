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

const buildExpenseState = (data) => ({
  id: data?.id || null,
  supermarketName: data?.supermarketName || '',
  purchaseDate: data?.purchaseDate || new Date().toISOString().split('T')[0],
  items: Array.isArray(data?.items) ? data.items : [],
});

export default function ExpenseForm({ initialData, onSave, onCancel }) {
  const [expense, setExpense] = useState(buildExpenseState(initialData));
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setExpense(buildExpenseState(initialData));
  }, [initialData]);

  const updateItem = (index, field, value) => {
    const newItems = [...expense.items];
    newItems[index][field] = value;
    if (field === 'quantity' || field === 'unitPrice') {
      newItems[index].totalPrice = (newItems[index].quantity || 0) * (newItems[index].unitPrice || 0);
    }
    setExpense((prev) => ({ ...prev, items: newItems }));
  };

  const addItem = () =>
    setExpense((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { name: '', quantity: 1, unitPrice: 0, totalPrice: 0, category: 'Outros' },
      ],
    }));

  const removeItem = (index) =>
    setExpense((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));

  const handleSave = async () => {
    if (isSaving) {
      return;
    }

    setIsSaving(true);

    try {
      await onSave({
        ...expense,
        totalAmount: expense.items.reduce((sum, item) => sum + (item.totalPrice || 0), 0),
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
              <ActivityIndicator size="small" color="#007AFF" />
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
