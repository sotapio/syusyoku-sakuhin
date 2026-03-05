export type Stamp = {
  id: string;
  label: string;
  /** Ionicons のアウトラインアイコン名（線画） */
  icon: string;
};

// 線画の「動物・花・音符」を中心にしたスタンプ
export const STAMPS: Stamp[] = [
  { id: 'paw', label: 'アニマル', icon: 'paw-outline' },
  { id: 'fish', label: 'フィッシュ', icon: 'fish-outline' },
  { id: 'bug', label: 'バグ / バタフライ', icon: 'bug-outline' },
  { id: 'flower', label: 'フラワー', icon: 'flower-outline' },
  { id: 'leaf', label: 'リーフ', icon: 'leaf-outline' },
  { id: 'music', label: 'ミュージック', icon: 'musical-notes-outline' },
  { id: 'music_note', label: '音符', icon: 'musical-note-outline' },
  { id: 'heart', label: 'ハート', icon: 'heart-outline' },
  { id: 'star', label: 'スター', icon: 'star-outline' },
  { id: 'sun', label: 'サン', icon: 'sunny-outline' },
  { id: 'moon', label: 'ムーン', icon: 'moon-outline' },
  { id: 'cloud', label: 'クラウド', icon: 'cloud-outline' },
  { id: 'rain', label: 'レイン', icon: 'rainy-outline' },
  { id: 'snow', label: 'スノー', icon: 'snow-outline' },
  { id: 'smile', label: 'スマイル', icon: 'happy-outline' },
  { id: 'sad', label: 'サッド', icon: 'sad-outline' },
  { id: 'ribbon', label: 'リボン', icon: 'ribbon-outline' },
  { id: 'umbrella', label: 'アンブレラ', icon: 'umbrella-outline' },
  { id: 'gift', label: 'ギフト', icon: 'gift-outline' },
  { id: 'camera', label: 'カメラ', icon: 'camera-outline' },
];

export function getStampLabel(stampId?: string) {
  if (!stampId) return 'スタンプ';
  return STAMPS.find((s) => s.id === stampId)?.label ?? 'スタンプ';
}
