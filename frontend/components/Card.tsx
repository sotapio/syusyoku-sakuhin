import { View, Text, StyleSheet, Image, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Line, Circle, Rect, Polygon } from 'react-native-svg';
import { STAMPS } from '../constants/Stamps';

export type CardElement = {
  type: 'text' | 'image' | 'link' | 'social' | 'spacer';
  content?: string;
  style?: any;
  icon?: string;
  link?: string;
  id: string;
};

/** 図形の種類（線・丸・三角・四角・星） */
export type ShapeKind = 'shape_line' | 'shape_circle' | 'shape_triangle' | 'shape_rect' | 'shape_star';

/** ドラッグで配置する要素。x,y,width,height はカード内の割合（0-100） */
export type DraggableLayoutElement = {
  id: string;
  type: 'avatar' | 'name' | 'company' | 'bio' | 'phone' | 'email' | 'socials' | 'stamp' | ShapeKind;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize?: number;
  /** avatar / socials / stamp で使用するサイズ(px) */
  size?: number;
  /** avatar: 形状 */
  shape?: 'circle' | 'rounded' | 'square';
  /** stamp: 参照ID */
  stampId?: string;
  /** 図形（shape_*）: 色 */
  shapeColor?: string;
  /** 図形: 回転角度（度） */
  shapeAngle?: number;
};

export const DEFAULT_DRAGGABLE_LAYOUT: DraggableLayoutElement[] = [
  { id: 'avatar', type: 'avatar', x: 5, y: 5, width: 22, height: 22, fontSize: 14, size: 64, shape: 'circle' },
  { id: 'name', type: 'name', x: 32, y: 5, width: 63, height: 12, fontSize: 20 },
  { id: 'company', type: 'company', x: 32, y: 18, width: 63, height: 10, fontSize: 14 },
  { id: 'bio', type: 'bio', x: 5, y: 30, width: 90, height: 22, fontSize: 13 },
  { id: 'phone', type: 'phone', x: 5, y: 55, width: 90, height: 10, fontSize: 14 },
  { id: 'email', type: 'email', x: 5, y: 63, width: 90, height: 10, fontSize: 14 },
  { id: 'socials', type: 'socials', x: 5, y: 74, width: 90, height: 18, fontSize: 14, size: 20 },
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

/** 図形要素の描画（線・丸・三角・四角・星）。親Viewがサイズを持つ想定 */
function ShapeElement({
  el,
  textColor,
}: {
  el: DraggableLayoutElement;
  textColor: string;
}) {
  const color = el.shapeColor ?? textColor;
  const angle = el.shapeAngle ?? 0;
  const isShape = el.type.startsWith('shape_');
  if (!isShape) return null;

  const viewBox = '0 0 100 100';
  const strokeWidth = el.type === 'shape_line' ? 12 : 3;

  return (
    <View style={[{ flex: 1, transform: [{ rotate: `${angle}deg` }] }]}>
      <Svg width="100%" height="100%" viewBox={viewBox} preserveAspectRatio="none">
        {el.type === 'shape_line' && (
          <Line x1={0} y1={50} x2={100} y2={50} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        )}
        {el.type === 'shape_circle' && (
          <Circle cx={50} cy={50} r={45} stroke={color} strokeWidth={strokeWidth} fill="transparent" />
        )}
        {el.type === 'shape_rect' && (
          <Rect x={5} y={5} width={90} height={90} stroke={color} strokeWidth={strokeWidth} fill="transparent" />
        )}
        {el.type === 'shape_triangle' && (
          <Polygon points="50,8 92,92 8,92" stroke={color} strokeWidth={strokeWidth} fill="transparent" />
        )}
        {el.type === 'shape_star' && (
          <Polygon
            points="50,5 61,38 96,38 68,58 79,92 50,72 21,92 32,58 4,38 39,38"
            stroke={color}
            strokeWidth={strokeWidth}
            fill="transparent"
          />
        )}
      </Svg>
    </View>
  );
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
  const fontFamilyStyle = theme.fontFamily ? { fontFamily: theme.fontFamily } : null;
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
            const avatarSize = el.size || 64;
            const avatarRadius =
              el.shape === 'square' ? 0 : el.shape === 'rounded' ? Math.round(avatarSize * 0.22) : 999;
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
              ]}
            >
              {el.type === 'avatar' && (
                <View
                  style={[
                    customLayoutStyles.avatarBox,
                    { borderColor: accentColor, borderRadius: avatarRadius },
                  ]}
                >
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
                <Text style={[styles.name, fontFamilyStyle, { color: textColor, fontSize: el.fontSize || 18 }]} numberOfLines={1}>
                  {profileData?.name || '名前なし'}
                </Text>
              )}
              {el.type === 'company' && (
                <Text style={[styles.company, fontFamilyStyle, { color: textColor, fontSize: el.fontSize || 12, opacity: 0.85 }]} numberOfLines={1}>
                  {visible.showCompany && profileData?.company ? [profileData.company, profileData?.title].filter(Boolean).join(' | ') : profileData?.title || ''}
                </Text>
              )}
              {el.type === 'bio' && (
                <Text style={[styles.bio, fontFamilyStyle, { color: textColor, fontSize: el.fontSize || 12, opacity: 0.9 }]} numberOfLines={4}>
                  {profileData?.bio || ''}
                </Text>
              )}
              {el.type === 'phone' && visible.showPhone && profileData?.phone && (
                <TouchableOpacity onPress={() => Linking.openURL(`tel:${profileData.phone}`)} style={customLayoutStyles.infoRow}>
                  <Ionicons name="call-outline" size={16} color={accentColor} />
                  <Text style={[styles.infoText, fontFamilyStyle, { color: textColor, fontSize: el.fontSize || 12 }]} numberOfLines={1}>{profileData.phone}</Text>
                </TouchableOpacity>
              )}
              {el.type === 'email' && visible.showEmail && profileData?.email && (
                <TouchableOpacity onPress={() => Linking.openURL(`mailto:${profileData.email}`)} style={customLayoutStyles.infoRow}>
                  <Ionicons name="mail-outline" size={16} color={accentColor} />
                  <Text style={[styles.infoText, fontFamilyStyle, { color: textColor, fontSize: el.fontSize || 12 }]} numberOfLines={1}>{profileData.email}</Text>
                </TouchableOpacity>
              )}
              {el.type === 'socials' && (
                <View style={customLayoutStyles.socialRow}>
                  {socials.instagram ? (
                    <TouchableOpacity onPress={() => Linking.openURL(`https://instagram.com/${socials.instagram}`)}>
                      <Ionicons name="logo-instagram" size={el.size || 20} color={textColor} />
                    </TouchableOpacity>
                  ) : null}
                  {socials.x ? (
                    <TouchableOpacity onPress={() => Linking.openURL(`https://x.com/${socials.x}`)}>
                      <Ionicons name="logo-twitter" size={el.size || 20} color={textColor} />
                    </TouchableOpacity>
                  ) : null}
                  {socials.github ? (
                    <TouchableOpacity onPress={() => Linking.openURL(`https://github.com/${socials.github}`)}>
                      <Ionicons name="logo-github" size={el.size || 20} color={textColor} />
                    </TouchableOpacity>
                  ) : null}
                  {socials.website ? (
                    <TouchableOpacity onPress={() => Linking.openURL(socials.website)}>
                      <Ionicons name="globe-outline" size={el.size || 20} color={textColor} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              )}
              {el.type === 'stamp' && (
                <View
                  style={[
                    styles.stampBadge,
                  ]}
                >
                  {(() => {
                    const c = STAMPS.find((s) => s.id === el.stampId) ?? STAMPS[0];
                    if (!c) return null;
                    return (
                      <Ionicons
                        name={c.icon as any}
                        size={el.size || 24}
                        color={textColor}
                      />
                    );
                  })()}
                </View>
              )}
              {el.type.startsWith('shape_') && (
                <ShapeElement el={el} textColor={textColor} />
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
          <Text style={[styles.name, fontFamilyStyle, { color: textColor }]}>{profileData?.name || '名前なし'}</Text>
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
        <Text style={[styles.bio, fontFamilyStyle, { color: textColor }]}>{profileData.bio}</Text>
      )}

      {/* Info Rows */}
      <View style={styles.infoSection}>
        {profileData?.phone && visible.showPhone && (
          <TouchableOpacity onPress={() => Linking.openURL(`tel:${profileData.phone}`)} style={styles.infoRow}>
            <Ionicons name="call-outline" size={20} color={accentColor} />
            <Text style={[styles.infoText, fontFamilyStyle, { color: textColor }]}>{profileData.phone}</Text>
          </TouchableOpacity>
        )}
        {profileData?.email && visible.showEmail && (
          <TouchableOpacity onPress={() => Linking.openURL(`mailto:${profileData.email}`)} style={styles.infoRow}>
            <Ionicons name="mail-outline" size={20} color={accentColor} />
            <Text style={[styles.infoText, fontFamilyStyle, { color: textColor }]}>{profileData.email}</Text>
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
  stampText: {
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  socialRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 12,
  },
  stampBadge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// 編集プレビュー(EditableCardPreview)と同じ比率。ホームとプレビューで縦横を統一
export const CARD_ASPECT = 300 / 420; // 300 : 420

const customLayoutStyles = StyleSheet.create({
  cardContainer: {
    minHeight: undefined,
    padding: 0, // プレビューと同じ比率で見切れないように余白なし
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
  avatarBox: {
    width: '100%',
    height: '100%',
    borderWidth: 2,
    overflow: 'hidden',
  },
  // プレビュー(EditableCardPreview)と同じ間隔・スタイル
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
});

export default Card;
export { Card };
