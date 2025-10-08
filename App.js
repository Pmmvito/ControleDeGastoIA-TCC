import 'react-native-get-random-values';
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ActivityIndicator, Alert, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { v4 as uuidv4 } from 'uuid';
import { DEFAULT_CATEGORIES, DEFAULT_SUPERMARKETS } from './src/config/appConfig';

import Header from './src/components/Header';
import Dashboard from './src/screens/Dashboard';
import ExpenseForm from './src/screens/ExpenseForm';
import ExpenseDetail from './src/screens/ExpenseDetail';
import MealPlanView from './src/screens/MealPlanView';
import SettingsScreen from './src/screens/SettingsScreen';
import { styles } from './src/styles/styles';
import { callGemini, sanitizeGeminiJson } from './src/utils/geminiApi';

const STORAGE_KEY = '@sg_expenses_v1';
const CONFIG_STORAGE_KEY = '@sg_settings_v1';

const ABBREVIATION_MAP = {
	choc: 'Chocolate',
	achoc: 'Achocolatado',
	refri: 'Refrigerante',
	hort: 'Hortaliças',
	verd: 'Verduras',
	frut: 'Frutas',
	bol: 'Bolo',
	bisco: 'Biscoito',
	'bisc.': 'Biscoito',
	queij: 'Queijo',
	marg: 'Margarina',
	carn: 'Carne',
	ling: 'Linguiça',
	pres: 'Presunto',
	cong: 'Congelado',
	limp: 'Limpeza',
	hig: 'Higiene',
	sab: 'Sabonete',
	perf: 'Perfume',
};

const TITLES = {
	dashboard: 'Supermarket Sense',
	detail: 'Detalhes da Compra',
	add: 'Editar Compra',
	edit: 'Editar Compra',
	mealPlan: 'Plano de Refeições',
	settings: 'Configurações',
};

export default function App() {
	const [view, setView] = useState('dashboard');
	const [expenses, setExpenses] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [currentExpense, setCurrentExpense] = useState(null);
	const [isScanning, setIsScanning] = useState(false);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [scanStatus, setScanStatus] = useState('');
	const [tips, setTips] = useState('');
	const [loadingTips, setLoadingTips] = useState(false);
	const [mealPlan, setMealPlan] = useState('');
	const [loadingMealPlan, setLoadingMealPlan] = useState(false);
		const [categories, setCategories] = useState(() => [...DEFAULT_CATEGORIES]);
		const [supermarkets, setSupermarkets] = useState(() =>
			DEFAULT_SUPERMARKETS.map((market) => ({
				...market,
				aliases: [...(market.aliases || [])],
			})),
		);

		const normalizeWithDictionary = useCallback((name = '') => {
			let normalized = name;
			Object.entries(ABBREVIATION_MAP).forEach(([abbr, full]) => {
				const regex = new RegExp(`(^|\\b)${abbr}(\\.|\\b)`, 'gi');
				normalized = normalized.replace(regex, (_, prefix, suffix) => {
					const leading = prefix || '';
					const trailing = suffix === '.' ? '' : suffix || '';
					return `${leading}${full}${trailing}`;
				});
			});
			return normalized.replace(/\s+/g, ' ').trim();
		}, []);

		const enhanceReceiptItems = useCallback(
			async (items) => {
				if (!Array.isArray(items) || items.length === 0) {
					return items;
				}

				const applyLocalFallback = (targetItems) =>
					targetItems.map((item) => {
						if (!item) {
							return item;
						}

						const quantity = Number(item.quantity) || 0;
						const unitPrice = Number(item.unitPrice) || 0;
						const totalPrice =
							Number(item.totalPrice) || Number((quantity * unitPrice).toFixed(2));

						return {
							...item,
							name: normalizeWithDictionary(item.name || ''),
							quantity,
							unitPrice,
							totalPrice,
						};
					});

				const locallyNormalized = applyLocalFallback(items);

						try {
							const prompt = `Você é um especialista em notas fiscais. Receberá um array JSON de itens de supermercado com possíveis abreviações (ex.: "choc", "refri"). Expanda todas as abreviações para nomes completos em português, mantendo as demais propriedades. Preserve "quantity", "unitPrice", "totalPrice" e insira valores numéricos. Retorne apenas o array JSON resultante. Itens: ${JSON.stringify(
								locallyNormalized,
							)}`;

							const responseText = await callGemini({
								contents: [
									{
										parts: [{ text: prompt }],
									},
								],
							});

					const parsedItems = JSON.parse(sanitizeGeminiJson(responseText));
					return applyLocalFallback(parsedItems);
				} catch (error) {
					return locallyNormalized;
				}
			},
			[callGemini, normalizeWithDictionary],
		);

			const normalizeSupermarketName = useCallback(
				async (rawName) => {
					const cleaned = (rawName || '').toString().trim();
					if (!cleaned) {
						return null;
					}

					const normalize = (value) =>
						value
							.toString()
							.toLowerCase()
							.normalize('NFD')
							.replace(/[^a-z0-9\s]/g, '')
							.trim();

					const normalizedInput = normalize(cleaned);

					for (const market of supermarkets) {
						const candidates = [market.name, ...(market.aliases || [])];
						for (const alias of candidates) {
							const normalizedAlias = normalize(alias);
							if (
								normalizedAlias &&
								(normalizedInput === normalizedAlias || normalizedInput.includes(normalizedAlias) || normalizedAlias.includes(normalizedInput))
							) {
								return market.name;
							}
						}
					}

					try {
						const prompt = `Você receberá um nome possivelmente abreviado de supermercado e uma lista de nomes válidos. Retorne exatamente um dos nomes válidos que melhor corresponde, ou "Desconhecido" se não houver correspondência. Nome informado: "${cleaned}". Nomes válidos: ${supermarkets
							.map((market) => market.name)
							.join(', ')}.`;

								const responseText = await callGemini({
									contents: [{ parts: [{ text: prompt }] }],
								});

								const suggestionRaw = sanitizeGeminiJson(responseText)
									.replace(/"/g, '')
									.split(/\r?\n/)[0]
									.trim();

								const suggestion = suggestionRaw.includes(':')
									? suggestionRaw.split(':').pop().trim()
									: suggestionRaw;

								if (suggestion && suggestion.toLowerCase() !== 'desconhecido') {
									return suggestion;
						}
					} catch (error) {
						// Ignora e retorna o valor limpo
					}

					return cleaned;
				},
				[callGemini, supermarkets],
			);

	useEffect(() => {
		const loadInitialData = async () => {
			try {
				const [storedExpenses, storedConfig] = await Promise.all([
					AsyncStorage.getItem(STORAGE_KEY),
					AsyncStorage.getItem(CONFIG_STORAGE_KEY),
				]);

				if (storedExpenses) {
					setExpenses(JSON.parse(storedExpenses));
				}

				if (storedConfig) {
					const parsedConfig = JSON.parse(storedConfig);
					if (Array.isArray(parsedConfig?.categories)) {
						setCategories(
							Array.from(
								new Set(
									parsedConfig.categories
										.map((item) => (item || '').toString().trim())
										.filter(Boolean),
								),
							),
						);
					}

					if (Array.isArray(parsedConfig?.supermarkets)) {
						setSupermarkets(
							parsedConfig.supermarkets
								.map((market) => {
									const name = (market?.name || '').toString().trim();
									const aliases = Array.from(
										new Set(
											(market?.aliases || [])
												.map((alias) => (alias || '').toString().trim())
												.filter(Boolean),
										),
									);

									return {
										name,
										aliases,
									};
								})
								.filter((market) => market.name.length > 0),
						);
					}
				}
			} catch (err) {
				setError('Não foi possível carregar os dados salvos.');
			} finally {
				setLoading(false);
			}
		};

		loadInitialData();
	}, []);

	useEffect(() => {
		if (loading) {
			return;
		}

		AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(expenses)).catch(() => {
			setError('Não foi possível salvar as despesas localmente.');
		});
	}, [expenses, loading]);

		useEffect(() => {
			if (loading) {
				return;
			}

			AsyncStorage.setItem(
				CONFIG_STORAGE_KEY,
				JSON.stringify({
					categories,
					supermarkets,
				}),
			).catch(() => {
				setError('Não foi possível salvar as configurações.');
			});
		}, [categories, supermarkets, loading]);

		const sanitizeCategoryList = useCallback((list) => {
			const base = Array.isArray(list) ? list : [];
			const cleaned = [
				...new Set(
					base
						.map((item) => (item || '').toString().trim())
						.filter(Boolean),
					),
			];
			return cleaned.sort((a, b) => a.localeCompare(b, 'pt-BR'));
		}, []);

		const sanitizeSupermarketList = useCallback((list) => {
			const base = Array.isArray(list) ? list : [];
			const cleaned = base
				.map((market) => ({
					name: (market?.name || '').toString().trim(),
					aliases: [
						...new Set(
							(market?.aliases || [])
								.map((alias) => (alias || '').toString().trim())
								.filter(Boolean),
						),
					],
				}))
				.filter((market) => market.name.length > 0);
			return cleaned.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
		}, []);

		const handleConfigSave = useCallback(
			(nextConfig) => {
				const cleanedCategories = sanitizeCategoryList(nextConfig?.categories);
				const cleanedSupermarkets = sanitizeSupermarketList(nextConfig?.supermarkets);

				setCategories(cleanedCategories);
				setSupermarkets(cleanedSupermarkets);
				setError('');
				setView('dashboard');
			},
			[sanitizeCategoryList, sanitizeSupermarketList],
		);

		const handleConfigReset = useCallback(() => {
			setCategories([...DEFAULT_CATEGORIES]);
			setSupermarkets(
				DEFAULT_SUPERMARKETS.map((market) => ({
					...market,
					aliases: [...(market.aliases || [])],
				})),
			);
			setError('');
		}, []);

		const handleOpenSettings = useCallback(() => {
			setView('settings');
			setError('');
		}, []);

		const logPermissionStatus = useCallback((stage, permission) => {
			console.log('[CameraPermission]', stage, {
				status: permission?.status,
				granted: permission?.granted,
				canAskAgain: permission?.canAskAgain,
			});
		}, []);

		const handleScanReceipt = useCallback(async () => {
			setIsScanning(true);
			setError('');
			setScanStatus('Abrindo a câmera para capturar o recibo...');

			try {
				const permission = await ImagePicker.requestCameraPermissionsAsync();
				logPermissionStatus('request', permission);
				const granted = permission?.granted || permission?.status === 'granted';
				const canAskAgain = permission?.canAskAgain ?? true;

				if (!granted) {
					setError('Permissão da câmera negada. Ative o acesso à câmera para escanear recibos.');
					setScanStatus('');
					if (canAskAgain) {
						Alert.alert(
							'Permissão necessária',
							'É preciso aceitar o acesso à câmera para continuar.',
						);
					} else {
						Alert.alert(
							'Permissão necessária',
							'Para usar o escaneamento é preciso liberar o acesso à câmera nas configurações do dispositivo.',
							[
								{ text: 'Cancelar', style: 'cancel' },
								{ text: 'Abrir ajustes', onPress: () => Linking.openSettings?.() },
							],
						);
					}
					return;
				}

				const capturedImages = [];
				let captureMore = true;

				while (captureMore) {
					let result;
					try {
						setScanStatus(
							capturedImages.length === 0
								? 'Capturando a primeira foto do recibo...'
								: 'Capturando outra página do recibo...'
						);
						result = await ImagePicker.launchCameraAsync({
							mediaTypes: ImagePicker.MediaTypeOptions.Images,
							base64: true,
							quality: 0.6,
						});
					} catch (cameraError) {
						console.error('launchCameraAsync failed', cameraError);
						setError('Não foi possível abrir a câmera. Verifique as permissões e tente novamente.');
						setScanStatus('');
						break;
					}

					if (!result || result.canceled) {
						setScanStatus('');
						break;
					}

					const asset = result.assets?.[0];
					if (!asset?.base64) {
						setError('Não foi possível obter a imagem do recibo.');
						break;
					}

					capturedImages.push({
						mimeType: asset.mimeType || (asset.type === 'video' ? 'video/mp4' : 'image/jpeg'),
						data: asset.base64,
					});

					captureMore = await new Promise((resolve) => {
						Alert.alert(
							'Adicionar outra foto?',
							'Quer capturar mais uma parte do cupom fiscal?',
							[
								{ text: 'Não', style: 'cancel', onPress: () => resolve(false) },
								{ text: 'Sim', onPress: () => resolve(true) },
							],
							{ cancelable: true, onDismiss: () => resolve(false) },
						);
					});
				}

				if (capturedImages.length === 0) {
					setScanStatus('');
					return;
				}

				setScanStatus('Processando as imagens com IA. Isso pode levar alguns segundos...');

				const promptText =
					'Analise estas imagens do mesmo recibo de supermercado (podem ser várias páginas) e extraia as informações completas em um único objeto JSON válido. O JSON deve ter as chaves: "supermarketName", "purchaseDate" (YYYY-MM-DD), "items" (array de objetos com "name", "quantity", "unitPrice", "totalPrice"), "discountAmount" (valor total de descontos aplicados) e "totalAmount" (valor final pago após descontos). Se não conseguir determinar um valor, use null. O resultado deve ser apenas o JSON.';

				const payload = {
					contents: [
						{
							parts: [{ text: promptText }, ...capturedImages.map((image) => ({ inlineData: image }))],
						},
					],
				};

				const responseText = await callGemini(payload);
				const parsedData = JSON.parse(sanitizeGeminiJson(responseText));

				if (Array.isArray(parsedData.items) && parsedData.items.length > 0) {
					parsedData.items = await enhanceReceiptItems(parsedData.items);
				}

				if (Array.isArray(parsedData.items) && parsedData.items.length > 0) {
					const categorizationPrompt = `Dada esta lista de itens, adicione uma chave 'category' a cada item usando apenas estas categorias disponíveis: ${JSON.stringify(
						categories,
					)}. Responda apenas com o array JSON atualizado. Itens: ${JSON.stringify(
						parsedData.items,
					)}`;

					const categorizedItemsText = await callGemini({
						contents: [{ parts: [{ text: categorizationPrompt }] }],
					});

					parsedData.items = JSON.parse(sanitizeGeminiJson(categorizedItemsText));
				}

				const normalizedStore = await normalizeSupermarketName(parsedData.supermarketName || '');
				const finalItems = Array.isArray(parsedData.items) ? parsedData.items : [];
				const discountAmountRaw = Math.max(Number(parsedData.discountAmount) || 0, 0);
				const discountAmount = Math.round(discountAmountRaw * 100) / 100;
				const itemsSubtotal = finalItems.reduce(
					(acc, item) => acc + (Number(item?.totalPrice) || 0),
					0,
				);
				let totalAmount = Number(parsedData.totalAmount);
				if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
					totalAmount = Math.max(itemsSubtotal - discountAmount, 0);
				}

				setCurrentExpense({
					...parsedData,
					supermarketName: normalizedStore || parsedData.supermarketName || 'Supermercado',
					purchaseDate: parsedData.purchaseDate || new Date().toISOString().split('T')[0],
					discountAmount,
					totalAmount: Math.round(Math.max(totalAmount, 0) * 100) / 100,
					items: finalItems,
				});

				setView('add');
			} catch (err) {
				console.error('Erro ao escanear recibo:', err);
				setError('Falha ao acessar a câmera ou processar o recibo. Tente novamente.');
			} finally {
				setIsScanning(false);
				setScanStatus('');
			}
		}, [callGemini, categories, enhanceReceiptItems, logPermissionStatus, normalizeSupermarketName]);

		const handleGenerateTips = useCallback(async () => {
		if (expenses.length === 0) {
			return;
		}

		setLoadingTips(true);
		setError('');

		const prompt = `Com base nestas despesas recentes de supermercado, gere 3 dicas curtas e práticas de economia para o usuário. Formate como uma lista de marcadores. Despesas: ${JSON.stringify(
			expenses.slice(0, 5).map((expense) => ({
				supermarket: expense.supermarketName,
				total: expense.totalAmount,
				items: expense.items.length,
			})),
		)}`;

		try {
			const text = await callGemini({ contents: [{ parts: [{ text: prompt }] }] });
			setTips(text);
		} catch (err) {
			setError('Não foi possível gerar a análise no momento.');
		} finally {
			setLoadingTips(false);
		}
		}, [expenses, callGemini]);

		const handleGenerateMealPlan = useCallback(
		async (items) => {
			if (!items || items.length === 0) {
				return;
			}

			setLoadingMealPlan(true);
			setView('mealPlan');
			setError('');

			const prompt = `Você é um planejador de refeições. Com base na lista de compras, crie um plano de refeições para 3 dias (Café da manhã, Almoço e Jantar). Use o máximo de ingredientes da lista. Formate em Markdown com títulos para cada dia e refeição. Inicie com '# Seu Plano de Refeições Inteligente'. Ingredientes: ${items
				.map((item) => `${item.quantity}x ${item.name}`)
				.join(', ')}`;

			try {
				const text = await callGemini({ contents: [{ parts: [{ text: prompt }] }] });
				setMealPlan(text);
			} catch (err) {
				setError('Não foi possível gerar o plano de refeições.');
			} finally {
				setLoadingMealPlan(false);
			}
		},
			[callGemini],
		);

		const handleRefreshData = useCallback(
			async ({ showSpinner = true } = {}) => {
				if (showSpinner) {
					setIsRefreshing(true);
				}
				try {
					const storedExpenses = await AsyncStorage.getItem(STORAGE_KEY);
					if (storedExpenses) {
						const parsed = JSON.parse(storedExpenses);
						setExpenses(Array.isArray(parsed) ? parsed : []);
					} else {
						setExpenses([]);
					}
					setError('');
				} catch (refreshError) {
					console.error('Erro ao atualizar despesas', refreshError);
					setError('Não foi possível atualizar as despesas. Tente novamente.');
				} finally {
					if (showSpinner) {
						setIsRefreshing(false);
					}
				}
			},
			[],
		);

		const handleSaveExpense = useCallback(
			async (expenseData) => {
			const updatedExpenses = [...expenses];

			if (expenseData.id) {
				const index = updatedExpenses.findIndex((item) => item.id === expenseData.id);
				if (index > -1) {
					updatedExpenses[index] = expenseData;
				}
			} else {
				updatedExpenses.push({ ...expenseData, id: uuidv4() });
			}

			updatedExpenses.sort(
				(a, b) => new Date(b.purchaseDate) - new Date(a.purchaseDate),
			);

			setScanStatus('Sincronizando seus dados...');

			try {
				await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedExpenses));
				setExpenses(updatedExpenses);
				setCurrentExpense(null);
				setError('');
				setView('dashboard');
				await handleRefreshData({ showSpinner: false });
			} catch (storageError) {
				console.error('Erro ao salvar despesas', storageError);
				setError('Não foi possível salvar as despesas localmente. Tente novamente.');
				Alert.alert(
					'Erro ao salvar',
					'Não foi possível sincronizar suas despesas. Vamos limpar dados temporários para evitar inconsistências.',
				);
				try {
					await AsyncStorage.multiRemove(['tips', 'mealPlan']);
				} catch (cleanupError) {
					console.error('Erro ao limpar caches', cleanupError);
				}
				setTips('');
				setMealPlan('');
			} finally {
				setScanStatus('');
			}
		},
		[expenses, handleRefreshData],
	);

	const handleDeleteExpense = useCallback((id) => {
		Alert.alert('Deletar Despesa', 'Você tem certeza?', [
			{ text: 'Cancelar', style: 'cancel' },
			{
				text: 'Deletar',
				style: 'destructive',
				onPress: () => {
					setExpenses((prev) => prev.filter((expense) => expense.id !== id));
					setCurrentExpense(null);
					setView('dashboard');
				},
			},
		]);
	}, []);

	const navigate = useCallback((targetView, expense = null) => {
		setCurrentExpense(expense);
		setView(targetView);
		setError('');
	}, []);

	const renderContent = () => {
		if (loading) {
			return (
				<View style={styles.centered}>
					<ActivityIndicator size="large" color="#007AFF" />
					<Text>Carregando...</Text>
				</View>
			);
		}

		switch (view) {
			case 'dashboard':
				return (
					<Dashboard
						expenses={expenses}
						navigate={navigate}
						onScanReceipt={handleScanReceipt}
						isScanning={isScanning}
						isRefreshing={isRefreshing}
						onRefresh={handleRefreshData}
						tips={tips}
						onGenerateTips={handleGenerateTips}
						loadingTips={loadingTips}
					/>
				);
			case 'add':
			case 'edit':
				return (
					<ExpenseForm
						key={currentExpense?.id || 'new-expense'}
						initialData={currentExpense}
						onSave={handleSaveExpense}
						onCancel={() => navigate('dashboard')}
					/>
				);
			case 'detail':
				return (
					<ExpenseDetail
						expense={currentExpense}
						onBack={() => navigate('dashboard')}
						onDelete={handleDeleteExpense}
						onEdit={() => navigate('edit', currentExpense)}
						onGenerateMealPlan={handleGenerateMealPlan}
					/>
				);
			case 'mealPlan':
				return (
					<MealPlanView
						mealPlan={mealPlan}
						loading={loadingMealPlan}
						onBack={() => navigate('detail', currentExpense)}
					/>
				);
			case 'settings':
				return (
					<SettingsScreen
						categories={categories}
						supermarkets={supermarkets}
						defaultCategories={DEFAULT_CATEGORIES}
						defaultSupermarkets={DEFAULT_SUPERMARKETS}
						onSave={handleConfigSave}
						onReset={handleConfigReset}
						onCancel={() => navigate('dashboard')}
					/>
				);
			default:
				return <Text>Página não encontrada.</Text>;
		}
	};

	return (
		<SafeAreaProvider>
			<SafeAreaView style={styles.safeArea}>
				<Header
					title={TITLES[view] || TITLES.dashboard}
					onPressSettings={view !== 'settings' ? handleOpenSettings : null}
				/>
				{scanStatus ? (
					<View style={styles.scanStatusContainer}>
						<ActivityIndicator color="#0B1120" size="small" />
						<Text style={styles.scanStatusText}>{scanStatus}</Text>
					</View>
				) : null}
				{error ? (
					<View style={styles.errorContainer}>
						<Text style={styles.errorText}>{error}</Text>
					</View>
				) : null}
				{renderContent()}
			</SafeAreaView>
		</SafeAreaProvider>
	);
}
