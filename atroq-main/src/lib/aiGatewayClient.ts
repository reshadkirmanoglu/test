// src/lib/aiGatewayClient.ts
// EDUNEX - Central AI Gateway Frontend Client Library
// Multi-Provider Architecture: OpenAI, Google Gemini, Anthropic Claude, DeepSeek
// Secure Server-Side Key Management, Automatic Failover, Latency & Cost Tracking

export interface AiProviderInfo {
  id: 'openai' | 'gemini' | 'claude' | 'deepseek';
  name: string;
  company: string;
  description: string;
  isConfigured: boolean;
  isActive: boolean;
  maskedKey: string | null;
  defaultModel: string;
  availableModels: string[];
  pricing: Record<string, { inputPer1M: number; outputPer1M: number }>;
  website: string;
  metrics: {
    latencyMs: number;
    totalTokens: number;
    totalCostUsd: number;
    updatedAt: string | null;
  };
}

export interface AiTestKeyResult {
  success: boolean;
  provider: string;
  name?: string;
  isConfigured: boolean;
  isReachable: boolean;
  latencyMs: number;
  activeModel?: string;
  availableModels?: string[];
  error?: string | null;
}

export interface AiGatewayGenerateRequest {
  prompt: string;
  systemPrompt?: string;
  responseFormat?: 'json' | 'text';
  temperature?: number;
  maxTokens?: number;
  preferredProvider?: 'openai' | 'gemini' | 'claude' | 'deepseek';
  model?: string;
}

export interface AiGatewayGenerateResponse {
  success: boolean;
  provider: string;
  model: string;
  text: string;
  parsedJson?: any;
  latencyMs: number;
  tokens: {
    input: number;
    output: number;
    total: number;
  };
  costUsd: number;
  failoverOccurred: boolean;
  failoverPath: string[];
  attemptedProvidersCount: number;
}

const API_BASE = '/api/ai';

/**
 * 1. Bütün qoşulmuş və dəstəklənən AI provayderlərinin statusunu gətirir
 */
export async function fetchAiProviders(): Promise<AiProviderInfo[]> {
  try {
    const res = await fetch(`${API_BASE}/providers`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    }
    const data = await res.json();
    return data.providers || [];
  } catch (err: any) {
    console.error('[AiGatewayClient] fetchAiProviders error:', err);
    return [];
  }
}

/**
 * 2. Provayderin və ya yeni daxil edilmiş API açarının bağlantısını canlı test edir
 */
export async function testAiProvider(
  provider: string,
  apiKey?: string,
  model?: string
): Promise<AiTestKeyResult> {
  try {
    const res = await fetch(`${API_BASE}/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider, apiKey, model })
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return {
        success: false,
        provider,
        isConfigured: false,
        isReachable: false,
        latencyMs: 0,
        error: errData.error || `HTTP ${res.status}`
      };
    }

    return await res.json();
  } catch (err: any) {
    return {
      success: false,
      provider,
      isConfigured: false,
      isReachable: false,
      latencyMs: 0,
      error: err.message || 'Şəbəkə xətası baş verdi'
    };
  }
}

/**
 * 3. API açarını backend SQLite KeyVault-da təhlükəsiz saxlayır
 */
export async function saveAiProviderKey(
  provider: string,
  apiKey: string,
  defaultModel?: string
): Promise<{ success: boolean; maskedKey?: string; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/save-key`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider, apiKey, defaultModel })
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || 'Açar yadda saxlanıla bilmədi.' };
    }

    return { success: true, maskedKey: data.maskedKey };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

/**
 * 4. API açarını təhlükəsiz silir
 */
export async function deleteAiProviderKey(provider: string): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/delete-key`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider })
    });

    const data = await res.json();
    return { success: !!data.success, error: data.error };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

/**
 * 5. Backend Gateway vasitəsilə avtomatik failover ilə generasiya sorğusu icra edir
 */
export async function executeAiGatewayGeneration(
  request: AiGatewayGenerateRequest
): Promise<AiGatewayGenerateResponse> {
  const res = await fetch(`${API_BASE}/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request)
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'AI generasiya sorğusunda xəta baş verdi.');
  }

  return data;
}

/**
 * 6. Aktiv provayder üçün əsas modeli yeniləyir
 */
export async function setAiProviderDefaultModel(
  provider: string,
  model: string
): Promise<{ success: boolean; defaultModel?: string; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/set-model`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider, model })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || 'Model yenilənə bilmədi.' };
    }
    return {
      success: true,
      defaultModel: data.defaultModel
    };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function generateAiQuestionDiagram(params: {
  questionText: string;
  options?: Array<{ id?: string; text?: string }>;
  visualSpec?: string;
  visualStyle?: 'auto' | '3d' | 'technical';
  subject?: string;
  grade?: string;
}): Promise<{ success: boolean; svg_diagram?: string; model?: string; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/generate-diagram`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || 'Diaqram yaradıla bilmədi.' };
    }
    return data;
  } catch (err: any) {
    return { success: false, error: err.message || 'Şəbəkə xətası baş verdi.' };
  }
}
