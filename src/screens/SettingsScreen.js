import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { styles } from '../styles/styles';

const cloneMarkets = (markets = []) =>
  markets.map((market) => ({
    name: market?.name || '',
    aliases: Array.isArray(market?.aliases) ? [...market.aliases] : [],
  }));

export default function SettingsScreen({
  categories,
  supermarkets,
  defaultCategories,
  defaultSupermarkets,
  onSave,
  onReset,
  onCancel,
}) {
  const { width } = useWindowDimensions();
  const isCompact = width < 420;

  const [categoryList, setCategoryList] = useState(() => [...(categories || [])]);
  const [supermarketList, setSupermarketList] = useState(() => cloneMarkets(supermarkets));
  const [newCategory, setNewCategory] = useState('');
  const [newMarketName, setNewMarketName] = useState('');
  const [newMarketAliases, setNewMarketAliases] = useState('');
  const [aliasDrafts, setAliasDrafts] = useState({});

  useEffect(() => {
    setCategoryList([...(categories || [])]);
  }, [categories]);

  useEffect(() => {
    const cloned = cloneMarkets(supermarkets);
    setSupermarketList(cloned);
    setAliasDrafts((prev) => {
      const next = {};
      cloned.forEach((market) => {
        next[market.name] = prev[market.name] || '';
      });
      return next;
    });
  }, [supermarkets]);

  const sortedCategoryList = useMemo(() => {
    return [...categoryList].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [categoryList]);

  const handleAddCategory = () => {
    const value = newCategory.trim();
    if (!value) {
      return;
    }

    setCategoryList((prev) =>
      prev.includes(value)
        ? prev
        : [...prev, value]
    );
    setNewCategory('');
  };

  const handleRemoveCategory = (value) => {
    setCategoryList((prev) => prev.filter((item) => item !== value));
  };

  const handleAddSupermarket = () => {
    const name = newMarketName.trim();
    if (!name) {
      return;
    }

    const aliases = newMarketAliases
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    setSupermarketList((prev) => {
      if (prev.some((market) => market.name.toLowerCase() === name.toLowerCase())) {
        return prev;
      }

      return [
        ...prev,
        {
          name,
          aliases: Array.from(new Set(aliases)),
        },
      ];
    });

    setAliasDrafts((prev) => ({
      ...prev,
      [name]: '',
    }));

    setNewMarketName('');
    setNewMarketAliases('');
  };

  const handleRemoveSupermarket = (name) => {
    setSupermarketList((prev) => prev.filter((market) => market.name !== name));
    setAliasDrafts((prev) => {
      const { [name]: _removed, ...rest } = prev;
      return rest;
    });
  };

  const handleAliasDraftChange = (name, value) => {
    setAliasDrafts((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAddAlias = (name) => {
    const draft = (aliasDrafts[name] || '').trim();
    if (!draft) {
      return;
    }

    setSupermarketList((prev) =>
      prev.map((market) =>
        market.name === name
          ? {
              ...market,
              aliases: Array.from(new Set([...(market.aliases || []), draft])),
            }
          : market,
      ),
    );

    setAliasDrafts((prev) => ({
      ...prev,
      [name]: '',
    }));
  };

  const handleRemoveAlias = (marketName, alias) => {
    setSupermarketList((prev) =>
      prev.map((market) =>
        market.name === marketName
          ? {
              ...market,
              aliases: (market.aliases || []).filter((item) => item !== alias),
            }
          : market,
      ),
    );
  };

  const handleSave = () => {
    onSave({
      categories: categoryList,
      supermarkets: supermarketList,
    });
  };

  const handleReset = () => {
    setCategoryList([...(defaultCategories || [])]);
    setSupermarketList(cloneMarkets(defaultSupermarkets));
    setAliasDrafts({});
    onReset();
  };

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[
        styles.settingsContainer,
        isCompact && styles.settingsContainerCompact,
      ]}
    >
      <View style={styles.settingsSection}>
        <Text style={styles.settingsSectionTitle}>Categorias de produtos</Text>
        <Text style={styles.settingsDescription}>
          Personalize as categorias usadas para organizar os itens dos seus cupons fiscais.
        </Text>

        <View style={styles.settingsList}>
          {sortedCategoryList.map((item) => (
            <View key={item} style={styles.settingsChip}>
              <Text style={styles.settingsChipText}>{item}</Text>
              <TouchableOpacity
                onPress={() => handleRemoveCategory(item)}
                style={styles.settingsChipRemove}
                accessibilityRole="button"
                accessibilityLabel={`Remover categoria ${item}`}
              >
                <Text style={styles.settingsChipRemoveText}>×</Text>
              </TouchableOpacity>
            </View>
          ))}
          {sortedCategoryList.length === 0 ? (
            <Text style={styles.settingsEmptyText}>Nenhuma categoria configurada.</Text>
          ) : null}
        </View>

        <View style={[styles.settingsFormRow, isCompact && styles.settingsFormColumn]}>
          <TextInput
            value={newCategory}
            onChangeText={setNewCategory}
            placeholder="Nova categoria"
            style={[styles.input, styles.settingsFormInput]}
          />
          <TouchableOpacity
            onPress={handleAddCategory}
            style={[styles.formPrimaryButton, isCompact && styles.formPrimaryButtonFull]}
          >
            <Text style={styles.formPrimaryButtonText}>Adicionar</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.settingsSection}>
        <Text style={styles.settingsSectionTitle}>Supermercados</Text>
        <Text style={styles.settingsDescription}>
          Cadastre os mercados onde você compra e os apelidos que podem aparecer nos recibos.
        </Text>

        {supermarketList.map((market) => (
          <View key={market.name} style={styles.settingsCard}>
            <View style={styles.settingsCardHeader}>
              <Text style={styles.settingsCardTitle}>{market.name}</Text>
              <TouchableOpacity
                onPress={() => handleRemoveSupermarket(market.name)}
                style={styles.formDangerButton}
                accessibilityRole="button"
                accessibilityLabel={`Remover supermercado ${market.name}`}
              >
                <Text style={styles.formDangerButtonText}>Remover</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.settingsAliasList}>
              {(market.aliases || []).map((alias) => (
                <View key={alias} style={styles.aliasChip}>
                  <Text style={styles.aliasChipText}>{alias}</Text>
                  <TouchableOpacity
                    onPress={() => handleRemoveAlias(market.name, alias)}
                    style={styles.aliasChipRemove}
                    accessibilityRole="button"
                    accessibilityLabel={`Remover apelido ${alias}`}
                  >
                    <Text style={styles.aliasChipRemoveText}>×</Text>
                  </TouchableOpacity>
                </View>
              ))}
              {(market.aliases || []).length === 0 ? (
                <Text style={styles.settingsEmptyText}>Sem apelidos cadastrados.</Text>
              ) : null}
            </View>

            <View style={[styles.settingsFormRow, styles.aliasFormRow]}>
              <TextInput
                value={aliasDrafts[market.name] || ''}
                onChangeText={(value) => handleAliasDraftChange(market.name, value)}
                placeholder="Novo apelido"
                style={[styles.input, styles.settingsFormInput]}
              />
              <TouchableOpacity
                onPress={() => handleAddAlias(market.name)}
                style={styles.formSecondaryButton}
              >
                <Text style={styles.formSecondaryButtonText}>Adicionar apelido</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        <View style={styles.settingsCard}>
          <Text style={styles.settingsCardTitle}>Adicionar supermercado</Text>
          <View style={[styles.settingsFormRow, isCompact && styles.settingsFormColumn]}>
            <TextInput
              value={newMarketName}
              onChangeText={setNewMarketName}
              placeholder="Nome"
              style={[styles.input, styles.settingsFormInput]}
            />
            <TextInput
              value={newMarketAliases}
              onChangeText={setNewMarketAliases}
              placeholder="Apelidos (separados por vírgula)"
              style={[styles.input, styles.settingsFormInput]}
            />
          </View>
          <TouchableOpacity onPress={handleAddSupermarket} style={styles.formPrimaryButton}>
            <Text style={styles.formPrimaryButtonText}>Cadastrar</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.settingsFormRow, styles.settingsActions]}>
        <TouchableOpacity onPress={handleReset} style={styles.formSecondaryButton}>
          <Text style={styles.formSecondaryButtonText}>Restaurar padrão</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onCancel} style={styles.formNeutralButton}>
          <Text style={styles.formNeutralButtonText}>Cancelar</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleSave} style={styles.formPrimaryButton}>
          <Text style={styles.formPrimaryButtonText}>Salvar</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
