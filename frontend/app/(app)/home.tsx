import { View, Text, StyleSheet, TouchableOpacity, ScrollView, RefreshControl, Alert } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { API_URL } from '../../constants/Config';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Card, { CARD_ASPECT } from '../../components/Card';
import { Ionicons } from '@expo/vector-icons';

const TOP_EXTRA = 16; // ステータスバー下の余白
const TAB_BAR_HEIGHT = 84; // タブバー基準高さ（_layout と一致）
const SCROLL_BOTTOM_EXTRA = 28; // タブバー上に十分な余白

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user, token } = useAuth();
  const router = useRouter();
  const [cards, setCards] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const deleteCard = async (cardId: string) => {
    Alert.alert('削除の確認', '本当にこの名刺を削除しますか？', [
      { text: 'キャンセル', style: 'cancel' },
      { 
        text: '削除', 
        style: 'destructive',
        onPress: async () => {
          try {
            await fetch(`${API_URL}/api/cards/${cardId}`, {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${token}` },
            });
            fetchCards(); // Refresh list
          } catch (error) {
            Alert.alert('エラー', '削除に失敗しました');
          }
        }
      }
    ]);
  };

  /** APIのJSONフィールドが文字列で返る場合や欠けている場合に正規化する */
  const normalizeCard = useCallback((raw: any) => {
    const parse = (v: any) => {
      if (v == null) return undefined;
      if (typeof v === 'string') {
        try { return JSON.parse(v); } catch { return undefined; }
      }
      return v;
    };
    const rawLayout = parse(raw.layout) ?? raw.layout ?? { elements: [] };
    const elements = Array.isArray(rawLayout.elements) ? rawLayout.elements : [];
    // ドラッグレイアウト判定と数値化（APIが文字列で返す場合に対応）
    const normalizedElements = elements.map((el: any) => {
      if (el == null || typeof el !== 'object') return el;
      const num = (v: any) => (v == null ? undefined : typeof v === 'number' ? v : Number(v));
      return {
        ...el,
        x: num(el.x) ?? 0,
        y: num(el.y) ?? 0,
        width: num(el.width) ?? 10,
        height: num(el.height) ?? 10,
        fontSize: num(el.fontSize),
        size: num(el.size),
        shapeAngle: num(el.shapeAngle),
      };
    });
    return {
      ...raw,
      layout: { ...rawLayout, elements: normalizedElements },
      theme: parse(raw.theme) ?? raw.theme ?? {},
      visibilityRules: parse(raw.visibilityRules) ?? raw.visibilityRules ?? {},
      content: parse(raw.content) ?? raw.content ?? {},
    };
  }, []);

  const fetchCards = async () => {
    try {
      const response = await fetch(`${API_URL}/api/cards`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (Array.isArray(data)) {
        setCards(data.map(normalizeCard));
      }
    } catch (error) {
      console.error('Failed to fetch cards', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchCards();
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      if (token) fetchCards();
    }, [token])
  );

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <LinearGradient
        colors={['#F0F9FF', '#FFFFFF']}
        style={styles.background}
      />
      
      <View style={[styles.header, { paddingTop: insets.top + TOP_EXTRA }]}>
        <Text style={styles.greeting}>こんにちは、{user?.name}さん</Text>
        <Text style={styles.subtitle}>あなたの名刺</Text>
      </View>

      <ScrollView 
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + TAB_BAR_HEIGHT + SCROLL_BOTTOM_EXTRA },
        ]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {cards.length === 0 ? (
          <View style={styles.cardPlaceholder}>
            <Text style={styles.cardText}>まだ名刺が作成されていません</Text>
            <TouchableOpacity style={styles.createButton} onPress={() => router.push('/(app)/cards/create')}>
              <Text style={styles.createButtonText}>+ 名刺を作成</Text>
            </TouchableOpacity>
          </View>
        ) : (
          cards.map((card) => (
            <View key={card.id} style={styles.cardWrapper}>
              <View style={styles.cardLabel}>
                 <Text style={styles.cardName}>{card.name}</Text>
                 <TouchableOpacity onPress={() => deleteCard(card.id)} hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
                   <Ionicons name="trash-outline" size={20} color="#EF4444" />
                 </TouchableOpacity>
              </View>
              <View style={styles.cardAspectWrapper}>
              <Card 
                layout={card.layout} 
                theme={card.theme} 
                visibilityRules={card.visibilityRules}
                profileData={{
                  name: card.content?.name ?? user?.name ?? '',
                  company: card.content?.company ?? '',
                  title: card.content?.title ?? '',
                  bio: card.content?.bio ?? '',
                  phone: card.content?.phone ?? '',
                  email: card.content?.email ?? user?.email ?? '',
                  avatarUrl: card.content?.avatarUrl ?? null,
                  socialLinks: {
                    instagram: card.content?.socialLinks?.instagram ?? '',
                    x: card.content?.socialLinks?.x ?? '',
                    github: card.content?.socialLinks?.github ?? '',
                    website: card.content?.socialLinks?.website ?? '',
                  },
                }}
              />
              </View>
            </View>
          ))
        )}
        
        {cards.length > 0 && (
           <TouchableOpacity style={[styles.createButton, { alignSelf: 'center', marginTop: 20 }]} onPress={() => router.push('/(app)/cards/create')}>
              <Text style={styles.createButtonText}>+ 新しい名刺を作成</Text>
            </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: '100%',
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  subtitle: {
    fontSize: 16,
    color: '#64748B',
    marginTop: 4,
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  cardPlaceholder: {
    height: 200,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    marginBottom: 24,
  },
  cardText: {
    color: '#94A3B8',
    marginBottom: 16,
  },
  createButton: {
    backgroundColor: '#0EA5E9',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  cardWrapper: {
    marginBottom: 24,
  },
  cardLabel: {
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  cardAspectWrapper: {
    width: '100%',
    aspectRatio: CARD_ASPECT,
  },
});
