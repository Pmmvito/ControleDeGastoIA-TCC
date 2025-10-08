import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, ActivityIndicator, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { callGeminiApi } from '../utils/geminiApi';

export default function ReceiptScanner({ onExtracted }) {
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const pickImage = async () => {
    setError('');
    // Solicita permissão para usar a câmera
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      setError('Permissão da câmera negada.');
      return;
    }
    let result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 1,
      base64: true,
    });
    if (!result.canceled && result.assets && result.assets[0].base64) {
      setImage(result.assets[0]);
      setError('');
    }
  };

  const analyzeReceipt = async () => {
    if (!image) return;
    setLoading(true);
    setError('');
    const base64Data = image.base64;
     const prompt = `Analise a imagem deste recibo de supermercado e extraia as informações em um objeto JSON válido. O JSON deve ter as chaves: "supermarketName" (string), "purchaseDate" (string no formato YYYY-MM-DD), "items" (array de objetos com "name", "quantity" (number), "unitPrice" (number), "totalPrice" (number)), "discountAmount" (number com os descontos aplicados) e "totalAmount" (number com o valor final pago). Se não conseguir determinar um valor, use null. Limpe o texto de quaisquer caracteres estranhos como \\n ou \\. O resultado deve ser apenas o JSON.`;
    const payload = {
      contents: [{
        parts: [
          { text: prompt },
          { inlineData: { mimeType: image.type || 'image/jpeg', data: base64Data } }
        ]
      }]
    };
    try {
      // Usa a chave padrão do geminiApi.js se não passar nenhuma
      const text = await callGeminiApi(payload);
      const jsonString = text.replace(/^```json\s*|```\s*$/g, '');
      const parsedData = JSON.parse(jsonString);
      onExtracted(parsedData);
    } catch (err) {
      setError('Falha ao processar a nota. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.button} onPress={pickImage}>
        <Text style={styles.buttonText}>Tirar Foto da Nota</Text>
      </TouchableOpacity>
      {image && (
        <Image source={{ uri: image.uri }} style={styles.image} resizeMode="contain" />
      )}
      {image && (
        <TouchableOpacity style={styles.button} onPress={analyzeReceipt} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Analisar Nota com IA</Text>}
        </TouchableOpacity>
      )}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

import { Dimensions } from 'react-native';
const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: { alignItems: 'center', marginVertical: 16, width: '100%' },
  button: { backgroundColor: '#2563eb', borderRadius: 8, padding: 16, alignItems: 'center', marginVertical: 12, minWidth: 180, maxWidth: 400, width: '80%' },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  image: { width: width > 400 ? 350 : width * 0.9, height: width > 400 ? 220 : width * 0.5, marginVertical: 16, borderRadius: 8, backgroundColor: '#fff', maxWidth: 400 },
  error: { color: 'red', marginVertical: 8, textAlign: 'center', maxWidth: 400 },
});
