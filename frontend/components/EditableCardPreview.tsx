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
import Svg, { Line, Circle, Rect, Polygon } from 'react-native-svg';
import type { CardTheme } from './Card';
import type { DraggableLayoutElement } from './Card';
import { STAMPS } from '../constants/Stamps';

const CARD_WIDTH = 300;
const CARD_HEIGHT = 420;

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/** 位置・サイズ・角度変更のパッチ */
export type ResizePatch = Partial<
  Pick<DraggableLayoutElement, 'x' | 'y' | 'width' | 'height' | 'shapeAngle'>
>;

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
  /** 選択中要素のリサイズ（図形向け） */
  onElementResize?: (id: string, patch: ResizePatch) => void;
  /** ドラッグ開始/終了時に呼ぶ（親で ScrollView の scrollEnabled を切り替える用） */
  onDragStateChange?: (active: boolean) => void;
  /** タップ/ドラッグ開始した要素を選択扱いにする */
  onSelectElementId?: (id: string) => void;
  selectedElementId?: string | null;
  /** 指定時はこの幅で表示（編集セクション等と揃える）。比率は維持 */
  cardWidth?: number;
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
    case 'shape_line':
    case 'shape_circle':
    case 'shape_triangle':
    case 'shape_rect':
    case 'shape_star': {
      const color = el.shapeColor ?? textColor;
      const angle = el.shapeAngle ?? 0;
      const strokeWidth = el.type === 'shape_line' ? 12 : 3;
      const viewBox = '0 0 100 100';
      const wPx = (el.width / 100) * CARD_WIDTH;
      const hPx = (el.height / 100) * CARD_HEIGHT;
      return (
        <View style={[styles.shapeWrap, { width: wPx, height: hPx, transform: [{ rotate: `${angle}deg` }] }]}>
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
  const useElDimensions = el.type.startsWith('shape_') || el.type === 'stamp';
  const boxWidth = useElDimensions
    ? (el.width / 100) * CARD_WIDTH
    : (contentSize?.width ?? (el.width / 100) * CARD_WIDTH);
  const boxHeight = useElDimensions
    ? (el.height / 100) * CARD_HEIGHT
    : (contentSize?.height ?? (el.height / 100) * CARD_HEIGHT);

  return (
    <Animated.View
      style={[
        styles.elementBox,
        isSelected && styles.selectedOutline,
        {
          left: leftPx,
          top: topPx,
          width: boxWidth,
          height: boxHeight,
          transform: [
            { translateX: dragX },
            { translateY: dragY },
          ],
        },
      ]}
    >
      <View
        style={[
          styles.draggableContent,
          { width: boxWidth, height: boxHeight },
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

const HANDLE_SIZE = 14;
/** 辺ハンドル: 横長(mt/mb)・縦長(ml/mr)の角丸長方形 */
const EDGE_HANDLE_LONG = 16;
const EDGE_HANDLE_SHORT = 6;
const MIN_SHAPE_WIDTH_PCT = 2;
const MIN_SHAPE_HEIGHT_PCT = 2;
const ROTATION_HANDLE_SIZE = 24;
const ROTATION_HANDLE_GAP = 10;

type HandleId = 'tl' | 'tr' | 'br' | 'bl' | 'mt' | 'mr' | 'mb' | 'ml';

function isCornerHandle(h: HandleId) {
  return h === 'tl' || h === 'tr' || h === 'br' || h === 'bl';
}

function resizeRectFromHandle({
  start,
  handle,
  dxPx,
  dyPx,
}: {
  start: { x: number; y: number; width: number; height: number };
  handle: HandleId;
  dxPx: number;
  dyPx: number;
}) {
  const dxPct = (dxPx / CARD_WIDTH) * 100;
  const dyPct = (dyPx / CARD_HEIGHT) * 100;
  const minW = MIN_SHAPE_WIDTH_PCT;
  const minH = MIN_SHAPE_HEIGHT_PCT;

  let x = start.x;
  let y = start.y;
  let w = start.width;
  let h = start.height;

  if (!isCornerHandle(handle)) {
    if (handle === 'ml') {
      x = start.x + dxPct;
      w = start.width - dxPct;
    } else if (handle === 'mr') {
      w = start.width + dxPct;
    } else if (handle === 'mt') {
      y = start.y + dyPct;
      h = start.height - dyPct;
    } else if (handle === 'mb') {
      h = start.height + dyPct;
    }
  } else {
    const aspect = start.height === 0 ? 1 : start.width / start.height;
    const fixedX = handle === 'tl' || handle === 'bl' ? start.x + start.width : start.x;
    const fixedY = handle === 'tl' || handle === 'tr' ? start.y + start.height : start.y;
    const signX = handle === 'tl' || handle === 'bl' ? -1 : 1;
    const signY = handle === 'tl' || handle === 'tr' ? -1 : 1;

    const proposedW = start.width + signX * dxPct;
    const proposedH = start.height + signY * dyPct;
    const sW = start.width === 0 ? 1 : proposedW / start.width;
    const sH = start.height === 0 ? 1 : proposedH / start.height;
    const dominantX = Math.abs(dxPct / Math.max(1e-6, start.width)) >= Math.abs(dyPct / Math.max(1e-6, start.height));
    const s = dominantX ? sW : sH;

    w = Math.max(minW, start.width * s);
    h = Math.max(minH, w / aspect);

    const isLeft = handle === 'tl' || handle === 'bl';
    const isTop = handle === 'tl' || handle === 'tr';
    x = isLeft ? fixedX - w : fixedX;
    y = isTop ? fixedY - h : fixedY;
  }

  w = clamp(w, minW, 100);
  h = clamp(h, minH, 100);
  x = clamp(x, 0, 100 - w);
  y = clamp(y, 0, 100 - h);

  return { x, y, width: w, height: h };
}

function ResizeHandle({
  el,
  handle,
  boxWidthPx,
  boxHeightPx,
  onResize,
  onDragStateChange,
  onResizeEnd,
}: {
  el: DraggableLayoutElement;
  handle: HandleId;
  boxWidthPx: number;
  boxHeightPx: number;
  onResize: (id: string, patch: ResizePatch) => void;
  onDragStateChange?: (active: boolean) => void;
  onResizeEnd?: () => void;
}) {
  const startRef = useRef({ x: 0, y: 0, width: 0, height: 0 });
  const pendingPatchRef = useRef<ResizePatch | null>(null);
  const elRef = useRef(el);
  elRef.current = el;

  const angleDeg = el.shapeAngle ?? 0;
  const angleRad = (angleDeg * Math.PI) / 180;
  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderGrant: () => {
          onDragStateChange?.(true);
          pendingPatchRef.current = null;
          const e = elRef.current;
          startRef.current = { x: e.x, y: e.y, width: e.width, height: e.height };
        },
        onPanResponderMove: (_, g) => {
          const e = elRef.current;
          const dxLocal = g.dx * cosA + g.dy * sinA;
          const dyLocal = -g.dx * sinA + g.dy * cosA;
          const next = resizeRectFromHandle({
            start: startRef.current,
            handle,
            dxPx: dxLocal,
            dyPx: dyLocal,
          });
          pendingPatchRef.current = next;
        },
        onPanResponderRelease: () => {
          const e = elRef.current;
          if (pendingPatchRef.current) {
            onResize(e.id, pendingPatchRef.current);
            pendingPatchRef.current = null;
          }
          onDragStateChange?.(false);
          onResizeEnd?.();
        },
        onPanResponderTerminate: () => {
          pendingPatchRef.current = null;
          onDragStateChange?.(false);
          onResizeEnd?.();
        },
      }),
    [el.id, handle, onResize, onDragStateChange, onResizeEnd, cosA, sinA]
  );

  const isCorner = isCornerHandle(handle);

  const isHorizontalEdge = handle === 'mt' || handle === 'mb';
  const edgeW = isHorizontalEdge ? EDGE_HANDLE_LONG : EDGE_HANDLE_SHORT;
  const edgeH = isHorizontalEdge ? EDGE_HANDLE_SHORT : EDGE_HANDLE_LONG;
  const w = isCorner ? HANDLE_SIZE : edgeW;
  const h = isCorner ? HANDLE_SIZE : edgeH;
  const cx = boxWidthPx / 2;
  const cy = boxHeightPx / 2;
  // 枠の辺・角の中心にハンドル中心を合わせる（辺上にぴったり乗る）
  const pos = (() => {
    switch (handle) {
      case 'tl':
        return { x: 0, y: 0, marginLeft: -w / 2, marginTop: -h / 2 };
      case 'tr':
        return { x: boxWidthPx, y: 0, marginLeft: -w / 2, marginTop: -h / 2 };
      case 'br':
        return { x: boxWidthPx, y: boxHeightPx, marginLeft: -w / 2, marginTop: -h / 2 };
      case 'bl':
        return { x: 0, y: boxHeightPx, marginLeft: -w / 2, marginTop: -h / 2 };
      case 'mt':
        return { x: cx, y: 0, marginLeft: -w / 2, marginTop: -h / 2 };
      case 'mr':
        return { x: boxWidthPx, y: cy, marginLeft: -w / 2, marginTop: -h / 2 };
      case 'mb':
        return { x: cx, y: boxHeightPx, marginLeft: -w / 2, marginTop: -h / 2 };
      case 'ml':
        return { x: 0, y: cy, marginLeft: -w / 2, marginTop: -h / 2 };
    }
  })();

  const borderRadius = isCorner ? HANDLE_SIZE / 2 : EDGE_HANDLE_SHORT / 2;

  return (
    <View
      style={[
        styles.resizeHandle,
        isCorner ? styles.resizeHandleCorner : styles.resizeHandleEdge,
        {
          left: pos.x,
          top: pos.y,
          marginLeft: pos.marginLeft,
          marginTop: pos.marginTop,
          width: w,
          height: h,
          borderRadius,
        },
      ]}
      {...responder.panHandlers}
    />
  );
}

/** 図形の下に置く回転ハンドル。ドラッグで shapeAngle を更新 */
function RotationHandle({
  el,
  leftPx,
  topPx,
  onResize,
  onDragStateChange,
  onResizeEnd,
}: {
  el: DraggableLayoutElement;
  leftPx: number;
  topPx: number;
  onResize: (id: string, patch: ResizePatch) => void;
  onDragStateChange?: (active: boolean) => void;
  onResizeEnd?: () => void;
}) {
  const startAngleRef = useRef(0);
  const pendingAngleRef = useRef<number | null>(null);
  const elRef = useRef(el);
  elRef.current = el;

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderGrant: () => {
          onDragStateChange?.(true);
          pendingAngleRef.current = null;
          const e = elRef.current;
          startAngleRef.current = e.shapeAngle ?? 0;
        },
        onPanResponderMove: (_, g) => {
          const degPerPx = 0.5;
          const delta = g.dx * degPerPx;
          const next = (startAngleRef.current + delta + 360) % 360;
          pendingAngleRef.current = next;
        },
        onPanResponderRelease: () => {
          const e = elRef.current;
          if (pendingAngleRef.current !== null) {
            onResize(e.id, { shapeAngle: pendingAngleRef.current });
            pendingAngleRef.current = null;
          }
          onDragStateChange?.(false);
          onResizeEnd?.();
        },
        onPanResponderTerminate: () => {
          pendingAngleRef.current = null;
          onDragStateChange?.(false);
          onResizeEnd?.();
        },
      }),
    [el.id, onResize, onDragStateChange, onResizeEnd]
  );

  return (
    <View
      style={[
        styles.rotationHandle,
        {
          left: leftPx - ROTATION_HANDLE_SIZE / 2,
          top: topPx,
          width: ROTATION_HANDLE_SIZE,
          height: ROTATION_HANDLE_SIZE,
        },
      ]}
      {...responder.panHandlers}
    >
      <Ionicons name="sync" size={14} color="#64748B" />
    </View>
  );
}

function SelectionBox({
  el,
  onResize,
  onResizeEnd,
  onDragStateChange,
}: {
  el: DraggableLayoutElement;
  onResize: (id: string, patch: ResizePatch) => void;
  onResizeEnd?: () => void;
  onDragStateChange?: (active: boolean) => void;
}) {
  const left = (el.x / 100) * CARD_WIDTH;
  const top = (el.y / 100) * CARD_HEIGHT;
  const wPx = (el.width / 100) * CARD_WIDTH;
  const hPx = (el.height / 100) * CARD_HEIGHT;
  const angle = el.shapeAngle ?? 0;
  const wrapHeight = hPx + ROTATION_HANDLE_GAP + ROTATION_HANDLE_SIZE;

  return (
    <View
      style={[styles.selectionOuter, { left, top, width: wPx, height: wrapHeight }]}
      pointerEvents="box-none"
    >
      <View
        style={[
          styles.selectionWrap,
          { width: wPx, height: hPx, transform: [{ rotate: `${angle}deg` }] },
        ]}
        pointerEvents="box-none"
      >
        <View style={styles.selectionBox} pointerEvents="none" />
        {(['tl', 'tr', 'br', 'bl', 'mt', 'mr', 'mb', 'ml'] as HandleId[]).map((h) => (
          <ResizeHandle
            key={h}
            el={el}
            handle={h}
            boxWidthPx={wPx}
            boxHeightPx={hPx}
            onResize={onResize}
            onDragStateChange={onDragStateChange}
            onResizeEnd={onResizeEnd}
          />
        ))}
      </View>
      <RotationHandle
        el={el}
        leftPx={wPx / 2}
        topPx={hPx + ROTATION_HANDLE_GAP}
        onResize={onResize}
        onDragStateChange={onDragStateChange}
        onResizeEnd={onResizeEnd}
      />
    </View>
  );
}

export default function EditableCardPreview({
  theme,
  profileData,
  visibilityRules,
  layoutElements,
  onLayoutChange,
  onElementResize,
  onDragStateChange,
  onSelectElementId,
  selectedElementId,
  cardWidth: cardWidthProp,
}: EditableCardPreviewProps) {
  const cardWidth = cardWidthProp ?? CARD_WIDTH;
  const scale = cardWidth / CARD_WIDTH;
  const scaledHeight = (CARD_HEIGHT + 36) * scale;
  const layoutRef = useRef(layoutElements);
  layoutRef.current = layoutElements;
  const [contentSizes, setContentSizes] = useState<ContentSizes>({});

  const onMeasure = useCallback((id: string, width: number, height: number) => {
    const w = Math.round(width * 10) / 10;
    const h = Math.round(height * 10) / 10;
    setContentSizes((prev) => {
      const cur = prev[id];
      if (cur && cur.width === w && cur.height === h) return prev;
      return { ...prev, [id]: { width: w, height: h } };
    });
  }, []);

  // テキスト系要素の最小幅%（これより細いと一覧で「く...」のように省略される）
  const MIN_TEXT_WIDTH_PCT = 28;
  const TEXT_TYPES = ['name', 'company', 'bio', 'phone', 'email'];

  // 計測結果をレイアウトの width/height（%）に反映。図形・スタンプはハンドルでリサイズするため計測で上書きしない
  const MEASURE_SKIP_TYPES = ['stamp'];
  const isMeasureSkip = (type: string) => type.startsWith('shape_') || MEASURE_SKIP_TYPES.includes(type);

  useEffect(() => {
    const sizes = contentSizes;
    if (Object.keys(sizes).length === 0) return;
    const next = layoutElements.map((el) => {
      if (isMeasureSkip(el.type)) return el;
      const s = sizes[el.id];
      if (!s) return el;
      let wPct = (s.width / CARD_WIDTH) * 100;
      const hPct = (s.height / CARD_HEIGHT) * 100;
      if (TEXT_TYPES.includes(el.type) && wPct < MIN_TEXT_WIDTH_PCT) {
        wPct = MIN_TEXT_WIDTH_PCT;
      }
      const wRounded = Math.round(wPct * 100) / 100;
      const hRounded = Math.round(hPct * 100) / 100;
      if (el.width === wRounded && el.height === hRounded) return el;
      return { ...el, width: wRounded, height: hRounded };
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

  const cardContent = (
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
        {onElementResize && (() => {
          const selectedShape = layoutElements.find(
            (e) => e.id === selectedElementId && e.type.startsWith('shape_')
          );
          return selectedShape ? (
            <SelectionBox
              el={selectedShape}
              onResize={onElementResize}
              onDragStateChange={onDragStateChange}
            />
          ) : null;
        })()}
      </View>
      <Text style={styles.hint}>ドラッグで移動</Text>
    </View>
  );

  if (cardWidthProp != null && cardWidthProp !== CARD_WIDTH) {
    return (
      <View
        style={[
          styles.cardScaleWrap,
          {
            width: cardWidth,
            height: scaledHeight,
          },
        ]}
      >
        <View
          style={[
            styles.cardScaleInner,
            {
              width: CARD_WIDTH,
              height: CARD_HEIGHT + 36,
              transform: [
                { translateX: (-CARD_WIDTH / 2) * (1 - scale) },
                { translateY: (-(CARD_HEIGHT + 36) / 2) * (1 - scale) },
                { scale },
              ],
            },
          ]}
        >
          {cardContent}
        </View>
      </View>
    );
  }

  return cardContent;
}

const styles = StyleSheet.create({
  cardScaleWrap: {
    overflow: 'hidden',
  },
  cardScaleInner: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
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
  shapeWrap: {
    alignSelf: 'flex-start',
    overflow: 'hidden',
  },
  selectionOuter: {
    position: 'absolute',
    overflow: 'visible',
  },
  selectionWrap: {
    position: 'absolute',
    left: 0,
    top: 0,
    overflow: 'visible',
  },
  selectionBox: {
    ...StyleSheet.absoluteFillObject,
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#0EA5E9',
    borderStyle: 'dashed',
    borderRadius: 6,
  },
  resizeHandle: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  resizeHandleCorner: {
    backgroundColor: '#0EA5E9',
  },
  resizeHandleEdge: {
    backgroundColor: '#64748B',
  },
  rotationHandle: {
    position: 'absolute',
    borderRadius: ROTATION_HANDLE_SIZE / 2,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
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
