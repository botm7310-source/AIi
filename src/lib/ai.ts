import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Codex AI — provider layer.
 * The API key is entered by the user in Settings and stored on the device only
 * (expo-secure-store on the phone, localStorage in the web preview).
 * No key is ever written into the source code.
 */

export type ProviderId = 'openai' | 'gemini' | 'groq' | 'openrouter' | 'custom';

export type Provider = {
  id: ProviderId;
  name: string;
  baseUrl: string;
  models: string[];
  keyHint: string;
};

export const PROVIDERS: Provider[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'o4-mini'],
    keyHint: 'sk-...',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
    keyHint: 'AIza...',
  },
  {
    id: 'groq',
    name: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    keyHint: 'gsk_...',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    models: ['openai/gpt-4o-mini', 'anthropic/claude-3.5-sonnet', 'google/gemini-2.5-flash'],
    keyHint: 'sk-or-...',
  },
  {
    id: 'custom',
    name: 'مزود مخصص (OpenAI-compatible)',
    baseUrl: '',
    models: [],
    keyHint: 'مفتاح المزود',
  },
];

export function getProvider(id: ProviderId): Provider {
  return PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[0];
}

export type Settings = {
  provider: ProviderId;
  apiKey: string;
  model: string;
  baseUrl: string;
  systemPrompt: string;
  temperature: number;
};

export const DEFAULT_SETTINGS: Settings = {
  provider: 'openai',
  apiKey: '',
  model: 'gpt-4o-mini',
  baseUrl: '',
  systemPrompt:
    'أنت Codex AI، مساعد ذكي ودود من تطوير أبو أسد. جاوب باللهجة العراقية إذا المستخدم كتب بالعراقي، وبالعربية الفصحى إذا كتب بالفصحى، وبالإنجليزية إذا كتب بالإنجليزية. خلي إجاباتك مختصرة ومفيدة ومنظمة.',
  temperature: 0.7,
};

const KEY_STORE = 'codex_ai_api_key';
const SETTINGS_STORE = 'codex_ai_settings';

async function secureGet(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    } catch {
      return null;
    }
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function secureSet(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
    } catch {
      // ignore
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function secureDelete(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
    } catch {
      // ignore
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function loadSettings(): Promise<Settings> {
  const raw = await secureGet(SETTINGS_STORE);
  const key = (await secureGet(KEY_STORE)) ?? '';
  let parsed: Partial<Settings> = {};
  if (raw) {
    try {
      parsed = JSON.parse(raw) as Partial<Settings>;
    } catch {
      parsed = {};
    }
  }
  return { ...DEFAULT_SETTINGS, ...parsed, apiKey: key };
}

export async function saveSettings(s: Settings): Promise<void> {
  const { apiKey, ...rest } = s;
  await secureSet(SETTINGS_STORE, JSON.stringify(rest));
  if (apiKey) {
    await secureSet(KEY_STORE, apiKey);
  } else {
    await secureDelete(KEY_STORE);
  }
}

export async function clearApiKey(): Promise<void> {
  await secureDelete(KEY_STORE);
}

export type ChatRole = 'system' | 'user' | 'assistant';
export type ChatMessage = { role: ChatRole; content: string };

export class AiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

function friendlyError(status: number, body: string): string {
  if (status === 401 || status === 403) return 'المفتاح غير صحيح أو منتهي. تحقق من مفتاح API في الإعدادات.';
  if (status === 429) return 'تجاوزت الحد المسموح أو نفد الرصيد. جرب بعد شوية أو بدّل المزود.';
  if (status === 404) return 'الموديل أو العنوان غير موجود. تحقق من اسم الموديل في الإعدادات.';
  if (status >= 500) return 'المزود عنده مشكلة حالياً. جرب مرة ثانية بعد قليل.';
  const short = body.slice(0, 200);
  return `فشل الطلب (${status})${short ? `: ${short}` : ''}`;
}

/** Send the conversation to the configured provider and return the reply text. */
export async function sendChat(settings: Settings, messages: ChatMessage[]): Promise<string> {
  if (!settings.apiKey.trim()) {
    throw new AiError('ما عندك مفتاح API. افتح الإعدادات وحط المفتاح أول.');
  }
  const provider = getProvider(settings.provider);
  const base = (settings.provider === 'custom' ? settings.baseUrl : provider.baseUrl).replace(/\/+$/, '');
  if (!base) {
    throw new AiError('حط عنوان الـ API في الإعدادات للمزود المخصص.');
  }
  if (!/^https:\/\//i.test(base)) {
    throw new AiError('العنوان لازم يبدأ بـ https://');
  }
  const model = settings.model.trim() || provider.models[0] || '';
  if (!model) {
    throw new AiError('حط اسم الموديل في الإعدادات.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model,
        temperature: settings.temperature,
        messages: [
          ...(settings.systemPrompt.trim() ? [{ role: 'system', content: settings.systemPrompt.trim() }] : []),
          ...messages,
        ],
      }),
      signal: controller.signal,
    });
    const text = await res.text();
    if (!res.ok) {
      throw new AiError(friendlyError(res.status, text), res.status);
    }
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw new AiError('رد المزود غير مفهوم.');
    }
    const content = (data as { choices?: { message?: { content?: string } }[] })?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      throw new AiError('المزود رجّع رد فارغ. جرب مرة ثانية.');
    }
    return content.trim();
  } catch (e) {
    if (e instanceof AiError) throw e;
    if ((e as Error)?.name === 'AbortError') {
      throw new AiError('الطلب تأخر أكثر من دقيقة. تحقق من الإنترنت وجرب مرة ثانية.');
    }
    throw new AiError('ما وصلنا للمزود. تحقق من اتصال الإنترنت.');
  } finally {
    clearTimeout(timer);
  }
}

/** Quick connectivity test used by the Settings screen. */
export async function testConnection(settings: Settings): Promise<string> {
  return sendChat(settings, [{ role: 'user', content: 'قل "تمام" فقط.' }]);
}
