import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function TermsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace('/(app)/profile')} style={styles.backButton} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.title}>利用規約</Text>
        <View style={styles.backButton} />
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.updated}>最終更新: 2025年3月</Text>

        <Text style={styles.sectionTitle}>第1条（適用）</Text>
        <Text style={styles.paragraph}>
          本規約は、デジタル名刺サービス「cajuca」（以下「本サービス」）の利用に関する条件を定めるものです。ユーザーは本規約に同意のうえ、本サービスを利用するものとします。
        </Text>

        <Text style={styles.sectionTitle}>第2条（利用登録）</Text>
        <Text style={styles.paragraph}>
          本サービスでは、メールアドレスおよびパスワード等を登録することで利用登録が完了します。登録時に入力いただいた情報は、本サービスの提供およびお問い合わせ対応に利用します。虚偽の情報で登録した場合、利用を停止することがあります。
        </Text>

        <Text style={styles.sectionTitle}>第3条（禁止事項）</Text>
        <Text style={styles.paragraph}>
          本サービスの利用に際し、以下の行為を禁止します。
        </Text>
        <Text style={styles.bullet}>・法令または公序良俗に反する行為</Text>
        <Text style={styles.bullet}>・他のユーザーまたは第三者に不利益・迷惑を及ぼす行為</Text>
        <Text style={styles.bullet}>・本サービスの運営を妨害する行為</Text>
        <Text style={styles.bullet}>・他者の名刺・プロフィールを無断で改ざんまたは流用する行為</Text>
        <Text style={styles.bullet}>・その他、運営者が不適切と判断する行為</Text>

        <Text style={styles.sectionTitle}>第4条（本サービスの提供）</Text>
        <Text style={styles.paragraph}>
          本サービスでは、デジタル名刺の作成・管理・共有、QRコードを用いた名刺交換、受け取った名刺の一覧表示などの機能を提供します。これらの機能の仕様は、予告なく変更・追加・終了することがあります。
        </Text>

        <Text style={styles.sectionTitle}>第5条（知的財産・コンテンツ）</Text>
        <Text style={styles.paragraph}>
          ユーザーが本サービス上で作成した名刺・プロフィールの内容について、著作権はユーザーに帰属します。ただし、本サービスの円滑な提供に必要な範囲で、運営者は当該コンテンツを利用できるものとします。
        </Text>

        <Text style={styles.sectionTitle}>第6条（免責）</Text>
        <Text style={styles.paragraph}>
          本サービスは現状のまま提供されます。運営者は、本サービスの正確性・完全性・有用性等について保証しません。本サービスの利用により生じた損害について、運営者は法令に基づく場合を除き、責任を負いません。
        </Text>

        <Text style={styles.sectionTitle}>第7条（規約の変更）</Text>
        <Text style={styles.paragraph}>
          運営者は、必要に応じて本規約を変更できるものとします。変更後は本アプリ内での表示等でお知らせし、変更後の利用により効力が生じるものとします。
        </Text>

        <Text style={styles.sectionTitle}>第8条（準拠法・管轄）</Text>
        <Text style={styles.paragraph}>
          本規約は日本法に準拠し、本サービスに関する紛争は、運営者の本拠地を管轄する裁判所を第一審の専属的合意管轄とします。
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
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 20,
    marginBottom: 8,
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
