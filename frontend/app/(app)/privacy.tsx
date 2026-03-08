import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace('/(app)/profile')} style={styles.backButton} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.title}>プライバシーポリシー</Text>
        <View style={styles.backButton} />
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.updated}>最終更新: 2025年3月</Text>

        <Text style={styles.intro}>
          デジタル名刺サービス「cajuca」（以下「本サービス」）では、ユーザーの個人情報を適切に取り扱うため、以下のとおりプライバシーポリシーを定めます。
        </Text>

        <Text style={styles.sectionTitle}>1. 収集する情報</Text>
        <Text style={styles.paragraph}>
          本サービスでは、以下の情報を収集・利用します。
        </Text>
        <Text style={styles.subTitle}>アカウント情報</Text>
        <Text style={styles.paragraph}>
          メールアドレス、パスワード（暗号化して保存）を登録時に取得します。
        </Text>
        <Text style={styles.subTitle}>プロフィール情報</Text>
        <Text style={styles.paragraph}>
          お名前、自己紹介、会社名・所属、電話番号、アバター画像、SNSリンク（X、LinkedIn、Instagram、GitHub、Webサイト等）を、ユーザーがマイページで入力した場合に保存します。これらは名刺の初期値として利用され、名刺ごとに表示内容を変更できます。
        </Text>
        <Text style={styles.subTitle}>名刺データ</Text>
        <Text style={styles.paragraph}>
          作成したデジタル名刺のレイアウト、テーマ、表示ルール、名刺に記載した内容を保存します。
        </Text>
        <Text style={styles.subTitle}>交換履歴</Text>
        <Text style={styles.paragraph}>
          他のユーザーの名刺をQRコード等で受け取った際、その記録（いつ・どの名刺を受け取ったか）を保存します。
        </Text>

        <Text style={styles.sectionTitle}>2. 利用目的</Text>
        <Text style={styles.paragraph}>
          収集した情報は、次の目的で利用します。
        </Text>
        <Text style={styles.bullet}>・本サービスの提供・維持・改善</Text>
        <Text style={styles.bullet}>・認証およびアカウント管理</Text>
        <Text style={styles.bullet}>・名刺の作成・編集・共有・交換機能の提供</Text>
        <Text style={styles.bullet}>・お問い合わせへの対応</Text>
        <Text style={styles.bullet}>・規約変更や重要なお知らせの通知</Text>

        <Text style={styles.sectionTitle}>3. 第三者提供</Text>
        <Text style={styles.paragraph}>
          法令に基づく場合を除き、ユーザーの同意なく個人情報を第三者に提供することはありません。名刺を共有・交換した相手には、その名刺に含まれる情報（名前・連絡先等）が表示されますが、これはユーザー自身が名刺に載せた内容の範囲内です。
        </Text>

        <Text style={styles.sectionTitle}>4. データの保存・削除</Text>
        <Text style={styles.paragraph}>
          アカウントを削除した場合、当該ユーザーのプロフィール・名刺・交換履歴等は、運営方針に従い削除または匿名化します。削除のご希望は、アプリ内のお問い合わせからご連絡ください。
        </Text>

        <Text style={styles.sectionTitle}>5. セキュリティ</Text>
        <Text style={styles.paragraph}>
          個人情報へのアクセスは必要最小限に制限し、パスワードは暗号化して保存するなど、適切な安全管理措置を講じます。
        </Text>

        <Text style={styles.sectionTitle}>6. ポリシーの変更</Text>
        <Text style={styles.paragraph}>
          本ポリシーは必要に応じて変更することがあります。変更後は本アプリ内でお知らせし、重要な変更の場合は適宜同意取得等の対応を行います。
        </Text>

        <Text style={styles.sectionTitle}>7. お問い合わせ</Text>
        <Text style={styles.paragraph}>
          個人情報の取り扱いに関するお問い合わせは、本アプリ内のお問い合わせ窓口または運営者が指定する連絡先までご連絡ください。
        </Text>

        <View style={styles.bottom} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1E293B',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 24,
    paddingBottom: 48,
  },
  updated: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 16,
  },
  intro: {
    fontSize: 14,
    lineHeight: 22,
    color: '#475569',
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 20,
    marginBottom: 8,
  },
  subTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 12,
    marginBottom: 4,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 22,
    color: '#475569',
    marginBottom: 8,
  },
  bullet: {
    fontSize: 14,
    lineHeight: 22,
    color: '#475569',
    marginLeft: 8,
    marginBottom: 4,
  },
  bottom: {
    height: 40,
  },
});
