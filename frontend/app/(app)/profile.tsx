import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { API_URL } from '../../constants/Config';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import Card, { CARD_ASPECT } from '../../components/Card';

const TAB_BAR_HEIGHT = 84;

type Profile = {
  id: string;
  name: string;
  bio?: string | null;
  avatarUrl?: string | null;
  company?: string | null;
  phone?: string | null;
  socialLinks?: Record<string, string> | null;
  plan?: string;
};

type ExchangeItem = {
  id: string;
  scannedAt: string;
  notes?: string | null;
  card: {
    id: string;
    name: string;
    layout: any;
    theme: any;
    visibilityRules: any;
    content: any;
    user: { profile: Profile | null };
  };
};

const parseJson = (v: any) => {
  if (v == null) return undefined;
  if (typeof v === 'string') {
    try {
      return JSON.parse(v);
    } catch {
      return undefined;
    }
  }
  return v;
};

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, token, signOut } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [cardsCount, setCardsCount] = useState<number>(0);
  const [exchanges, setExchanges] = useState<ExchangeItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');
  const [editCompany, setEditCompany] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editSocialX, setEditSocialX] = useState('');
  const [editSocialLinkedIn, setEditSocialLinkedIn] = useState('');
  const [editSocialInstagram, setEditSocialInstagram] = useState('');
  const [editSocialGithub, setEditSocialGithub] = useState('');
  const [editSocialWebsite, setEditSocialWebsite] = useState('');

  const pickAvatarImage = useCallback(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });
    if (!result.canceled) {
      const base64Img = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setEditAvatarUrl(base64Img);
    }
  }, []);

  const loadProfile = useCallback(async () => {
    const t = token?.trim();
    if (!t) return;
    try {
      const res = await fetch(`${API_URL}/api/profile`, {
        headers: { Authorization: `Bearer ${t}` },
      });
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
        setEditName(data.name ?? '');
        setEditBio(data.bio ?? '');
        setEditAvatarUrl(data.avatarUrl ?? '');
        setEditCompany(data.company ?? '');
        setEditPhone(data.phone ?? '');
        const s = data.socialLinks || {};
        setEditSocialX(s.x ?? s.twitter ?? '');
        setEditSocialLinkedIn(s.linkedin ?? '');
        setEditSocialInstagram(s.instagram ?? '');
        setEditSocialGithub(s.github ?? '');
        setEditSocialWebsite(s.website ?? '');
      }
    } catch (e) {
      console.error('Failed to fetch profile', e);
    }
  }, [token]);

  const loadCardsCount = useCallback(async () => {
    const t = token?.trim();
    if (!t) return;
    try {
      const res = await fetch(`${API_URL}/api/cards`, {
        headers: { Authorization: `Bearer ${t}` },
      });
      if (res.ok) {
        const data = await res.json();
        setCardsCount(Array.isArray(data) ? data.length : 0);
      }
    } catch (e) {
      console.error('Failed to fetch cards count', e);
    }
  }, [token]);

  const loadExchanges = useCallback(async () => {
    const t = token?.trim();
    if (!t) return;
    try {
      const res = await fetch(`${API_URL}/api/exchange`, {
        headers: { Authorization: `Bearer ${t}` },
      });
      if (res.ok) {
        const data = await res.json();
        setExchanges(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error('Failed to fetch exchanges', e);
    }
  }, [token]);

  const fetchAll = useCallback(async () => {
    await Promise.all([loadProfile(), loadCardsCount(), loadExchanges()]);
  }, [loadProfile, loadCardsCount, loadExchanges]);

  useFocusEffect(
    useCallback(() => {
      if (token) {
        setLoading(true);
        fetchAll().finally(() => setLoading(false));
      }
    }, [token, fetchAll])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAll();
    setRefreshing(false);
  };

  const saveProfile = async () => {
    const t = token?.trim();
    if (!t) {
      Alert.alert('エラー', 'ログインし直してください');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/profile`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${t}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: editName,
          bio: editBio || null,
          avatarUrl: editAvatarUrl || null,
          company: editCompany || null,
          phone: editPhone || null,
          socialLinks: {
            x: editSocialX || undefined,
            linkedin: editSocialLinkedIn || undefined,
            instagram: editSocialInstagram || undefined,
            github: editSocialGithub || undefined,
            website: editSocialWebsite || undefined,
          },
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const msg = err.error || '保存に失敗しました';
        if (res.status === 403 && err.error === 'Invalid token') {
          Alert.alert(
            'セッション期限切れ',
            'セッションの有効期限が切れました。再度ログインしてください。',
            [{ text: 'OK', onPress: () => signOut() }]
          );
          return;
        }
        throw new Error(msg);
      }
      const updated = await res.json();
      const savedAvatarUrl = updated.avatarUrl ?? (editAvatarUrl || null);
      setProfile((prev) => ({ ...prev, ...updated, avatarUrl: savedAvatarUrl }));
      setEditAvatarUrl(savedAvatarUrl ?? '');
      setEditing(false);
    } catch (e: any) {
      Alert.alert('エラー', e.message || '保存に失敗しました');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('ログアウト', 'ログアウトしますか？', [
      { text: 'キャンセル', style: 'cancel' },
      { text: 'ログアウト', style: 'destructive', onPress: signOut },
    ]);
  };

  if (loading && !profile) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color="#0EA5E9" />
      </View>
    );
  }

  const displayProfile = profile || {
    name: user?.name ?? '',
    bio: null,
    avatarUrl: null,
    company: null,
    phone: null,
    socialLinks: null,
    plan: 'FREE',
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#F0F9FF', '#FFFFFF']}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 16,
            paddingBottom: insets.bottom + TAB_BAR_HEIGHT + 24,
          },
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Identity zone */}
        <View style={styles.header}>
          <View style={styles.avatarRow}>
            {editing ? (
              <TouchableOpacity
                onPress={pickAvatarImage}
                onLongPress={() => setEditAvatarUrl('')}
                activeOpacity={0.8}
                style={styles.avatarTouchable}
              >
                {(() => {
                  const headerAvatarUrl = editAvatarUrl || displayProfile.avatarUrl;
                  return headerAvatarUrl ? (
                    <Image
                      key={headerAvatarUrl.startsWith('data:') ? `edit-data-${headerAvatarUrl.length}` : headerAvatarUrl}
                      source={{ uri: headerAvatarUrl }}
                      style={styles.avatar}
                    />
                  ) : (
                    <View style={[styles.avatar, styles.avatarPlaceholder]}>
                      <Ionicons name="camera" size={36} color="#94A3B8" />
                      <Text style={styles.avatarTapHint}>タップで変更</Text>
                    </View>
                  );
                })()}
              </TouchableOpacity>
            ) : (
              <>
                {(() => {
                  const headerAvatarUrl = displayProfile.avatarUrl;
                  return headerAvatarUrl ? (
                    <Image
                      key={headerAvatarUrl.startsWith('data:') ? `data-${headerAvatarUrl.length}` : headerAvatarUrl}
                      source={{ uri: headerAvatarUrl }}
                      style={styles.avatar}
                    />
                  ) : (
                    <View style={[styles.avatar, styles.avatarPlaceholder]}>
                      <Ionicons name="person" size={40} color="#94A3B8" />
                    </View>
                  );
                })()}
              </>
            )}
            <View style={styles.headerText}>
              <Text style={styles.name}>{displayProfile.name || '名前未設定'}</Text>
              {displayProfile.company ? (
                <Text style={styles.company}>{displayProfile.company}</Text>
              ) : null}
            </View>
          </View>
          {!editing ? (
            <>
              <Text style={styles.profileNote}>
                名刺を作成するとき、ここで入力した内容が初期値として使われます。
              </Text>
              <TouchableOpacity
                style={styles.editButton}
                onPress={() => setEditing(true)}
              >
                <Ionicons name="pencil" size={18} color="#0EA5E9" />
                <Text style={styles.editButtonText}>プロフィールを編集</Text>
              </TouchableOpacity>
            </>
          ) : null}
        </View>

        {/* Edit form */}
        {editing ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>プロフィール編集</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>名前</Text>
              <TextInput
                style={styles.input}
                value={editName}
                onChangeText={setEditName}
                placeholder="名前"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>自己紹介</Text>
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={editBio}
                onChangeText={setEditBio}
                placeholder="自己紹介（任意）"
                multiline
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>会社・所属</Text>
              <TextInput
                style={styles.input}
                value={editCompany}
                onChangeText={setEditCompany}
                placeholder="会社名（任意）"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>電話番号</Text>
              <TextInput
                style={styles.input}
                value={editPhone}
                onChangeText={setEditPhone}
                placeholder="電話番号（任意）"
                keyboardType="phone-pad"
              />
            </View>
            <Text style={[styles.label, { marginTop: 8 }]}>SNS・リンク</Text>
            <View style={styles.inputGroup}>
              <TextInput style={styles.input} value={editSocialX} onChangeText={setEditSocialX} placeholder="X (Twitter)" />
            </View>
            <View style={styles.inputGroup}>
              <TextInput style={styles.input} value={editSocialLinkedIn} onChangeText={setEditSocialLinkedIn} placeholder="LinkedIn" />
            </View>
            <View style={styles.inputGroup}>
              <TextInput style={styles.input} value={editSocialInstagram} onChangeText={setEditSocialInstagram} placeholder="Instagram" />
            </View>
            <View style={styles.inputGroup}>
              <TextInput style={styles.input} value={editSocialGithub} onChangeText={setEditSocialGithub} placeholder="GitHub" />
            </View>
            <View style={styles.inputGroup}>
              <TextInput style={styles.input} value={editSocialWebsite} onChangeText={setEditSocialWebsite} placeholder="Website" />
            </View>
            <View style={styles.editActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setEditing(false)}
                disabled={saving}
              >
                <Text style={styles.cancelButtonText}>キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveButton, saving && styles.saveButtonDisabled]}
                onPress={saveProfile}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Text style={styles.saveButtonText}>保存</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* 名刺を管理 */}
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => router.push('/(app)/home')}
        >
          <Ionicons name="card-outline" size={22} color="#64748B" />
          <Text style={styles.menuItemText}>
            名刺を管理{cardsCount > 0 ? `（${cardsCount}枚）` : ''}
          </Text>
          <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
        </TouchableOpacity>

        {/* 交換履歴 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>受け取った名刺</Text>
          {exchanges.length === 0 ? (
            <Text style={styles.emptyText}>まだ受け取った名刺はありません</Text>
          ) : (
            exchanges.slice(0, 10).map((ex) => {
              const card = ex.card;
              const layout = parseJson(card.layout) ?? { elements: [] };
              const theme = parseJson(card.theme) ?? {};
              const visibilityRules = parseJson(card.visibilityRules) ?? {};
              const content = parseJson(card.content) ?? {};
              const ownerProfile = card.user?.profile;
              const profileData = {
                name: content.name ?? ownerProfile?.name ?? '',
                company: content.company ?? ownerProfile?.company ?? '',
                title: content.title ?? '',
                bio: content.bio ?? ownerProfile?.bio ?? '',
                phone: content.phone ?? ownerProfile?.phone ?? '',
                email: content.email ?? '',
                avatarUrl: content.avatarUrl ?? ownerProfile?.avatarUrl ?? null,
                socialLinks: content.socialLinks ?? ownerProfile?.socialLinks ?? {},
              };
              return (
                <View key={ex.id} style={styles.exchangeCard}>
                  <Text style={styles.exchangeCardName}>{card.name}</Text>
                  <View style={styles.exchangeCardAspect}>
                    <Card
                      layout={layout}
                      theme={theme}
                      visibilityRules={visibilityRules}
                      profileData={profileData}
                    />
                  </View>
                </View>
              );
            })
          )}
          {exchanges.length > 10 && (
            <Text style={styles.moreText}>他 {exchanges.length - 10} 件</Text>
          )}
        </View>

        {/* プラン */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>プラン</Text>
          <View style={styles.planRow}>
            <Text style={styles.planLabel}>
              {displayProfile.plan === 'PREMIUM' ? 'プレミアム' : '無料'}
            </Text>
          </View>
        </View>

        {/* アカウント・その他 */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/(app)/terms')}>
            <Ionicons name="document-text-outline" size={22} color="#64748B" />
            <Text style={styles.menuItemText}>利用規約</Text>
            <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/(app)/privacy')}>
            <Ionicons name="shield-outline" size={22} color="#64748B" />
            <Text style={styles.menuItemText}>プライバシーポリシー</Text>
            <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
          </TouchableOpacity>
        </View>

        {/* ログアウト */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color="#EF4444" />
          <Text style={styles.logoutText}>ログアウト</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 24,
  },
  header: {
    marginBottom: 24,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  avatarTouchable: {
    width: 72,
    height: 72,
    borderRadius: 36,
    overflow: 'hidden',
  },
  avatarPlaceholder: {
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarTapHint: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 2,
  },
  headerText: {
    marginLeft: 16,
    flex: 1,
  },
  name: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  company: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  profileNote: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 8,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
  },
  editButtonText: {
    fontSize: 14,
    color: '#0EA5E9',
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  menuItemText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: '#1E293B',
  },
  inputGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 4,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
  },
  inputMultiline: {
    height: 80,
    paddingVertical: 12,
  },
  editActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#64748B',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#0EA5E9',
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 14,
    color: '#94A3B8',
    paddingVertical: 16,
  },
  exchangeCard: {
    marginBottom: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  exchangeCardName: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 8,
  },
  exchangeCardAspect: {
    width: '100%',
    aspectRatio: CARD_ASPECT,
  },
  moreText: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 4,
  },
  planRow: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  planLabel: {
    fontSize: 16,
    color: '#1E293B',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    marginTop: 8,
    gap: 8,
  },
  logoutText: {
    fontSize: 16,
    color: '#EF4444',
    fontWeight: '600',
  },
});
