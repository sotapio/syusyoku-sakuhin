import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Dimensions, Share } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { API_URL } from '../../constants/Config';

// Screen Dimensions
const { width } = Dimensions.get('window');
const TOP_EXTRA = 16;

export default function ExchangeScreen() {
  const insets = useSafeAreaInsets();
  const { user, token } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'share' | 'scan'>('share');
  const [cards, setCards] = useState<any[]>([]);
  const [selectedCard, setSelectedCard] = useState<any>(null);
  
  // Camera Permissions
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    if (activeTab === 'share' && token) {
      fetchCards();
    } else if (activeTab === 'scan') {
      if (!permission) {
        requestPermission();
      }
    }
  }, [activeTab, token]);

  const fetchCards = async () => {
    try {
      const response = await fetch(`${API_URL}/api/cards`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        setCards(data);
        if (!selectedCard) setSelectedCard(data[0]);
      }
    } catch (error) {
      console.error('Failed to fetch cards', error);
    }
  };

  const extractCardIdFromUrl = (data: string): string | null => {
    const trimmed = (data || '').trim();
    const cajucaMatch = trimmed.match(/^cajuca:\/\/card\/([a-f0-9-]+)/i);
    if (cajucaMatch) return cajucaMatch[1];
    const httpsMatch = trimmed.match(/cajuca\.app\/card\/([a-f0-9-]+)/i);
    if (httpsMatch) return httpsMatch[1];
    return null;
  };

  const handleBarCodeScanned = async ({ data }: { type: string; data: string }) => {
    setScanned(true);
    const cardId = extractCardIdFromUrl(data);
    if (!cardId) {
      Alert.alert('読み取りました', '名刺のQRコードではありません', [
        { text: 'OK', onPress: () => setScanned(false) },
      ]);
      return;
    }
    if (!token) {
      Alert.alert('エラー', 'ログインしてください', [
        { text: 'OK', onPress: () => setScanned(false) },
      ]);
      return;
    }
    try {
      const res = await fetch(`${API_URL}/api/exchange/connect`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ cardId }),
      });
      const result = await res.json().catch(() => ({}));
      if (res.ok) {
        const msg = result.message === '既に交換済みです' ? 'この名刺は既にもらった名刺に登録されています' : '名刺を受け取りました。名刺管理の「もらった名刺」で確認できます';
        Alert.alert('完了', msg, [
          { text: 'OK', onPress: () => setScanned(false) },
        ]);
      } else {
        const msg = result.error || '名刺の受け取りに失敗しました';
        Alert.alert('エラー', msg, [
          { text: 'OK', onPress: () => setScanned(false) },
        ]);
      }
    } catch (e) {
      Alert.alert('エラー', '通信に失敗しました', [
        { text: 'OK', onPress: () => setScanned(false) },
      ]);
    }
  };

  const handleShareLink = async () => {
    if (!selectedCard) return;
    try {
      await Share.share({
        message: `私のデジタル名刺をチェックしてください: https://cajuca.app/card/${selectedCard.id}`,
        url: `https://cajuca.app/card/${selectedCard.id}`, // iOS only
      });
    } catch (error) {
      console.error(error);
    }
  };

  const renderShareTab = () => (
    <ScrollView contentContainerStyle={styles.tabContent}>
      <Text style={styles.title}>名刺を共有</Text>
      <Text style={styles.subtitle}>QRコードを生成する名刺を選択してください</Text>
      
      {cards.length > 0 ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cardSelector}>
             {cards.map((card) => (
               <TouchableOpacity 
                 key={card.id} 
                 style={[
                   styles.cardOption, 
                   selectedCard?.id === card.id && styles.cardOptionSelected,
                   { backgroundColor: card.theme.backgroundColor }
                 ]}
                 onPress={() => setSelectedCard(card)}
               >
                 <Text style={[styles.cardOptionText, { color: card.theme.textColor }]}>{card.name}</Text>
               </TouchableOpacity>
             ))}
          </ScrollView>

          {selectedCard && (
            <View style={styles.qrContainer}>
              <View style={styles.qrWrapper}>
                <QRCode
                  value={`cajuca://card/${selectedCard.id}`}
                  size={200}
                />
              </View>
              <Text style={styles.cardNameDisplay}>{selectedCard.name}</Text>
              
              <TouchableOpacity style={styles.shareLinkButton} onPress={handleShareLink}>
                <Ionicons name="share-outline" size={20} color="#FFFFFF" />
                <Text style={styles.shareLinkText}>リンクを共有</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      ) : (
         <View style={styles.emptyState}>
            <Text style={styles.emptyText}>名刺が見つかりません</Text>
            <TouchableOpacity onPress={() => router.push('/(app)/cards/create')}>
              <Text style={styles.createLink}>まずは名刺を作成</Text>
            </TouchableOpacity>
         </View>
      )}
    </ScrollView>
  );

  const renderScanTab = () => {
    if (!permission) {
      return <View style={styles.center}><Text>Requesting for camera permission</Text></View>;
    }
    if (!permission.granted) {
      return (
        <View style={styles.center}>
            <Text style={styles.message}>カメラへのアクセス権限がありません</Text>
          <TouchableOpacity onPress={requestPermission} style={styles.button}>
            <Text style={styles.buttonText}>権限を許可する</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.cameraContainer}>
        <CameraView
          style={StyleSheet.absoluteFillObject}
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          barcodeScannerSettings={{
            barcodeTypes: ["qr"],
          }}
        />
        <View style={styles.overlay}>
          <View style={styles.scanFrame} />
          <Text style={styles.scanText}>枠内にQRコードを合わせてください</Text>
        </View>
        {scanned && (
          <TouchableOpacity onPress={() => setScanned(false)} style={styles.rescanButton}>
             <Text style={styles.rescanText}>再読み込み</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + TOP_EXTRA }]}>
      {/* Custom Tab Bar */}
      <View style={styles.tabBar}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'share' && styles.activeTab]} 
          onPress={() => setActiveTab('share')}
        >
          <Text style={[styles.tabText, activeTab === 'share' && styles.activeTabText]}>マイコード</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'scan' && styles.activeTab]} 
          onPress={() => setActiveTab('scan')}
        >
          <Text style={[styles.tabText, activeTab === 'scan' && styles.activeTabText]}>スキャン</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.contentContainer}>
        {activeTab === 'share' ? renderShareTab() : renderScanTab()}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 24,
    marginBottom: 20,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 10,
  },
  activeTab: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748B',
  },
  activeTabText: {
    color: '#1E293B',
  },
  contentContainer: {
    flex: 1,
  },
  tabContent: {
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1E293B',
    marginTop: 20,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748B',
    marginTop: 8,
    marginBottom: 32,
  },
  cardSelector: {
    maxHeight: 100,
    marginBottom: 32,
  },
  cardOption: {
    width: 120,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    marginRight: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardOptionSelected: {
    borderColor: '#0EA5E9',
  },
  cardOptionText: {
    fontWeight: 'bold',
  },
  qrContainer: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    shadowColor: '#0EA5E9',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  qrWrapper: {
    marginBottom: 20,
  },
  cardNameDisplay: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 20,
  },
  shareLinkButton: {
    flexDirection: 'row',
    backgroundColor: '#0EA5E9',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    alignItems: 'center',
    gap: 8,
  },
  shareLinkText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#64748B',
    marginBottom: 12,
  },
  createLink: {
    fontSize: 16,
    color: '#0EA5E9',
    fontWeight: 'bold',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  message: {
    textAlign: 'center',
    fontSize: 16,
    paddingBottom: 20,
  },
  button: {
    backgroundColor: '#0EA5E9',
    padding: 12,
    borderRadius: 8,
  },
  buttonText: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: 'transparent',
    borderRadius: 20,
  },
  scanText: {
    color: '#FFFFFF',
    marginTop: 20,
    fontSize: 16,
    fontWeight: '500',
  },
  rescanButton: {
    position: 'absolute',
    bottom: 50,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.8)',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  rescanText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
