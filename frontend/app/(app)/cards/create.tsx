import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../../context/AuthContext';
import Card, { CardTheme, DEFAULT_DRAGGABLE_LAYOUT } from '../../../components/Card';
import EditableCardPreview from '../../../components/EditableCardPreview';
import { Ionicons } from '@expo/vector-icons';
import { API_URL } from '../../../constants/Config';
import * as ImagePicker from 'expo-image-picker';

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

export default function CreateCardScreen() {
  const router = useRouter();
  const { user, token } = useAuth();
  
  const [cardName, setCardName] = useState('マイ名刺'); // Internal management name
  const [selectedThemeIndex, setSelectedThemeIndex] = useState(0);
  const [loading, setLoading] = useState(false);

  // Content Fields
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

  const [visibilityRules, setVisibilityRules] = useState({
    showCompany: true,
    showPhone: true,
    showEmail: true,
  });

  const [layoutElements, setLayoutElements] = useState(DEFAULT_DRAGGABLE_LAYOUT);
  const [previewDragging, setPreviewDragging] = useState(false);
  const handleLayoutChange = useCallback((elements: typeof layoutElements) => {
    setLayoutElements(elements);
  }, []);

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
        theme: THEMES[selectedThemeIndex].theme,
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
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.title}>カード作成</Text>
        <TouchableOpacity onPress={handleSave} disabled={loading}>
          <Text style={[styles.saveButton, loading && { opacity: 0.5 }]}>
            {loading ? '保存中' : '完了'}
          </Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          scrollEnabled={!previewDragging}
        >
          
          {/* Settings Section: Content */}
          <View style={styles.formSection}>
            <Text style={styles.sectionLabel}>プロフィール情報</Text>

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

          {/* Preview（ドラッグで移動・ピンチでサイズ変更） */}
          <Text style={styles.sectionLabel}>プレビュー</Text>
          <View style={styles.previewContainer}>
            <EditableCardPreview
              theme={THEMES[selectedThemeIndex].theme}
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
              onDragStateChange={setPreviewDragging}
            />
          </View>

          {/* Theme Selection */}
          <View style={styles.formSection}>
            <Text style={styles.sectionLabel}>テーマ設定</Text>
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
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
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
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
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
  previewContainer: {
    marginBottom: 32,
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
});
