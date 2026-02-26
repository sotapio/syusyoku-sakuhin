import { View, Text, StyleSheet, Image, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export type CardElement = {
  type: 'text' | 'image' | 'link' | 'social' | 'spacer';
  content?: string;
  style?: any;
  icon?: string;
  link?: string;
  id: string;
};

/** ドラッグで配置する要素。x,y,width,height はカード内の割合（0-100） */
export type DraggableLayoutElement = {
  id: string;
  type: 'avatar' | 'name' | 'company' | 'bio' | 'phone' | 'socials';
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize?: number;
};

export const DEFAULT_DRAGGABLE_LAYOUT: DraggableLayoutElement[] = [
  { id: 'avatar', type: 'avatar', x: 5, y: 5, width: 22, height: 22, fontSize: 14 },
  { id: 'name', type: 'name', x: 32, y: 5, width: 63, height: 12, fontSize: 20 },
  { id: 'company', type: 'company', x: 32, y: 18, width: 63, height: 10, fontSize: 14 },
  { id: 'bio', type: 'bio', x: 5, y: 30, width: 90, height: 22, fontSize: 13 },
  { id: 'phone', type: 'phone', x: 5, y: 55, width: 90, height: 10, fontSize: 14 },
  { id: 'socials', type: 'socials', x: 5, y: 68, width: 90, height: 18, fontSize: 14 },
];

export type CardTheme = {
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
  gradient?: string[];
  fontFamily?: string;
};

function isDraggableLayout(
  elements: CardElement[] | DraggableLayoutElement[]
): elements is DraggableLayoutElement[] {
  if (!Array.isArray(elements) || elements.length === 0) return false;
  const first = elements[0] as Record<string, unknown>;
  return typeof first.x === 'number' && typeof first.width === 'number';
}

type CardProps = {
  layout: { elements: CardElement[] | DraggableLayoutElement[] };
  theme: CardTheme;
  profileData: any; // Full profile data
  visibilityRules: any; // { showPhone: boolean, etc }
  editable?: boolean;
};

function Card({ layout, theme, profileData, visibilityRules, editable = false }: CardProps) {
  const textColor = theme.textColor || '#000000';
  const accentColor = theme.accentColor || '#0EA5E9';
  const visible = {
    showCompany: visibilityRules?.showCompany ?? true,
    showPhone: visibilityRules?.showPhone ?? true,
    showEmail: visibilityRules?.showEmail ?? true,
  };
  const socials = profileData?.socialLinks || profileData?.socials || {};

  // カスタムレイアウト（ドラッグで配置した要素）で表示
  const elements = layout?.elements;
  if (Array.isArray(elements) && isDraggableLayout(elements)) {
    const draggableElements = elements as DraggableLayoutElement[];
    return (
      <View style={[styles.cardContainer, customLayoutStyles.cardContainer, { backgroundColor: theme.backgroundColor || '#FFFFFF' }]}>
        {theme.gradient ? (
          <LinearGradient
            colors={theme.gradient as [string, string, ...string[]]}
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />
        ) : null}
        <View style={customLayoutStyles.cardAspectWrap}>
          <View style={customLayoutStyles.cardInner}>
          {draggableElements.map((el) => {
            const isTextEl = ['name', 'company', 'bio', 'phone'].includes(el.type);
            const minWidthPct = isTextEl ? 28 : undefined;
            return (
            <View
              key={el.id}
              style={[
                customLayoutStyles.elementBox,
                {
                  left: `${el.x}%`,
                  top: `${el.y}%`,
                  width: `${el.width}%`,
                  height: `${el.height}%`,
                },
                minWidthPct != null && { minWidth: `${minWidthPct}%` },
              ]}
            >
              {el.type === 'avatar' && (
                <View style={[styles.avatarContainer, { borderColor: accentColor }]}>
                  {profileData?.avatarUrl ? (
                    <Image source={{ uri: profileData.avatarUrl }} style={styles.avatar} />
                  ) : (
                    <View style={[styles.avatar, { backgroundColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center' }]}>
                      <Ionicons name="person" size={28} color="#94A3B8" />
                    </View>
                  )}
                </View>
              )}
              {el.type === 'name' && (
                <Text style={[styles.name, { color: textColor, fontSize: el.fontSize || 18 }]} numberOfLines={1}>
                  {profileData?.name || '名前なし'}
                </Text>
              )}
              {el.type === 'company' && (
                <Text style={[styles.company, { color: textColor, fontSize: el.fontSize || 12 }]} numberOfLines={1}>
                  {visible.showCompany && profileData?.company ? [profileData.company, profileData?.title].filter(Boolean).join(' | ') : profileData?.title || ''}
                </Text>
              )}
              {el.type === 'bio' && (
                <Text style={[styles.bio, { color: textColor, fontSize: el.fontSize || 12 }]} numberOfLines={3}>
                  {profileData?.bio || ''}
                </Text>
              )}
              {el.type === 'phone' && visible.showPhone && profileData?.phone && (
                <TouchableOpacity onPress={() => Linking.openURL(`tel:${profileData.phone}`)} style={styles.infoRow}>
                  <Ionicons name="call-outline" size={18} color={accentColor} />
                  <Text style={[styles.infoText, { color: textColor, fontSize: el.fontSize || 12 }]} numberOfLines={1}>{profileData.phone}</Text>
                </TouchableOpacity>
              )}
              {el.type === 'socials' && (
                <View style={styles.socialRow}>
                  {socials.instagram ? (
                    <TouchableOpacity onPress={() => Linking.openURL(`https://instagram.com/${socials.instagram}`)}>
                      <Ionicons name="logo-instagram" size={22} color={textColor} />
                    </TouchableOpacity>
                  ) : null}
                  {socials.x ? (
                    <TouchableOpacity onPress={() => Linking.openURL(`https://x.com/${socials.x}`)}>
                      <Ionicons name="logo-twitter" size={22} color={textColor} />
                    </TouchableOpacity>
                  ) : null}
                  {socials.github ? (
                    <TouchableOpacity onPress={() => Linking.openURL(`https://github.com/${socials.github}`)}>
                      <Ionicons name="logo-github" size={22} color={textColor} />
                    </TouchableOpacity>
                  ) : null}
                  {socials.website ? (
                    <TouchableOpacity onPress={() => Linking.openURL(socials.website)}>
                      <Ionicons name="globe-outline" size={22} color={textColor} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              )}
            </View>
          );
          })}
          </View>
        </View>
      </View>
    );
  }

  const renderContent = () => (
    <View style={styles.cardContent}>
      {/* Avatar */}
      <View style={styles.header}>
        <View style={[styles.avatarContainer, { borderColor: accentColor }]}>
           {profileData?.avatarUrl ? (
             <Image source={{ uri: profileData.avatarUrl }} style={styles.avatar} />
           ) : (
             <View style={[styles.avatar, { backgroundColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center' }]}>
               <Ionicons name="person" size={40} color="#94A3B8" />
             </View>
           )}
        </View>
        
        <View style={styles.headerText}>
          <Text style={[styles.name, { color: textColor }]}>{profileData?.name || '名前なし'}</Text>
          {profileData?.company && visible.showCompany && (
             <Text style={[styles.company, { color: textColor, opacity: 0.7 }]}>
               {profileData.company}
               {profileData?.title ? ` | ${profileData.title}` : ''}
             </Text>
          )}
          {(!profileData?.company || !visible.showCompany) && profileData?.title && (
             <Text style={[styles.company, { color: textColor, opacity: 0.7 }]}>{profileData.title}</Text>
          )}
        </View>
      </View>

      {/* Bio */}
      {profileData?.bio && (
        <Text style={[styles.bio, { color: textColor }]}>{profileData.bio}</Text>
      )}

      {/* Info Rows */}
      <View style={styles.infoSection}>
        {profileData?.phone && visible.showPhone && (
          <TouchableOpacity onPress={() => Linking.openURL(`tel:${profileData.phone}`)} style={styles.infoRow}>
            <Ionicons name="call-outline" size={20} color={accentColor} />
            <Text style={[styles.infoText, { color: textColor }]}>{profileData.phone}</Text>
          </TouchableOpacity>
        )}
        {/* Social Links */}
        <View style={styles.socialRow}>
          {socials.instagram ? (
            <TouchableOpacity onPress={() => Linking.openURL(`https://instagram.com/${socials.instagram}`)}>
              <Ionicons name="logo-instagram" size={24} color={textColor} />
            </TouchableOpacity>
          ) : null}
          {socials.x ? (
             <TouchableOpacity onPress={() => Linking.openURL(`https://x.com/${socials.x}`)}>
              <Ionicons name="logo-twitter" size={24} color={textColor} />
            </TouchableOpacity>
          ) : null}
          {socials.github ? (
             <TouchableOpacity onPress={() => Linking.openURL(`https://github.com/${socials.github}`)}>
              <Ionicons name="logo-github" size={24} color={textColor} />
            </TouchableOpacity>
          ) : null}
          {socials.website ? (
             <TouchableOpacity onPress={() => Linking.openURL(socials.website)}>
              <Ionicons name="globe-outline" size={24} color={textColor} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  );

  return (
    <View style={[styles.cardContainer, { backgroundColor: theme.backgroundColor || '#FFFFFF' }]}>
      {theme.gradient ? (
        <LinearGradient
          colors={theme.gradient as [string, string, ...string[]]}
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
      ) : null}
      
      {renderContent()}
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    borderRadius: 24,
    padding: 24,
    width: '100%',
    // aspectRatio: 1.586, // Removed to allow content to grow
    minHeight: 220,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 8,
    overflow: 'hidden',
  },
  cardContent: {
    flex: 1,
    zIndex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    marginRight: 16,
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  headerText: {
    flex: 1,
  },
  name: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  company: {
    fontSize: 14,
    marginTop: 2,
  },
  bio: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
    opacity: 0.9,
  },
  infoSection: {
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: 14,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 12,
  },
});

// 編集プレビュー(EditableCardPreview)と同じ比率。これで % 指定のレイアウトが正しく描画され見切れない
const CARD_ASPECT = 300 / 420;

const customLayoutStyles = StyleSheet.create({
  cardContainer: {
    minHeight: undefined,
  },
  cardAspectWrap: {
    width: '100%',
    aspectRatio: CARD_ASPECT,
  },
  cardInner: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  elementBox: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
});

export default Card;
export { Card };
