import React, { useCallback, useRef, useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  PanResponder,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { CardTheme } from './Card';
import type { DraggableLayoutElement } from './Card';
import { STAMPS } from '../constants/Stamps';

const CARD_WIDTH = 300;
const CARD_HEIGHT = 420;

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

type EditableCardPreviewProps = {
  theme: CardTheme;
  profileData: {
    name?: string;
    company?: string;
    title?: string;
    bio?: string;
    phone?: string;
    email?: string;
    avatarUrl?: string | null;
    socialLinks?: Record<string, string>;
  };
  visibilityRules: {
    showCompany?: boolean;
    showPhone?: boolean;
    showEmail?: boolean;
  };
  layoutElements: DraggableLayoutElement[];
  onLayoutChange: (elements: DraggableLayoutElement[]) => void;
  /** ドラッグ開始/終了時に呼ぶ（親で ScrollView の scrollEnabled を切り替える用） */
  onDragStateChange?: (active: boolean) => void;
  /** タップ/ドラッグ開始した要素を選択扱いにする */
  onSelectElementId?: (id: string) => void;
  selectedElementId?: string | null;
};

/** 要素の見た目だけを描画（計測用・表示用の両方で使用） */
function ElementContent({
  el,
  theme,
  profileData,
  visibilityRules,
}: {
  el: DraggableLayoutElement;
  theme: CardTheme;
  profileData: EditableCardPreviewProps['profileData'];
  visibilityRules: EditableCardPreviewProps['visibilityRules'];
}) {
  const textColor = theme.textColor || '#000000';
  const accentColor = theme.accentColor || '#0EA5E9';
  const fontFamilyStyle = theme.fontFamily ? { fontFamily: theme.fontFamily } : null;
  switch (el.type) {
    case 'avatar':
      const avatarSize = el.size || 64;
      const avatarRadius =
        el.shape === 'square' ? 0 : el.shape === 'rounded' ? Math.round(avatarSize * 0.22) : 999;
      return (
        <View
          style={[
            styles.avatarWrap,
            { borderColor: accentColor, width: avatarSize, height: avatarSize, borderRadius: avatarRadius },
          ]}
        >
          {profileData?.avatarUrl ? (
            <Image
              source={{ uri: profileData.avatarUrl }}
              style={styles.avatarImg}
            />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person" size={24} color="#94A3B8" />
            </View>
          )}
        </View>
      );
    case 'name':
      return (
        <View style={styles.textRowWrap}>
          <Text
            style={[
              styles.nameText,
              fontFamilyStyle,
              { color: textColor, fontSize: el.fontSize || 18 },
            ]}
            numberOfLines={1}
          >
            {profileData?.name || '名前'}
          </Text>
        </View>
      );
    case 'company':
      return (
        <View style={styles.textRowWrap}>
          <Text
            style={[
              styles.companyText,
              fontFamilyStyle,
              { color: textColor, fontSize: el.fontSize || 12 },
            ]}
            numberOfLines={1}
          >
            {visibilityRules?.showCompany !== false && profileData?.company
              ? [profileData.company, profileData?.title]
                  .filter(Boolean)
                  .join(' | ')
              : profileData?.title || '肩書き'}
          </Text>
        </View>
      );
    case 'bio':
      return (
        <View style={styles.textBlockWrap}>
          <Text
            style={[
              styles.bioText,
              fontFamilyStyle,
              { color: textColor, fontSize: el.fontSize || 12 },
            ]}
            numberOfLines={4}
          >
            {profileData?.bio || '自己紹介'}
          </Text>
        </View>
      );
    case 'phone':
      return (
        <View style={[styles.phoneRow, styles.textRowWrap]}>
          <Ionicons name="call-outline" size={16} color={accentColor} />
          <Text
            style={[
              styles.phoneText,
              fontFamilyStyle,
              { color: textColor, fontSize: el.fontSize || 12 },
            ]}
            numberOfLines={1}
          >
            {visibilityRules?.showPhone !== false && profileData?.phone
              ? profileData.phone
              : ''}
          </Text>
        </View>
      );
    case 'email':
      return (
        <View style={[styles.phoneRow, styles.textRowWrap]}>
          <Ionicons name="mail-outline" size={16} color={accentColor} />
          <Text
            style={[
              styles.phoneText,
              fontFamilyStyle,
              { color: textColor, fontSize: el.fontSize || 12 },
            ]}
            numberOfLines={1}
          >
            {visibilityRules?.showEmail !== false && profileData?.email
              ? profileData.email
              : ''}
          </Text>
        </View>
      );
    case 'socials': {
      const socials = profileData?.socialLinks || {};
      const iconSize = el.size || 20;
      return (
        <View style={[styles.socialRow, styles.textRowWrap]}>
          {socials.instagram ? (
            <Ionicons name="logo-instagram" size={iconSize} color={textColor} />
          ) : null}
          {socials.x ? (
            <Ionicons name="logo-twitter" size={iconSize} color={textColor} />
          ) : null}
          {socials.github ? (
            <Ionicons name="logo-github" size={iconSize} color={textColor} />
          ) : null}
          {socials.website ? (
            <Ionicons name="globe-outline" size={iconSize} color={textColor} />
          ) : null}
        </View>
      );
    }
    case 'stamp':
      return (
        <View style={styles.textRowWrap}>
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
        </View>
      );
    default:
      return null;
  }
}

function ElementRenderer({
  el,
  theme,
  profileData,
  visibilityRules,
  contentSize,
  onPositionChange,
  onDragStateChange,
  onSelectElementId,
  selectedElementId,
}: {
  el: DraggableLayoutElement;
  theme: CardTheme;
  profileData: EditableCardPreviewProps['profileData'];
  visibilityRules: EditableCardPreviewProps['visibilityRules'];
  contentSize: { width: number; height: number } | null;
  onPositionChange: (id: string, x: number, y: number) => void;
  onDragStateChange?: (active: boolean) => void;
  onSelectElementId?: (id: string) => void;
  selectedElementId?: string | null;
}) {
  const dragX = useRef(new Animated.Value(0)).current;
  const dragY = useRef(new Animated.Value(0)).current;
  const startX = useRef(0);
  const startY = useRef(0);
  const isSelected = selectedElementId === el.id;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderGrant: () => {
          onSelectElementId?.(el.id);
          onDragStateChange?.(true);
          startX.current = (el.x / 100) * CARD_WIDTH;
          startY.current = (el.y / 100) * CARD_HEIGHT;
          dragX.setOffset(0);
          dragY.setOffset(0);
          dragX.setValue(0);
          dragY.setValue(0);
        },
        onPanResponderMove: (_, gestureState) => {
          dragX.setValue(gestureState.dx);
          dragY.setValue(gestureState.dy);
        },
        onPanResponderRelease: (_, gestureState) => {
          onDragStateChange?.(false);
          const dx = gestureState.dx;
          const dy = gestureState.dy;
          const px = startX.current + dx;
          const py = startY.current + dy;
          const newXPercent = (px / CARD_WIDTH) * 100;
          const newYPercent = (py / CARD_HEIGHT) * 100;
          // 境界は「見た目幅」ベースにする（contentSize があればそれを使う）
          const wPct = contentSize
            ? (contentSize.width / CARD_WIDTH) * 100
            : el.width;
          const hPct = contentSize
            ? (contentSize.height / CARD_HEIGHT) * 100
            : el.height;
          const newX = clamp(newXPercent, 0, Math.max(0, 100 - wPct));
          const newY = clamp(newYPercent, 0, Math.max(0, 100 - hPct));
          onPositionChange(el.id, newX, newY);
          dragX.flattenOffset();
          dragY.flattenOffset();
          dragX.setValue(0);
          dragY.setValue(0);
        },
        onPanResponderTerminate: () => {
          onDragStateChange?.(false);
          dragX.flattenOffset();
          dragY.flattenOffset();
          dragX.setValue(0);
          dragY.setValue(0);
        },
      }),
    [
      el.id,
      el.x,
      el.y,
      el.width,
      el.height,
      contentSize,
      onPositionChange,
      onDragStateChange,
      onSelectElementId,
    ]
  );

  const leftPx = (el.x / 100) * CARD_WIDTH;
  const topPx = (el.y / 100) * CARD_HEIGHT;

  return (
    <Animated.View
      style={[
        styles.elementBox,
        isSelected && styles.selectedOutline,
        {
          left: leftPx,
          top: topPx,
          transform: [
            { translateX: dragX },
            { translateY: dragY },
          ],
        },
        contentSize && {
          width: contentSize.width,
          height: contentSize.height,
        },
      ]}
    >
      <View
        style={[
          styles.draggableContent,
          contentSize && {
            width: contentSize.width,
            height: contentSize.height,
          },
        ]}
        {...panResponder.panHandlers}
        pointerEvents="box-none"
      >
        <View style={styles.contentWrap}>
          <ElementContent
            el={el}
            theme={theme}
            profileData={profileData}
            visibilityRules={visibilityRules}
          />
        </View>
      </View>
    </Animated.View>
  );
}

type ContentSizes = Record<string, { width: number; height: number }>;

export default function EditableCardPreview({
  theme,
  profileData,
  visibilityRules,
  layoutElements,
  onLayoutChange,
  onDragStateChange,
  onSelectElementId,
  selectedElementId,
}: EditableCardPreviewProps) {
  const layoutRef = useRef(layoutElements);
  layoutRef.current = layoutElements;
  const [contentSizes, setContentSizes] = useState<ContentSizes>({});

  const onMeasure = useCallback((id: string, width: number, height: number) => {
    setContentSizes((prev) =>
      prev[id]?.width === width && prev[id]?.height === height
        ? prev
        : { ...prev, [id]: { width, height } }
    );
  }, []);

  // テキスト系要素の最小幅%（これより細いと一覧で「く...」のように省略される）
  const MIN_TEXT_WIDTH_PCT = 28;
  const TEXT_TYPES = ['name', 'company', 'bio', 'phone', 'email'];

  // 計測結果をレイアウトの width/height（%）に反映し、右端まで配置可能にする
  useEffect(() => {
    const sizes = contentSizes;
    if (Object.keys(sizes).length === 0) return;
    const next = layoutElements.map((el) => {
      const s = sizes[el.id];
      if (!s) return el;
      let wPct = (s.width / CARD_WIDTH) * 100;
      const hPct = (s.height / CARD_HEIGHT) * 100;
      if (TEXT_TYPES.includes(el.type) && wPct < MIN_TEXT_WIDTH_PCT) {
        wPct = MIN_TEXT_WIDTH_PCT;
      }
      if (el.width === wPct && el.height === hPct) return el;
      return { ...el, width: wPct, height: hPct };
    });
    if (next.every((e, i) => e === layoutElements[i])) return;
    onLayoutChange(next);
  }, [contentSizes, layoutElements, onLayoutChange]);

  const onPositionChange = useCallback(
    (id: string, x: number, y: number) => {
      const elements = layoutRef.current;
      onLayoutChange(
        elements.map((e) => (e.id === id ? { ...e, x, y } : e))
      );
    },
    [onLayoutChange]
  );

  return (
    <View
      style={[
        styles.cardOuter,
        { backgroundColor: theme.backgroundColor || '#FFFFFF' },
      ]}
    >
      {/* カード幅の影響を受けない計測ゾーン（見た目幅で計測） */}
      <View style={styles.measurementZone} pointerEvents="none">
        {layoutElements.map((el) => (
          <View
            key={el.id}
            style={styles.measurementSlot}
            onLayout={(e) => {
              const { width, height } = e.nativeEvent.layout;
              onMeasure(el.id, width, height);
            }}
          >
            <ElementContent
              el={el}
              theme={theme}
              profileData={profileData}
              visibilityRules={visibilityRules}
            />
          </View>
        ))}
      </View>
      {theme.gradient ? (
        <LinearGradient
          colors={theme.gradient as [string, string, ...string[]]}
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
      ) : null}
      <View style={styles.cardInner}>
        {layoutElements.map((el) => (
          <ElementRenderer
            key={el.id}
            el={el}
            theme={theme}
            profileData={profileData}
            visibilityRules={visibilityRules}
            contentSize={contentSizes[el.id] ?? null}
            onPositionChange={onPositionChange}
            onDragStateChange={onDragStateChange}
            onSelectElementId={onSelectElementId}
            selectedElementId={selectedElementId}
          />
        ))}
      </View>
      <Text style={styles.hint}>ドラッグで移動</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cardOuter: {
    width: CARD_WIDTH,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
    paddingBottom: 36,
  },
  cardInner: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    position: 'relative',
  },
  /** 画面外で計測。row + alignSelf:flex-start で各スロットが内容の実幅になる */
  measurementZone: {
    position: 'absolute',
    left: -9999,
    top: 0,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignSelf: 'flex-start',
  },
  measurementSlot: {
    alignSelf: 'flex-start',
  },
  elementBox: {
    position: 'absolute',
    alignSelf: 'flex-start',
    flexShrink: 0,
  },
  selectedOutline: {
    borderWidth: 1,
    borderColor: '#0EA5E9',
    borderStyle: 'dashed',
    borderRadius: 10,
    padding: 2,
  },
  draggableContent: {
    alignSelf: 'flex-start',
    flexShrink: 0,
    minWidth: 24,
    minHeight: 24,
  },
  contentWrap: {
    alignSelf: 'flex-start',
    flexShrink: 0,
  },
  textRowWrap: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
  },
  textBlockWrap: {
    alignSelf: 'flex-start',
    maxWidth: CARD_WIDTH,
  },
  avatarWrap: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
    borderWidth: 2,
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E2E8F0',
  },
  nameText: {
    fontWeight: 'bold',
  },
  companyText: {
    opacity: 0.85,
  },
  bioText: {
    opacity: 0.9,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  phoneText: {},
  socialRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  stampBadge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    position: 'absolute',
    bottom: 8,
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 11,
    color: '#94A3B8',
  },
});
