import { useState, useCallback, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, Image, Modal, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../../context/AuthContext';
import Card, { CardTheme, DEFAULT_DRAGGABLE_LAYOUT } from '../../../components/Card';
import EditableCardPreview from '../../../components/EditableCardPreview';
import { Ionicons } from '@expo/vector-icons';
import { API_URL } from '../../../constants/Config';
import * as ImagePicker from 'expo-image-picker';
import { STAMPS, getStampLabel } from '../../../constants/Stamps';

const HEADER_TOP_EXTRA = 12;
const TAB_BAR_HEIGHT = 84;
const SCROLL_BOTTOM_EXTRA = 32;

// Predefined themes for MVP
const THEMES: { name: string; theme: CardTheme }[] = [
  { 
    name: 'ホワイト', 
    theme: { backgroundColor: '#FFFFFF', textColor: '#1E293B', accentColor: '#0EA5E9' } 
  },
  { 
    name: 'ダーク', 
    theme: { backgroundColor: '#0F172A', textColor: '#F8FAFC', accentColor: '#38BDF8' } 
  },
  { 
    name: 'さくら', 
    theme: { 
      backgroundColor: '#FFF1F2', 
      textColor: '#881337', 
      accentColor: '#E11D48',
      gradient: ['#FFF1F2', '#FECDD3'] 
    } 
  },
  { 
    name: 'ボタニカル', 
    theme: { 
      backgroundColor: '#F0FDF4', 
      textColor: '#14532D', 
      accentColor: '#16A34A',
      gradient: ['#F0FDF4', '#BBF7D0']
    } 
  },
  {
    name: 'オーシャン',
    theme: {
      backgroundColor: '#F0F9FF',
      textColor: '#0C4A6E',
      accentColor: '#0284C7',
      gradient: ['#E0F2FE', '#BAE6FD']
    }
  }
];

type FontKey = 'system' | 'serif' | 'mono';

function resolveFontFamily(fontKey: FontKey) {
  if (Platform.OS === 'ios') {
    if (fontKey === 'serif') return 'Georgia';
    if (fontKey === 'mono') return 'Courier New';
    return 'System';
  }
  if (Platform.OS === 'android') {
    if (fontKey === 'serif') return 'serif';
    if (fontKey === 'mono') return 'monospace';
    return 'sans-serif';
  }
  // web
  if (fontKey === 'serif') return 'serif';
  if (fontKey === 'mono') return 'monospace';
  return 'system-ui';
}

export default function CreateCardScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, token } = useAuth();
  
  const [cardName, setCardName] = useState('マイ名刺'); // Internal management name
  const [selectedThemeIndex, setSelectedThemeIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [fontKey, setFontKey] = useState<FontKey>('system');
  const [selectedElementId, setSelectedElementId] = useState<string | null>('name');
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [colorPickerHex, setColorPickerHex] = useState('#1E293B');

  // Content Fields（初期値は AuthContext、プロフィール取得後に上書き）
  const [content, setContent] = useState({
    name: user?.name || '',
    company: '',
    title: '',
    bio: '',
    phone: '',
    email: user?.email || '',
    avatarUrl: null as string | null,
    socialLinks: {
      instagram: '',
      x: '',
      github: '',
      website: '',
    }
  });

  // マイページのプロフィールを「名刺のデフォルト」として読み込み
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || cancelled) return;
        const profile = await res.json();
        const social = profile.socialLinks || {};
        setContent((prev) => ({
          ...prev,
          name: profile.name ?? prev.name,
          company: profile.company ?? prev.company,
          bio: profile.bio ?? prev.bio,
          phone: profile.phone ?? prev.phone,
          avatarUrl: profile.avatarUrl ?? prev.avatarUrl,
          socialLinks: {
            instagram: social.instagram ?? prev.socialLinks.instagram,
            x: social.x ?? social.twitter ?? prev.socialLinks.x,
            github: social.github ?? prev.socialLinks.github,
            website: social.website ?? prev.socialLinks.website,
          },
        }));
      } catch (_e) {
        // プロフィール未設定などは無視
      }
    })();
    return () => { cancelled = true; };
  }, [token]);

  const [visibilityRules, setVisibilityRules] = useState({
    showCompany: true,
    showPhone: true,
    showEmail: true,
  });

  const { width: windowWidth } = useWindowDimensions();
  const contentWidth = windowWidth - 48;

  const [layoutElements, setLayoutElements] = useState(DEFAULT_DRAGGABLE_LAYOUT);
  const [previewDragging, setPreviewDragging] = useState(false);
  const handleLayoutChange = useCallback((elements: typeof layoutElements) => {
    setLayoutElements(elements);
  }, []);

  const currentTheme: CardTheme = useMemo(
    () => ({ ...THEMES[selectedThemeIndex].theme, fontFamily: resolveFontFamily(fontKey) }),
    [selectedThemeIndex, fontKey]
  );

  useEffect(() => {
    if (step === 2 && !selectedElementId && layoutElements.length > 0) {
      setSelectedElementId(layoutElements[0].id);
    }
  }, [step, selectedElementId, layoutElements]);

  const selectedElement = useMemo(
    () => layoutElements.find((e) => e.id === selectedElementId) ?? null,
    [layoutElements, selectedElementId]
  );

  const stampCount = useMemo(
    () => layoutElements.filter((e) => e.type === 'stamp').length,
    [layoutElements]
  );

  const setElementPatch = useCallback((id: string, patch: Partial<(typeof layoutElements)[number]>) => {
    setLayoutElements((prev) => prev.map((e) => (e.id === id ? ({ ...e, ...patch } as any) : e)));
  }, []);

  const addStamp = useCallback((stampId: string) => {
    setLayoutElements((prev) => {
      const current = prev.filter((e) => e.type === 'stamp').length;
      const y = Math.min(78, 6 + current * 10);
      return [
        ...prev,
        {
          id: `stamp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          type: 'stamp',
          stampId,
          x: 70,
          y,
          width: 10,
          height: 10,
          size: 30,
        },
      ] as any;
    });
  }, []);

  type ShapeKind = 'shape_line' | 'shape_circle' | 'shape_triangle' | 'shape_rect' | 'shape_star';
  const addShape = useCallback((kind: ShapeKind) => {
    const defaults: Record<ShapeKind, { width: number; height: number }> = {
      shape_line: { width: 25, height: 2 },
      shape_circle: { width: 12, height: 12 },
      shape_triangle: { width: 14, height: 12 },
      shape_rect: { width: 12, height: 12 },
      shape_star: { width: 12, height: 12 },
    };
    const { width, height } = defaults[kind];
    setLayoutElements((prev) => {
      const shapeCount = prev.filter((e) => e.type.startsWith('shape_')).length;
      const y = Math.min(75, 5 + (shapeCount % 6) * 12);
      const x = 5 + (shapeCount % 4) * 25;
      return [
        ...prev,
        {
          id: `shape-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          type: kind,
          x: Math.min(x, 80),
          y,
          width,
          height,
          shapeColor: currentTheme.textColor || '#1E293B',
          shapeAngle: 0,
        },
      ] as any;
    });
  }, [currentTheme.textColor]);

  const deleteSelectedElement = useCallback(() => {
    if (!selectedElement) return;
    if (selectedElement.type !== 'stamp' && !selectedElement.type.startsWith('shape_')) return;
    setLayoutElements((prev) => prev.filter((e) => e.id !== selectedElement.id));
    setSelectedElementId('name');
  }, [selectedElement]);

  const pickImage = async () => {
    // No permissions request is necessary for launching the image library
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled) {
      // Use base64 for MVP simplicity to store in JSON (Note: effectively limited by JSON size limits, ok for small avatars)
      // Ideally upload to S3.
      const base64Img = `data:image/jpeg;base64,${result.assets[0].base64}`;
      updateContent('avatarUrl', base64Img);
    }
  };

  const handleSave = async () => {
    if (!content.name) {
      Alert.alert('エラー', 'お名前を入力してください');
      return;
    }

    setLoading(true);
    try {
      const cardData = {
        name: cardName,
        theme: currentTheme,
        visibilityRules,
        layout: { elements: layoutElements },
        content: content,
      };

      const response = await fetch(`${API_URL}/api/cards`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(cardData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || '名刺の作成に失敗しました');
      }

      Alert.alert('成功', '名刺を作成しました！', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error: any) {
      Alert.alert('エラー', error.message || '何かがうまくいきませんでした');
    } finally {
      setLoading(false);
    }
  };

  const updateContent = (key: string, value: string) => {
    setContent(prev => ({ ...prev, [key]: value }));
  };

  const updateSocials = (key: string, value: string) => {
    setContent(prev => ({ 
      ...prev, 
      socialLinks: { 
        ...prev.socialLinks, 
        [key]: value 
      } 
    }));
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + HEADER_TOP_EXTRA }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1E293B" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.title}>カード作成</Text>
          <Text style={styles.stepLabel}>
            {step === 1 ? '1 / 2 情報入力' : '2 / 2 デザイン・プレビュー'}
          </Text>
        </View>
        {step === 1 ? (
          <TouchableOpacity
            onPress={() => {
              if (!content.name) {
                Alert.alert('エラー', 'お名前を入力してください');
                return;
              }
              setStep(2);
            }}
          >
            <Text style={styles.saveButton}>次へ</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={handleSave} disabled={loading}>
            <Text style={[styles.saveButton, loading && { opacity: 0.5 }]}>
              {loading ? '保存中' : '完了'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + TAB_BAR_HEIGHT + SCROLL_BOTTOM_EXTRA },
          ]}
          scrollEnabled={!previewDragging}
        >
          {step === 1 ? (
            <>
              {/* Settings Section: Content */}
              <View style={styles.formSection}>
                <Text style={styles.sectionLabel}>プロフィール情報</Text>
                <Text style={styles.profileHint}>
                  マイページで登録した内容がここに反映されます。名刺ごとに変更もできます。
                </Text>

                {/* Avatar Picker */}
                <View style={styles.avatarPickerContainer}>
                  <TouchableOpacity onPress={pickImage} style={styles.avatarPicker}>
                    {content.avatarUrl ? (
                      <Image source={{ uri: content.avatarUrl }} style={styles.avatarPreview} />
                    ) : (
                      <View style={styles.avatarPlaceholder}>
                        <Ionicons name="camera" size={32} color="#94A3B8" />
                        <Text style={styles.avatarPlaceholderText}>写真を選択</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>お名前 <Text style={styles.required}>*</Text></Text>
                  <TextInput 
                    style={styles.input} 
                    placeholder="田中 太郎" 
                    value={content.name}
                    onChangeText={(text) => updateContent('name', text)}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>会社名 / 所属</Text>
                  <TextInput 
                    style={styles.input} 
                    placeholder="株式会社Example" 
                    value={content.company}
                    onChangeText={(text) => updateContent('company', text)}
                  />
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>役職 / 肩書き</Text>
                  <TextInput 
                    style={styles.input} 
                    placeholder="デザイナー" 
                    value={content.title}
                    onChangeText={(text) => updateContent('title', text)}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>自己紹介・コメント</Text>
                  <TextInput 
                    style={[styles.input, styles.textArea]} 
                    placeholder="よろしくお願いします！" 
                    value={content.bio}
                    onChangeText={(text) => updateContent('bio', text)}
                    multiline
                    numberOfLines={3}
                  />
                </View>
              </View>

              {/* Social Links */}
              <View style={styles.formSection}>
                <Text style={styles.sectionLabel}>ソーシャルリンク（任意）</Text>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Instagram (ユーザーID)</Text>
                  <TextInput 
                    style={styles.input} 
                    placeholder="instagram_id" 
                    value={content.socialLinks.instagram}
                    onChangeText={(text) => updateSocials('instagram', text)}
                    autoCapitalize="none"
                  />
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>X / Twitter (ユーザーID)</Text>
                  <TextInput 
                    style={styles.input} 
                    placeholder="x_id" 
                    value={content.socialLinks.x}
                    onChangeText={(text) => updateSocials('x', text)}
                    autoCapitalize="none"
                  />
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>GitHub (ユーザーID)</Text>
                  <TextInput 
                    style={styles.input} 
                    placeholder="github_id" 
                    value={content.socialLinks.github}
                    onChangeText={(text) => updateSocials('github', text)}
                    autoCapitalize="none"
                  />
                </View>
              </View>

              {/* Contact Info */}
              <View style={styles.formSection}>
                <Text style={styles.sectionLabel}>連絡先</Text>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>メールアドレス</Text>
                  <TextInput 
                    style={styles.input} 
                    placeholder="email@example.com" 
                    value={content.email}
                    onChangeText={(text) => updateContent('email', text)}
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>電話番号</Text>
                  <TextInput 
                    style={styles.input} 
                    placeholder="090-1234-5678" 
                    value={content.phone}
                    onChangeText={(text) => updateContent('phone', text)}
                    keyboardType="phone-pad"
                  />
                </View>
              </View>

              {/* Settings Section: Management Name */}
              <View style={styles.formSection}>
                <Text style={styles.sectionLabel}>管理用設定</Text>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>カード管理名</Text>
                  <TextInput 
                    style={styles.input} 
                    placeholder="例: 仕事用、プライベート" 
                    value={cardName}
                    onChangeText={setCardName}
                  />
                </View>
              </View>
            </>
          ) : (
            <>
              {/* プレビュー（上から1番目） */}
              <Text style={styles.sectionLabel}>プレビュー</Text>
              <View style={styles.previewContainer}>
                <EditableCardPreview
                  theme={currentTheme}
                  profileData={{
                    name: content.name,
                    company: content.company,
                    title: content.title,
                    bio: content.bio,
                    phone: content.phone,
                    email: content.email,
                    avatarUrl: content.avatarUrl,
                    socialLinks: content.socialLinks,
                  }}
                  visibilityRules={visibilityRules}
                  layoutElements={layoutElements}
                  onLayoutChange={handleLayoutChange}
                  onElementResize={(id, patch) => setElementPatch(id, patch)}
                  onDragStateChange={setPreviewDragging}
                  selectedElementId={selectedElementId}
                  onSelectElementId={(id) => setSelectedElementId(id)}
                  cardWidth={contentWidth}
                />
              </View>

              {/* 編集（2番目） */}
              <View style={styles.formSection}>
                <Text style={styles.sectionLabel}>編集</Text>
                <View style={styles.controlsRow}>
                  <Text style={styles.controlHint}>
                    選択中: {selectedElement ? elementLabel(selectedElement.type, selectedElement) : '—'}
                  </Text>
                  <TouchableOpacity onPress={() => setStep(1)} style={styles.secondaryButton}>
                    <Text style={styles.secondaryButtonText}>入力に戻る</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.controlSubHint}>カード上の要素をタップ/ドラッグすると選択できます</Text>

                {selectedElement ? (
                  <View style={{ gap: 12, marginTop: 12 }}>
                    {/* Font controls for text-ish elements */}
                    {['name', 'company', 'bio', 'phone', 'email'].includes(selectedElement.type) ? (
                      <View style={styles.controlBlock}>
                        <Text style={styles.controlLabel}>文字サイズ</Text>
                        <View style={styles.stepperRow}>
                          <TouchableOpacity
                            style={styles.stepperButton}
                            onPress={() =>
                              setElementPatch(selectedElement.id, {
                                fontSize: Math.max(10, (selectedElement.fontSize || 14) - 1),
                              })
                            }
                          >
                            <Text style={styles.stepperButtonText}>−</Text>
                          </TouchableOpacity>
                          <Text style={styles.stepperValue}>{selectedElement.fontSize || 14}</Text>
                          <TouchableOpacity
                            style={styles.stepperButton}
                            onPress={() =>
                              setElementPatch(selectedElement.id, {
                                fontSize: Math.min(30, (selectedElement.fontSize || 14) + 1),
                              })
                            }
                          >
                            <Text style={styles.stepperButtonText}>＋</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : null}

                    {/* Avatar controls */}
                    {selectedElement.type === 'avatar' ? (
                      <>
                        <View style={styles.controlBlock}>
                          <Text style={styles.controlLabel}>アイコンサイズ</Text>
                          <View style={styles.stepperRow}>
                            <TouchableOpacity
                              style={styles.stepperButton}
                              onPress={() =>
                                setElementPatch(selectedElement.id, {
                                  size: Math.max(40, (selectedElement.size || 64) - 4),
                                })
                              }
                            >
                              <Text style={styles.stepperButtonText}>−</Text>
                            </TouchableOpacity>
                            <Text style={styles.stepperValue}>{selectedElement.size || 64}</Text>
                            <TouchableOpacity
                              style={styles.stepperButton}
                              onPress={() =>
                                setElementPatch(selectedElement.id, {
                                  size: Math.min(96, (selectedElement.size || 64) + 4),
                                })
                              }
                            >
                              <Text style={styles.stepperButtonText}>＋</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                        <View style={styles.controlBlock}>
                          <Text style={styles.controlLabel}>アイコン形状</Text>
                          <View style={styles.pillRow}>
                            {[
                              { key: 'circle', label: '丸' },
                              { key: 'rounded', label: '角丸' },
                              { key: 'square', label: '四角' },
                            ].map((opt) => (
                              <TouchableOpacity
                                key={opt.key}
                                onPress={() => setElementPatch(selectedElement.id, { shape: opt.key as any })}
                                style={[
                                  styles.pill,
                                  selectedElement.shape === opt.key && styles.pillSelected,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.pillText,
                                    selectedElement.shape === opt.key && styles.pillTextSelected,
                                  ]}
                                >
                                  {opt.label}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </View>
                      </>
                    ) : null}

                    {/* Social icon size */}
                    {selectedElement.type === 'socials' ? (
                      <View style={styles.controlBlock}>
                        <Text style={styles.controlLabel}>SNSアイコンサイズ</Text>
                        <View style={styles.stepperRow}>
                          <TouchableOpacity
                            style={styles.stepperButton}
                            onPress={() =>
                              setElementPatch(selectedElement.id, {
                                size: Math.max(14, (selectedElement.size || 20) - 1),
                              })
                            }
                          >
                            <Text style={styles.stepperButtonText}>−</Text>
                          </TouchableOpacity>
                          <Text style={styles.stepperValue}>{selectedElement.size || 20}</Text>
                          <TouchableOpacity
                            style={styles.stepperButton}
                            onPress={() =>
                              setElementPatch(selectedElement.id, {
                                size: Math.min(32, (selectedElement.size || 20) + 1),
                              })
                            }
                          >
                            <Text style={styles.stepperButtonText}>＋</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : null}

                    {/* Stamp controls */}
                    {selectedElement.type === 'stamp' ? (
                      <>
                        <View style={styles.controlBlock}>
                          <Text style={styles.controlLabel}>スタンプサイズ</Text>
                          <View style={styles.stepperRow}>
                            <TouchableOpacity
                              style={styles.stepperButton}
                              onPress={() =>
                                setElementPatch(selectedElement.id, {
                                  size: Math.max(18, (selectedElement.size || 30) - 2),
                                })
                              }
                            >
                              <Text style={styles.stepperButtonText}>−</Text>
                            </TouchableOpacity>
                            <Text style={styles.stepperValue}>{selectedElement.size || 30}</Text>
                            <TouchableOpacity
                              style={styles.stepperButton}
                              onPress={() =>
                                setElementPatch(selectedElement.id, {
                                  size: Math.min(60, (selectedElement.size || 30) + 2),
                                })
                              }
                            >
                              <Text style={styles.stepperButtonText}>＋</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                        <TouchableOpacity onPress={deleteSelectedElement} style={styles.dangerButton}>
                          <Ionicons name="trash-outline" size={18} color="#FFFFFF" />
                          <Text style={styles.dangerButtonText}>このスタンプを削除</Text>
                        </TouchableOpacity>
                      </>
                    ) : null}

                    {/* Shape controls（線・丸・三角・四角・星） */}
                    {selectedElement.type.startsWith('shape_') ? (
                      <>
                        <Text style={styles.controlSubHint}>
                          プレビュー上で図形を選択すると枠とハンドルが表示されます。角をドラッグするとアスペクト比固定、辺をドラッグするとその方向のみリサイズできます。
                        </Text>
                        <View style={styles.controlBlock}>
                          <Text style={styles.controlLabel}>角度（度）</Text>
                          <View style={styles.stepperRow}>
                            <TouchableOpacity
                              style={styles.stepperButton}
                              onPress={() =>
                                setElementPatch(selectedElement.id, {
                                  shapeAngle: ((selectedElement.shapeAngle ?? 0) - 15 + 360) % 360,
                                })
                              }
                            >
                              <Text style={styles.stepperButtonText}>−</Text>
                            </TouchableOpacity>
                            <Text style={styles.stepperValue}>{Math.round(selectedElement.shapeAngle ?? 0)}°</Text>
                            <TouchableOpacity
                              style={styles.stepperButton}
                              onPress={() =>
                                setElementPatch(selectedElement.id, {
                                  shapeAngle: ((selectedElement.shapeAngle ?? 0) + 15) % 360,
                                })
                              }
                            >
                              <Text style={styles.stepperButtonText}>＋</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                        <View style={styles.controlBlock}>
                          <Text style={styles.controlLabel}>色</Text>
                          <TouchableOpacity
                            onPress={() => {
                              setColorPickerHex(selectedElement.shapeColor ?? '#1E293B');
                              setShowColorPicker(true);
                            }}
                            style={styles.colorPickerButton}
                          >
                            <View style={[styles.colorPickerPreview, { backgroundColor: selectedElement.shapeColor ?? '#1E293B' }]} />
                            <Text style={styles.colorPickerButtonText}>色を選択（カラーピッカー）</Text>
                            <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
                          </TouchableOpacity>
                        </View>
                        <TouchableOpacity onPress={deleteSelectedElement} style={styles.dangerButton}>
                          <Ionicons name="trash-outline" size={18} color="#FFFFFF" />
                          <Text style={styles.dangerButtonText}>この図形を削除</Text>
                        </TouchableOpacity>
                      </>
                    ) : null}
                  </View>
                ) : null}
              </View>

              {/* デザイン（3番目） */}
              <View style={styles.formSection}>
                <Text style={styles.sectionLabel}>デザイン</Text>
                <Text style={styles.controlSubHint}>テーマとフォントを選べます</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.themeList}>
                  {THEMES.map((item, index) => (
                    <TouchableOpacity 
                      key={index} 
                      style={[
                        styles.themeOption, 
                        selectedThemeIndex === index && styles.themeOptionSelected,
                        { backgroundColor: item.theme.backgroundColor }
                      ]}
                      onPress={() => setSelectedThemeIndex(index)}
                    >
                      <View style={[styles.colorDot, { backgroundColor: item.theme.accentColor }]} />
                      <Text style={[
                        styles.themeName, 
                        { color: item.theme.textColor }
                      ]}>{item.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <View style={{ marginTop: 16 }}>
                  <Text style={styles.controlLabel}>フォント</Text>
                  <View style={styles.pillRow}>
                    {[
                      { key: 'system', label: '標準' },
                      { key: 'serif', label: 'セリフ' },
                      { key: 'mono', label: '等幅' },
                    ].map((opt) => (
                      <TouchableOpacity
                        key={opt.key}
                        onPress={() => setFontKey(opt.key as FontKey)}
                        style={[styles.pill, fontKey === opt.key && styles.pillSelected]}
                      >
                        <Text style={[styles.pillText, fontKey === opt.key && styles.pillTextSelected]}>
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>

              {/* 線・図形 */}
              <View style={styles.formSection}>
                <Text style={styles.sectionLabel}>線・図形</Text>
                <Text style={styles.controlSubHint}>
                  タップで追加。何本・何個でも追加できます。配置はドラッグで移動、選択して大きさ・色・角度を変更できます。
                </Text>
                <View style={styles.shapeButtonRow}>
                  {[
                    { kind: 'shape_line' as const, label: '線', icon: 'remove-outline' },
                    { kind: 'shape_circle' as const, label: '丸', icon: 'ellipse-outline' },
                    { kind: 'shape_triangle' as const, label: '三角', icon: 'triangle-outline' },
                    { kind: 'shape_rect' as const, label: '四角', icon: 'square-outline' },
                    { kind: 'shape_star' as const, label: '星', icon: 'star-outline' },
                  ].map(({ kind, label, icon }) => (
                    <TouchableOpacity
                      key={kind}
                      onPress={() => addShape(kind)}
                      style={styles.shapeButton}
                      accessibilityLabel={`図形追加: ${label}`}
                    >
                      <Ionicons name={icon as any} size={24} color="#64748B" />
                      <Text style={styles.shapeButtonLabel}>{label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Stamps */}
              <View style={styles.formSection}>
                <Text style={styles.sectionLabel}>スタンプ</Text>
                <Text style={styles.controlSubHint}>
                  {stampCount} 個（タップで追加。無制限。配置はドラッグで自由に変更できます）
                </Text>
                <View style={styles.stampGrid}>
                  {STAMPS.map((s) => (
                    <TouchableOpacity
                      key={s.id}
                      onPress={() => addStamp(s.id)}
                      style={styles.stampItem}
                      accessibilityLabel={`スタンプ追加: ${getStampLabel(s.id)}`}
                    >
                      <View style={styles.stampPreviewBadge}>
                        <Ionicons name={s.icon as any} size={20} color="#64748B" />
                      </View>
                      <Text style={styles.stampLabel} numberOfLines={1}>{s.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* カラーピッカーモーダル */}
      <Modal visible={showColorPicker} transparent animationType="fade">
        <View style={styles.colorPickerOverlay}>
          <View style={styles.colorPickerModal}>
            <Text style={styles.colorPickerTitle}>色を選択</Text>
            <View style={styles.colorPickerPreviewRow}>
              <View style={[styles.colorPickerPreviewLarge, { backgroundColor: /^#[0-9A-Fa-f]{6}$/.test(colorPickerHex) ? colorPickerHex : '#1E293B' }]} />
              <TextInput
                style={styles.colorPickerHexInput}
                value={colorPickerHex}
                onChangeText={(t) => setColorPickerHex(t.startsWith('#') ? t : '#' + t)}
                placeholder="#000000"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                maxLength={7}
              />
            </View>
            <ScrollView style={styles.colorPickerPresetScroll} contentContainerStyle={styles.colorPickerPresetGrid}>
              {[
                '#1E293B', '#334155', '#475569', '#64748B', '#94A3B8', '#CBD5E1', '#F1F5F9', '#FFFFFF',
                '#0EA5E9', '#0284C7', '#0369A1', '#38BDF8', '#7DD3FC', '#BAE6FD', '#E0F2FE', '#F0F9FF',
                '#16A34A', '#15803D', '#166534', '#22C55E', '#4ADE80', '#86EFAC', '#BBF7D0', '#DCFCE7',
                '#E11D48', '#BE123C', '#9F1239', '#F43F5E', '#FB7185', '#FDA4AF', '#FECDD3', '#FFE4E6',
                '#F59E0B', '#D97706', '#B45309', '#FBBF24', '#FCD34D', '#FDE68A', '#FEF3C7', '#FFFBEB',
                '#8B5CF6', '#7C3AED', '#6D28D9', '#A78BFA', '#C4B5FD', '#DDD6FE', '#EDE9FE', '#F5F3FF',
                '#EC4899', '#DB2777', '#BE185D', '#F472B6', '#F9A8D4', '#FBCFE8', '#FCE7F3', '#FDF2F8',
                '#14B8A6', '#0D9488', '#0F766E', '#2DD4BF', '#5EEAD4', '#99F6E4', '#CCFBF1', '#F0FDFA',
              ].map((hex) => (
                <TouchableOpacity
                  key={hex}
                  onPress={() => setColorPickerHex(hex)}
                  style={[
                    styles.colorPickerPresetDot,
                    { backgroundColor: hex },
                    colorPickerHex.toUpperCase() === hex.toUpperCase() && styles.colorPickerPresetDotSelected,
                  ]}
                />
              ))}
            </ScrollView>
            <View style={styles.colorPickerActions}>
              <TouchableOpacity onPress={() => setShowColorPicker(false)} style={styles.colorPickerCancelBtn}>
                <Text style={styles.colorPickerCancelText}>キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  let hex = colorPickerHex.trim();
                  if (!hex.startsWith('#')) hex = '#' + hex;
                  if (selectedElementId && /^#[0-9A-Fa-f]{6}$/.test(hex)) {
                    setElementPatch(selectedElementId, { shapeColor: hex });
                  }
                  setShowColorPicker(false);
                }}
                style={styles.colorPickerOkBtn}
              >
                <Text style={styles.colorPickerOkText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function elementLabel(type: any, el: any) {
  switch (type) {
    case 'avatar':
      return 'アイコン';
    case 'name':
      return '名前';
    case 'company':
      return '会社/肩書';
    case 'bio':
      return '自己紹介';
    case 'phone':
      return '電話番号';
    case 'email':
      return 'メール';
    case 'socials':
      return 'SNS';
    case 'stamp':
      return `スタンプ（${getStampLabel(el?.stampId)}）`;
    case 'shape_line':
      return '線';
    case 'shape_circle':
      return '丸';
    case 'shape_triangle':
      return '三角';
    case 'shape_rect':
      return '四角';
    case 'shape_star':
      return '星';
    default:
      return String(type || '要素');
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerCenter: {
    alignItems: 'center',
  },
  stepLabel: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  saveButton: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0EA5E9',
    padding: 8,
  },
  content: {
    padding: 24,
    paddingBottom: 40,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#64748B',
    marginBottom: 16,
    marginTop: 8,
  },
  profileHint: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 12,
  },
  previewContainer: {
    marginBottom: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  formSection: {
    marginBottom: 32,
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 8,
  },
  required: {
    color: '#EF4444',
  },
  input: {
    backgroundColor: '#F8FAFC',
    height: 48,
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    fontSize: 16,
    color: '#1E293B',
  },
  textArea: {
    height: 96,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  themeList: {
    flexDirection: 'row',
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  themeOption: {
    width: 100,
    height: 80,
    borderRadius: 12,
    padding: 12,
    marginRight: 12,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    justifyContent: 'space-between',
  },
  themeOptionSelected: {
    borderColor: '#0EA5E9',
    backgroundColor: '#F0F9FF',
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  themeName: {
    fontSize: 12,
    fontWeight: '600',
  },
  avatarPickerContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarPicker: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  avatarPlaceholder: {
    alignItems: 'center',
  },
  avatarPlaceholderText: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 4,
  },
  avatarPreview: {
    width: '100%',
    height: '100%',
  },

  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  controlHint: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
    flex: 1,
  },
  controlSubHint: {
    fontSize: 12,
    color: '#64748B',
    marginTop: -8,
  },
  controlBlock: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
  },
  controlLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepperButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperButtonText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0EA5E9',
  },
  stepperValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    width: 48,
    textAlign: 'center',
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  pillSelected: {
    backgroundColor: '#F0F9FF',
    borderColor: '#0EA5E9',
  },
  pillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  pillTextSelected: {
    color: '#0284C7',
  },
  secondaryButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  secondaryButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#EF4444',
    paddingVertical: 12,
    borderRadius: 12,
  },
  dangerButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  stampGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 12,
  },
  stampItem: {
    width: '22%',
    minWidth: 72,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stampLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  stampPreviewBadge: {
    marginBottom: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shapeButtonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
  },
  shapeButton: {
    minWidth: 64,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shapeButtonLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 4,
  },
  colorPresetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  colorPresetDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorPresetDotSelected: {
    borderColor: '#1E293B',
    borderWidth: 3,
  },
  colorPickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  colorPickerPreview: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  colorPickerButtonText: {
    flex: 1,
    fontSize: 15,
    color: '#1E293B',
    fontWeight: '600',
  },
  colorPickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  colorPickerModal: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    maxHeight: '80%',
  },
  colorPickerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 16,
    textAlign: 'center',
  },
  colorPickerPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  colorPickerPreviewLarge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  colorPickerHexInput: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    color: '#1E293B',
  },
  colorPickerPresetScroll: {
    maxHeight: 220,
  },
  colorPickerPresetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingVertical: 8,
  },
  colorPickerPresetDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorPickerPresetDotSelected: {
    borderColor: '#1E293B',
    borderWidth: 3,
  },
  colorPickerActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  colorPickerCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  colorPickerCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748B',
  },
  colorPickerOkBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#0EA5E9',
    alignItems: 'center',
  },
  colorPickerOkText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
