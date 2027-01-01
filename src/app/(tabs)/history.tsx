import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassBackground, GlassCard } from '@/components/glass';
import { ConfirmDialog, EmptyState } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import { useActiveConversation, useConversations, type Conversation } from '@/lib/chat-store';

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'الآن';
  if (m < 60) return `قبل ${m} دقيقة`;
  const h = Math.floor(m / 60);
  if (h < 24) return `قبل ${h} ساعة`;
  const d = Math.floor(h / 24);
  if (d < 30) return `قبل ${d} يوم`;
  return new Date(ts).toLocaleDateString('ar-IQ');
}

export default function HistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { conversations, remove, clearAll, status } = useConversations();
  const { setActiveId } = useActiveConversation();
  const [pendingDelete, setPendingDelete] = useState<Conversation | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const open = useCallback(
    (id: string) => {
      setActiveId(id);
      router.push('/');
    },
    [router, setActiveId],
  );

  const renderItem = useCallback(
    ({ item }: { item: Conversation }) => {
      const last = item.messages[item.messages.length - 1];
      return (
        <Pressable
          onPress={() => open(item.id)}
          onLongPress={() => setPendingDelete(item)}
          style={({ pressed }) => [pressed && { opacity: 0.7 }]}>
          <GlassCard style={styles.item}>
            <View style={styles.itemTop}>
              <View style={[styles.iconWrap, { backgroundColor: colors.bubbleUser }]}>
                <Ionicons name="chatbubble-outline" size={18} color={colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[styles.meta, { color: colors.muted }]}>
                  {item.messages.length} رسالة · {timeAgo(item.updatedAt)}
                </Text>
              </View>
              <Pressable
                onPress={() => setPendingDelete(item)}
                hitSlop={10}
                accessibilityLabel="حذف المحادثة">
                <Ionicons name="trash-outline" size={18} color={colors.muted} />
              </Pressable>
            </View>
            {last ? (
              <Text style={[styles.preview, { color: colors.muted }]} numberOfLines={2}>
                {last.content}
              </Text>
            ) : null}
          </GlassCard>
        </Pressable>
      );
    },
    [colors, open],
  );

  if (status === 'loading') {
    return (
      <View style={styles.center}>
        <GlassBackground />
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <GlassBackground />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Text style={[styles.heading, { color: colors.text }]}>المحادثات</Text>
        {conversations.length > 0 ? (
          <Pressable onPress={() => setConfirmClear(true)} hitSlop={8}>
            <Text style={[styles.clear, { color: colors.danger }]}>حذف الكل</Text>
          </Pressable>
        ) : null}
      </View>

      {conversations.length === 0 ? (
        <EmptyState
          icon="time-outline"
          title="ما عندك محادثات بعد"
          message="ابدأ محادثة جديدة من صفحة المحادثة وبتنحفظ هنا تلقائياً."
          actionTitle="روح للمحادثة"
          onAction={() => router.push('/')}
        />
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(c) => c.id}
          renderItem={renderItem}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 90 }]}
          showsVerticalScrollIndicator={false}
        />
      )}

      <ConfirmDialog
        visible={!!pendingDelete}
        title="حذف المحادثة؟"
        message={pendingDelete ? `"${pendingDelete.title}" راح تنحذف نهائياً.` : undefined}
        confirmTitle="احذف"
        cancelTitle="إلغاء"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) remove(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
      <ConfirmDialog
        visible={confirmClear}
        title="حذف كل المحادثات؟"
        message="كل المحادثات راح تنحذف نهائياً وما ترجع."
        confirmTitle="احذف الكل"
        cancelTitle="إلغاء"
        destructive
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          clearAll();
          setConfirmClear(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heading: { fontSize: 24, fontWeight: '800' },
  clear: { fontSize: 14, fontWeight: '700' },
  list: { paddingHorizontal: spacing.md, gap: spacing.sm },
  item: { gap: spacing.sm, padding: 14 },
  itemTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 16, fontWeight: '700', textAlign: 'right' },
  meta: { fontSize: 12, textAlign: 'right' },
  preview: { fontSize: 13, lineHeight: 19, textAlign: 'right' },
});
