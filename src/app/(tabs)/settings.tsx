import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassBackground, GlassCard } from '@/components/glass';
import { Button, ConfirmDialog, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/constants/theme';
import {
  DEFAULT_SETTINGS,
  PROVIDERS,
  clearApiKey,
  getProvider,
  loadSettings,
  saveSettings,
  testConnection,
  type ProviderId,
  type Settings,
} from '@/lib/ai';

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    loadSettings()
      .then((s) => {
        setSettings(s);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  const patch = useCallback((p: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...p }));
    setMessage(null);
  }, []);

  const pickProvider = useCallback(
    (id: ProviderId) => {
      const p = getProvider(id);
      setSettings((prev) => ({
        ...prev,
        provider: id,
        model: p.models[0] ?? prev.model,
        baseUrl: id === 'custom' ? prev.baseUrl : '',
      }));
      setMessage(null);
    },
    [],
  );

  const onSave = useCallback(async () => {
    setSaving(true);
    setMessage(null);
    try {
      await saveSettings(settings);
      setMessage({ ok: true, text: 'انحفظت الإعدادات على جهازك ✅' });
    } catch {
      setMessage({ ok: false, text: 'ما قدرنا نحفظ الإعدادات. جرب مرة ثانية.' });
    } finally {
      setSaving(false);
    }
  }, [settings]);

  const onTest = useCallback(async () => {
    setTesting(true);
    setMessage(null);
    try {
      await saveSettings(settings);
      const reply = await testConnection(settings);
      setMessage({ ok: true, text: `الاتصال شغال ✅ (${reply.slice(0, 40)})` });
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message || 'فشل الاتصال.' });
    } finally {
      setTesting(false);
    }
  }, [settings]);

  const onClearKey = useCallback(async () => {
    await clearApiKey();
    setSettings((prev) => ({ ...prev, apiKey: '' }));
    setConfirmClear(false);
    setMessage({ ok: true, text: 'انحذف المفتاح من الجهاز.' });
  }, []);

  if (!loaded) {
    return (
      <View style={styles.center}>
        <GlassBackground />
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  const provider = getProvider(settings.provider);

  return (
    <View style={styles.root}>
      <GlassBackground />
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 100 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Text style={[styles.heading, { color: colors.text }]}>الإعدادات</Text>
          <Text style={[styles.sub, { color: colors.muted }]}>
            المفتاح ينحفظ على جهازك فقط (تخزين آمن) وما ينرسل لأي مكان غير مزود الذكاء الاصطناعي اللي تختاره.
          </Text>

          {/* Provider */}
          <GlassCard style={styles.card}>
            <Text style={[styles.section, { color: colors.text }]}>المزود</Text>
            <View style={styles.chips}>
              {PROVIDERS.map((p) => {
                const active = p.id === settings.provider;
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => pickProvider(p.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? colors.bubbleUser : 'transparent',
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}>
                    <Text style={[styles.chipText, { color: active ? colors.accent : colors.text }]}>
                      {p.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </GlassCard>

          {/* Key */}
          <GlassCard style={styles.card}>
            <Text style={[styles.section, { color: colors.text }]}>مفتاح API</Text>
            <View style={styles.keyRow}>
              <TextField
                label="المفتاح"
                value={settings.apiKey}
                onChangeText={(t) => patch({ apiKey: t.trim() })}
                placeholder={provider.keyHint}
                secureTextEntry={!showKey}
                autoCapitalize="none"
                autoCorrect={false}
                style={{ flex: 1 }}
              />
              <Pressable
                onPress={() => setShowKey((v) => !v)}
                style={[styles.eye, { borderColor: colors.border, backgroundColor: colors.input }]}
                accessibilityLabel={showKey ? 'إخفاء المفتاح' : 'إظهار المفتاح'}>
                <Ionicons name={showKey ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
              </Pressable>
            </View>
            <Text style={[styles.hint, { color: colors.muted }]}>
              تجيب المفتاح من لوحة تحكم المزود ({provider.name}) وتحطه هنا. ما موجود أي مفتاح داخل التطبيق.
            </Text>
            {settings.apiKey ? (
              <Pressable onPress={() => setConfirmClear(true)} hitSlop={8}>
                <Text style={[styles.removeKey, { color: colors.danger }]}>حذف المفتاح من الجهاز</Text>
              </Pressable>
            ) : null}
          </GlassCard>

          {/* Model */}
          <GlassCard style={styles.card}>
            <Text style={[styles.section, { color: colors.text }]}>الموديل</Text>
            {provider.models.length > 0 ? (
              <View style={styles.chips}>
                {provider.models.map((m) => {
                  const active = m === settings.model;
                  return (
                    <Pressable
                      key={m}
                      onPress={() => patch({ model: m })}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.bubbleUser : 'transparent',
                          borderColor: active ? colors.accent : colors.border,
                        },
                      ]}>
                      <Text style={[styles.chipText, { color: active ? colors.accent : colors.text }]}>
                        {m}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
            <TextField
              label="اسم الموديل"
              value={settings.model}
              onChangeText={(t) => patch({ model: t.trim() })}
              placeholder="مثال: gpt-4o-mini"
              autoCapitalize="none"
              autoCorrect={false}
            />
            {settings.provider === 'custom' ? (
              <TextField
                label="عنوان الـ API (Base URL)"
                value={settings.baseUrl}
                onChangeText={(t) => patch({ baseUrl: t.trim() })}
                placeholder="https://api.example.com/v1"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                hint="لازم يبدأ بـ https:// ويكون متوافق مع OpenAI."
              />
            ) : null}
          </GlassCard>

          {/* Persona */}
          <GlassCard style={styles.card}>
            <Text style={[styles.section, { color: colors.text }]}>شخصية المساعد</Text>
            <TextField
              label="التعليمات (System Prompt)"
              value={settings.systemPrompt}
              onChangeText={(t) => patch({ systemPrompt: t })}
              placeholder="اكتب كيف تريد Codex AI يجاوبك..."
              multiline
              style={{ minHeight: 110, textAlignVertical: 'top' }}
            />
            <View style={styles.tempRow}>
              <Text style={[styles.tempLabel, { color: colors.text }]}>
                الإبداع: {settings.temperature.toFixed(1)}
              </Text>
              <View style={styles.tempBtns}>
                {[0.2, 0.5, 0.7, 1.0].map((t) => (
                  <Pressable
                    key={t}
                    onPress={() => patch({ temperature: t })}
                    style={[
                      styles.tempBtn,
                      {
                        backgroundColor: settings.temperature === t ? colors.bubbleUser : 'transparent',
                        borderColor: settings.temperature === t ? colors.accent : colors.border,
                      },
                    ]}>
                    <Text style={{ color: settings.temperature === t ? colors.accent : colors.text, fontSize: 13 }}>
                      {t.toFixed(1)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </GlassCard>

          {message ? (
            <View
              style={[
                styles.message,
                {
                  backgroundColor: message.ok ? 'rgba(94,234,212,0.12)' : 'rgba(255,122,122,0.14)',
                  borderColor: message.ok ? colors.accent : colors.danger,
                },
              ]}>
              <Ionicons
                name={message.ok ? 'checkmark-circle-outline' : 'alert-circle-outline'}
                size={18}
                color={message.ok ? colors.accent : colors.danger}
              />
              <Text style={[styles.messageText, { color: message.ok ? colors.accent : colors.danger }]}>
                {message.text}
              </Text>
            </View>
          ) : null}

          <View style={styles.actions}>
            <Button title="حفظ الإعدادات" icon="save-outline" onPress={onSave} loading={saving} />
            <Button
              title="اختبار الاتصال"
              icon="flash-outline"
              variant="secondary"
              onPress={onTest}
              loading={testing}
            />
          </View>

          <Text style={[styles.footer, { color: colors.muted }]}>Codex AI · تطوير أبو أسد</Text>
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={confirmClear}
        title="حذف المفتاح؟"
        message="راح تحتاج تدخل المفتاح مرة ثانية إذا تريد تستخدم التطبيق."
        confirmTitle="احذف"
        cancelTitle="إلغاء"
        destructive
        onCancel={() => setConfirmClear(false)}
        onConfirm={onClearKey}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: spacing.md, gap: spacing.md },
  heading: { fontSize: 26, fontWeight: '800', textAlign: 'right' },
  sub: { fontSize: 13, lineHeight: 20, textAlign: 'right' },
  card: { gap: spacing.sm },
  section: { fontSize: 17, fontWeight: '700', textAlign: 'right' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipText: { fontSize: 13, fontWeight: '600' },
  keyRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  eye: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: { fontSize: 12, lineHeight: 18, textAlign: 'right' },
  removeKey: { fontSize: 13, fontWeight: '700', textAlign: 'right' },
  tempRow: { gap: spacing.sm },
  tempLabel: { fontSize: 14, fontWeight: '600', textAlign: 'right' },
  tempBtns: { flexDirection: 'row', gap: spacing.sm },
  tempBtn: {
    flex: 1,
    borderRadius: radius.sm,
    borderWidth: 1,
    paddingVertical: 8,
    alignItems: 'center',
  },
  message: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  messageText: { flex: 1, fontSize: 13, textAlign: 'right' },
  actions: { gap: spacing.sm },
  footer: { fontSize: 12, textAlign: 'center', marginTop: spacing.sm },
});
