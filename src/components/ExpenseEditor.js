import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';

export default function ExpenseEditor({ data, onChange }) {
  const [expense, setExpense] = useState({
    supermarketName: '',
    purchaseDate: '',
    items: [],
    totalAmount: 0,
    ...data
  });

  useEffect(() => {
    // Recalcula o total sempre que os itens mudam
    const total = expense.items.reduce((sum, item) => sum + (parseFloat(item.totalPrice) || 0), 0);
    setExpense(prev => ({ ...prev, totalAmount: total }));
    onChange && onChange({ ...expense, totalAmount: total });
    // eslint-disable-next-line
  }, [expense.items]);

  const handleItemChange = (index, field, value) => {
    const newItems = [...expense.items];
    newItems[index][field] = value;
    if (field === 'quantity' || field === 'unitPrice') {
      newItems[index].totalPrice = (parseFloat(newItems[index].quantity) || 0) * (parseFloat(newItems[index].unitPrice) || 0);
    }
    setExpense({ ...expense, items: newItems });
  };

  const addItem = () => {
    setExpense({
      ...expense,
      items: [...expense.items, { name: '', quantity: 1, unitPrice: 0, totalPrice: 0, category: 'Outros' }]
    });
  };

  const removeItem = (index) => {
    setExpense({ ...expense, items: expense.items.filter((_, i) => i !== index) });
  };

  return (
    <ScrollView style={styles.box}>
      <Text style={styles.title}>Editar Despesa</Text>
      <Text style={styles.label}>Supermercado:</Text>
      <TextInput style={styles.input} value={expense.supermarketName} onChangeText={v => setExpense({ ...expense, supermarketName: v })} />
      <Text style={styles.label}>Data da Compra:</Text>
      <TextInput style={styles.input} value={expense.purchaseDate} onChangeText={v => setExpense({ ...expense, purchaseDate: v })} />
      <Text style={styles.label}>Itens:</Text>
      {expense.items.map((item, idx) => (
        <View key={idx} style={styles.itemBox}>
          <TextInput style={styles.input} value={item.name || ''} placeholder="Nome" onChangeText={v => handleItemChange(idx, 'name', v)} />
          <TextInput style={styles.input} value={String(item.quantity || '')} placeholder="Qtd" keyboardType="numeric" onChangeText={v => handleItemChange(idx, 'quantity', v)} />
          <TextInput style={styles.input} value={String(item.unitPrice || '')} placeholder="Preço Unit." keyboardType="numeric" onChangeText={v => handleItemChange(idx, 'unitPrice', v)} />
          <TextInput style={styles.input} value={item.category || ''} placeholder="Categoria" onChangeText={v => handleItemChange(idx, 'category', v)} />
          <Text style={styles.itemTotal}>Total: R$ {(item.totalPrice || 0).toFixed(2)}</Text>
          <TouchableOpacity onPress={() => removeItem(idx)} style={styles.removeBtn}><Text style={{color:'#fff'}}>Remover</Text></TouchableOpacity>
        </View>
      ))}
      <TouchableOpacity onPress={addItem} style={styles.addBtn}><Text style={{color:'#2563eb'}}>+ Adicionar Item</Text></TouchableOpacity>
      <Text style={styles.total}>Total da Compra: R$ {expense.totalAmount.toFixed(2)}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginVertical: 16, maxHeight: 400 },
  title: { fontWeight: 'bold', fontSize: 16, marginBottom: 8, color: '#2563eb' },
  label: { fontWeight: 'bold', marginTop: 12, marginBottom: 4, color: '#374151' },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 6, padding: 8, marginBottom: 6, backgroundColor: '#f9fafb' },
  itemBox: { backgroundColor: '#f3f4f6', borderRadius: 8, padding: 8, marginBottom: 8 },
  itemTotal: { fontWeight: 'bold', color: '#2563eb', marginTop: 4 },
  addBtn: { alignItems: 'center', marginVertical: 8 },
  removeBtn: { backgroundColor: '#ef4444', borderRadius: 6, padding: 6, alignItems: 'center', marginTop: 4 },
  total: { fontSize: 18, fontWeight: 'bold', color: '#059669', marginVertical: 8, textAlign: 'right' },
});
