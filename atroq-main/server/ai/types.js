// server/ai/types.js
// EDUNEX - Multi-Provider AI Gateway Types & Metadata

export const SUPPORTED_PROVIDERS = {
  OPENAI: 'openai',
  GEMINI: 'gemini',
  CLAUDE: 'claude',
  DEEPSEEK: 'deepseek'
};

export const PROVIDER_METADATA = {
  [SUPPORTED_PROVIDERS.OPENAI]: {
    id: 'openai',
    name: 'OpenAI',
    company: 'OpenAI',
    description: 'GPT-4o və GPT-4o-mini: Akademik dil, güclü distraktorlar və mükəmməl strukturlaşdırılmış çıxış.',
    defaultModel: 'gpt-4o-mini',
    availableModels: ['gpt-4o-mini', 'gpt-4o', 'o3-mini'],
    pricing: {
      'gpt-4o-mini': { inputPer1M: 0.15, outputPer1M: 0.60 },
      'gpt-4o': { inputPer1M: 2.50, outputPer1M: 10.00 },
      'o3-mini': { inputPer1M: 1.10, outputPer1M: 4.40 }
    },
    website: 'https://platform.openai.com/api-keys'
  },
  [SUPPORTED_PROVIDERS.GEMINI]: {
    id: 'gemini',
    name: 'Google Gemini',
    company: 'Google DeepMind',
    description: 'Gemini 3.5 Flash-Lite, 3 Flash və 3.8 Flash: Pulsuz API (Free Tier) dəstəyi, yüksək sürət və dərin fənn dəqiqliyi.',
    defaultModel: 'gemini-3.5-flash-lite',
    availableModels: [
      'gemini-3.5-flash-lite',
      'gemini-3-flash-preview',
      'gemini-3.8-flash',
      'gemini-3.6-flash',
      'gemini-flash-lite-latest'
    ],
    pricing: {
      'gemini-3.5-flash-lite': { inputPer1M: 0.30, outputPer1M: 2.50 },
      'gemini-3-flash-preview': { inputPer1M: 0.50, outputPer1M: 3.00 },
      'gemini-3.8-flash': { inputPer1M: 0.75, outputPer1M: 3.75 },
      'gemini-3.6-flash': { inputPer1M: 0.75, outputPer1M: 3.75 },
      'gemini-flash-lite-latest': { inputPer1M: 0.30, outputPer1M: 2.50 }
    },
    website: 'https://aistudio.google.com/app/apikey'
  },
  [SUPPORTED_PROVIDERS.CLAUDE]: {
    id: 'claude',
    name: 'Anthropic Claude',
    company: 'Anthropic',
    description: 'Claude 3.5 Sonnet: Humanitar fənlərdə (Azərbaycan dili, Ədəbiyyat, Tarix) ən yüksək pedaqoji keyfiyyət.',
    defaultModel: 'claude-3-5-sonnet-20241022',
    availableModels: ['claude-3-5-sonnet-20241022', 'claude-3-5-haiku-20241022'],
    pricing: {
      'claude-3-5-sonnet-20241022': { inputPer1M: 3.00, outputPer1M: 15.00 },
      'claude-3-5-haiku-20241022': { inputPer1M: 0.80, outputPer1M: 4.00 }
    },
    website: 'https://console.anthropic.com/settings/keys'
  },
  [SUPPORTED_PROVIDERS.DEEPSEEK]: {
    id: 'deepseek',
    name: 'DeepSeek',
    company: 'DeepSeek AI',
    description: 'DeepSeek-V3 və R1: Riyaziyyat, Fizika, Kimya və alqoritmik məntiqdə dərin analitik dəqiqlik.',
    defaultModel: 'deepseek-chat',
    availableModels: ['deepseek-chat', 'deepseek-reasoner'],
    pricing: {
      'deepseek-chat': { inputPer1M: 0.14, outputPer1M: 0.28 },
      'deepseek-reasoner': { inputPer1M: 0.55, outputPer1M: 2.19 }
    },
    website: 'https://platform.deepseek.com/api_keys'
  }
};
