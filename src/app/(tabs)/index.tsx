import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassBackground, GlassCard } from '@/components/glass';
import { radius, spacing, useColors } from '@/constants/theme';
import { loadSettings, sendChat, type ChatMessage, type Settings } from '@/lib/ai';
import { titleFrom, useActiveConversation, useConversations, type Conversation } from '@/lib/chat-store';

const SUGGESTIONS = [
  'اكتبلي رسالة ترحيب حلوة لمحل ملابس',
  'اشرحلي الذكاء الاصطناعي ببساطة',
  'ساعدني أفكر بفكرة مشروع صغير',
  'ترجم هذي الجملة للإنجليزية',
];

export default function ChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { conversations, setConversations, create, update, status } = useConversations();
  const { activeId, setActiveId } = useActiveConversation();

  const [settings, setSettings] = useState<Settings | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    loadSettings().then(setSettings).catch(() => setSettings(null));
  }, []);

  const active: Conversation | undefined = useMemo(
    () => conversations.find((c) => c.id === activeId),
    [conversations, activeId],
  );

  const messages = active?.messages ?? [];

  const scrollToEnd = useCallback(() => {
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
  }, []);

  const startNew = useCallback(() => {
    const conv = create();
    setActiveId(conv.id);
    setError(null);
    return conv;
  }, [create, setActiveId]);

  const onSend = useCallback(
    async (raw?: string) => {
      const text = (raw ?? input).trim();
      if (!text || sending) return;
      setError(null);
      setInput('');
      if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});

      let conv = active;
      if (!conv) {
        conv = create();
        setActiveId(conv.id);
      }
      const convId = conv.id;
      const userMsg: ChatMessage = { role: 'user', content: text };
      const nextMessages = [...conv.messages, userMsg];
      const patch: Partial<Conversation> = {
        messages: nextMessages,
        title: conv.messages.length === 0 ? titleFrom(text) : conv.title,
      };
      update(convId, patch);
      scrollToEnd();

      const s = settings ?? (await loadSettings());
      if (!s) {
        setError('ما قدرنا نقرأ الإعدادات. جرب مرة ثانية.');
        return;
      }
      if (!s.apiKey.trim()) {
        setError('ما عندك مفتاح API. افتح الإعدادات وحط المفتاح أول.');
        return;
      }

      setSending(true);
      try {
        const reply = await sendChat(s, nextMessages);
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  messages: [...c.messages, { role: 'assistant', content: reply }],
                  updatedAt: Date.now(),
                }
              : c,
          ),
        );
        scrollToEnd();
      } catch (e) {
        setError((e as Error).message || 'صار خطأ غير متوقع.');
      } finally {
        setSending(false);
      }
    },
    [active, create, input, scrollToEnd, sending, setActiveId, setConversations, settings, update],
  );

  const copy = useCallback((text: string) => {
    Clipboard.setStringAsync(text).catch(() => {});
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, []);

  const renderMessage = useCallback(
    ({ item }: { item: ChatMessage }) => {
      const isUser = item.role === 'user';
      return (
        <View style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowAi]}>
          <View
            style={[
              styles.bubble,
              {
                backgroundColor: isUser ? colors.bubbleUser : colors.bubbleAi,
                borderColor: colors.border,
              },
            ]}>
            <Text style={[styles.bubbleText, { color: colors.text }]}>{item.content}</Text>
            {!isUser ? (
              <Pressable
                onPress={() => copy(item.content)}
                hitSlop={8}
                style={styles.copyBtn}
                accessibilityLabel="نسخ الرد">
                <Ionicons name="copy-outline" size={15} color={colors.muted} />
              </Pressable>
            ) : null}
          </View>
        </View>
      );
    },
    [colors, copy],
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
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <View style={styles.brandRow}>
            <View style={[styles.logo, { backgroundColor: colors.bubbleUser, borderColor: colors.border }]}>
              <Ionicons name="sparkles" size={20} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.brand, { color: colors.text }]}>Codex AI</Text>
              <Text style={[styles.dev, { color: colors.muted }]}>تطوير أبو أسد</Text>
            </View>
            <Pressable
              onPress={startNew}
              style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
              accessibilityLabel="محادثة جديدة">
              <Ionicons name="add" size={22} color={colors.accent} />
            </Pressable>
          </View>
        </View>

        {/* Messages */}
        {messages.length === 0 ? (
          <View style={styles.emptyWrap}>
            <GlassCard style={styles.hero}>
              <Ionicons name="chatbubble-ellipses-outline" size={40} color={colors.accent} />
              <Text style={[styles.heroTitle, { color: colors.text }]}>هلا بيك 👋</Text>
              <Text style={[styles.heroText, { color: colors.muted }]}>
                أنا Codex AI، اسألني أي شي وأجاوبك. ابدأ بمحادثة جديدة أو اختر من الاقتراحات.
              </Text>
            </GlassCard>
            <View style={styles.suggestions}>
              {SUGGESTIONS.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => onSend(s)}
                  style={({ pressed }) => [
                    styles.suggestion,
                    { backgroundColor: colors.card, borderColor: colors.border },
                    pressed && { opacity: 0.7 },
                  ]}>
                  <Text style={[styles.suggestionText, { color: colors.text }]}>{s}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(_, i) => String(i)}
            renderItem={renderMessage}
            contentContainerStyle={styles.listContent}
            onContentSizeChange={scrollToEnd}
            keyboardShouldPersistTaps="handled"
            ListFooterComponent={
              sending ? (
                <View style={[styles.msgRow, styles.msgRowAi]}>
                  <View style={[styles.bubble, { backgroundColor: colors.bubbleAi, borderColor: colors.border }]}>
                    <View style={styles.typingRow}>
                      <ActivityIndicator size="small" color={colors.accent} />
                      <Text style={[styles.bubbleText, { color: colors.muted }]}>Codex AI يكتب...</Text>
                    </View>
                  </View>
                </View>
              ) : null
            }
          />
        )}

        {/* Error */}
        {error ? (
          <View style={[styles.errorBox, { backgroundColor: 'rgba(255,122,122,0.14)', borderColor: colors.danger }]}>
            <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
            <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            {error.includes('مفتاح') ? (
              <Pressable onPress={() => router.push('/settings')}>
                <Text style={[styles.errorLink, { color: colors.accent }]}>الإعدادات</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {/* Composer */}
        <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 8) + 62 }]}>
          <View style={[styles.inputWrap, { backgroundColor: colors.input, borderColor: colors.border }]}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="اكتب رسالتك هنا..."
              placeholderTextColor={colors.muted}
              style={[styles.input, { color: colors.text }]}
              multiline
              maxLength={4000}
              editable={!sending}
              onSubmitEditing={() => onSend()}
              blurOnSubmit={false}
            />
            <Pressable
              onPress={() => onSend()}
              disabled={sending || !input.trim()}
              style={[
                styles.sendBtn,
                { backgroundColor: colors.accent, opacity: sending || !input.trim() ? 0.4 : 1 },
              ]}
              accessibilityLabel="إرسال">
              <Ionicons name="arrow-up" size={20} color={colors.onPrimary} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  logo: {
    width: 42,
    height: 42,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { fontSize: 20, fontWeight: '800', textAlign: 'right' },
  dev: { fontSize: 12, textAlign: 'right' },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: { flex: 1, paddingHorizontal: spacing.md, gap: spacing.md, justifyContent: 'center' },
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  heroTitle: { fontSize: 24, fontWeight: '800' },
  heroText: { fontSize: 15, lineHeight: 22, textAlign: 'center' },
  suggestions: { gap: spacing.sm },
  suggestion: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  suggestionText: { fontSize: 14, textAlign: 'right' },
  listContent: { paddingHorizontal: spacing.md, paddingBottom: spacing.md, gap: spacing.sm },
  msgRow: { flexDirection: 'row', marginVertical: 4 },
  msgRowUser: { justifyContent: 'flex-start' },
  msgRowAi: { justifyContent: 'flex-end' },
  bubble: {
    maxWidth: '86%',
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 6,
  },
  bubbleText: { fontSize: 15, lineHeight: 22, textAlign: 'right' },
  copyBtn: { alignSelf: 'flex-end' },
  typingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    padding: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  errorText: { flex: 1, fontSize: 13, textAlign: 'right' },
  errorLink: { fontSize: 13, fontWeight: '700' },
  composer: { paddingHorizontal: spacing.md, paddingTop: spacing.xs },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 6,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    fontSize: 15,
    paddingHorizontal: 8,
    paddingVertical: 8,
    textAlign: 'right',
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
