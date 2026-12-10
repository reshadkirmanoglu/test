// src/lib/listeningTestEngine.ts
// EDUNEX – Xarici Dillər Üzrə Dinləmə (Listening) Test Mühərriki
// Dəstəklənən dillər: İngilis, Rus, Alman, Fransız
// Audio TTS (Web Speech API) + Xüsusi Audio Yükləmə + A1-B2 səviyyəli DİM standartlı dinləmə mətnləri və sualları

import { Question, QuestionOption } from '../types';

export type ListeningLanguage = 'ingilis_dili' | 'rus_dili' | 'alman_dili' | 'fransiz_dili';
export type ListeningLevel = 'A1' | 'A2' | 'B1' | 'B2';
export type ListeningSpeed = 0.8 | 1.0 | 1.2;
export type VoiceGender = 'female' | 'male';

export interface ListeningTestConfig {
  language: ListeningLanguage;
  level: ListeningLevel;
  grade?: string;
  speed: ListeningSpeed;
  maxPlays: number; // 1, 2 və ya 99 (limitsiz)
  voiceGender: VoiceGender;
  questionCount: number; // e.g. 5, 8, 10
  topic?: string;
  customAudioUrl?: string;
}

export interface GeneratedListeningPackage {
  passageTitle: string;
  passageText: string;
  language: ListeningLanguage;
  locale: string;
  level: ListeningLevel;
  questions: Question[];
  audioConfig: {
    speed: ListeningSpeed;
    maxPlays: number;
    voiceGender: VoiceGender;
    customAudioUrl?: string;
  };
}

// -------------------------------------------------------------
// DİNLƏMƏ MƏTNLƏRİ VƏ SUALLARI BAZASI
// -------------------------------------------------------------
interface PassageTemplate {
  id: string;
  language: ListeningLanguage;
  level: ListeningLevel;
  title: string;
  text: string;
  questions: Array<{
    text: string;
    type: 'single_choice' | 'open_ended';
    options?: string[]; // 4 options
    correct: string;
    explanation: string;
  }>;
}

const LISTENING_TEMPLATES: PassageTemplate[] = [
  // 1. İNGİLİS DİLİ (A1/A2 - School & Routine)
  {
    id: 'en_a1_school',
    language: 'ingilis_dili',
    level: 'A1',
    title: 'A School Day in London',
    text: `Hello, my name is David. I am twelve years old and I live in London. Every morning, I wake up at seven o'clock. I have breakfast with my family at half past seven. We usually eat eggs, toast, and drink orange juice. My school starts at half past eight. My favorite subject is Science because we do exciting experiments in the laboratory. During the lunch break at one o'clock, I play football with my classmates in the school yard. Classes finish at three o'clock, and then I walk home with my best friend Alex. In the evening, I read books and do my homework.`,
    questions: [
      {
        text: 'What time does David wake up every morning?',
        type: 'single_choice',
        options: ['At six o’clock', 'At seven o’clock', 'At half past seven', 'At eight o’clock'],
        correct: 'B',
        explanation: 'According to the audio, David says: "Every morning, I wake up at seven o’clock."'
      },
      {
        text: 'Why is Science David’s favorite subject?',
        type: 'single_choice',
        options: [
          'Because the teacher gives no homework',
          'Because they play football in class',
          'Because they do exciting experiments in the laboratory',
          'Because it is the easiest lesson'
        ],
        correct: 'C',
        explanation: 'David explains: "My favorite subject is Science because we do exciting experiments in the laboratory."'
      },
      {
        text: 'What do David and his classmates do during the lunch break?',
        type: 'single_choice',
        options: [
          'They play chess in the library',
          'They play football in the school yard',
          'They go to the cinema',
          'They sleep in the classroom'
        ],
        correct: 'B',
        explanation: 'He says: "During the lunch break at one o’clock, I play football with my classmates in the school yard."'
      },
      {
        text: 'How does David return home after school finishes?',
        type: 'single_choice',
        options: ['By school bus', 'By underground train', 'He walks home with Alex', 'His parents drive him'],
        correct: 'C',
        explanation: 'He states: "Classes finish at three o’clock, and then I walk home with my best friend Alex."'
      },
      {
        text: 'What does David do in the evening according to the text?',
        type: 'open_ended',
        correct: 'He reads books and does his homework.',
        explanation: 'The audio concludes: "In the evening, I read books and do my homework."'
      }
    ]
  },

  // 2. İNGİLİS DİLİ (B1/B2 - Technology & Nature)
  {
    id: 'en_b1_nature',
    language: 'ingilis_dili',
    level: 'B1',
    title: 'Renewable Energy and Clean Future',
    text: `Global warming is one of the most pressing challenges of our modern era. In recent years, countries worldwide have begun investing heavily in renewable energy sources such as wind, solar, and hydroelectric power. Unlike fossil fuels, solar energy does not emit harmful greenhouse gases into the atmosphere. For instance, northern regions are utilizing offshore wind turbines that generate sufficient electricity to power thousands of residential homes. Scientists argue that transitioning to clean energy will not only preserve biological diversity but also stimulate economic innovation by creating thousands of new technological careers for young engineers.`,
    questions: [
      {
        text: 'What is highlighted as one of the most pressing challenges of our modern era?',
        type: 'single_choice',
        options: ['Space exploration', 'Global warming', 'Urban traffic congestion', 'Lack of tourism'],
        correct: 'B',
        explanation: 'The speaker states: "Global warming is one of the most pressing challenges of our modern era."'
      },
      {
        text: 'What is the main advantage of solar energy mentioned in the passage?',
        type: 'single_choice',
        options: [
          'It is completely free to construct',
          'It does not emit harmful greenhouse gases',
          'It only works during rainy days',
          'It replaces wind energy completely'
        ],
        correct: 'B',
        explanation: 'The text states: "Unlike fossil fuels, solar energy does not emit harmful greenhouse gases into the atmosphere."'
      },
      {
        text: 'Where are wind turbines commonly installed in northern regions?',
        type: 'single_choice',
        options: ['Inside metropolitan cities', 'Offshore in coastal waters', 'In underground tunnels', 'In desert valleys'],
        correct: 'B',
        explanation: 'The passage says: "northern regions are utilizing offshore wind turbines."'
      },
      {
        text: 'According to scientists, what secondary benefit does clean energy offer besides environmental preservation?',
        type: 'single_choice',
        options: [
          'It decreases international trade',
          'It stimulates economic innovation and creates engineering jobs',
          'It eliminates the need for modern education',
          'It makes electricity more expensive'
        ],
        correct: 'B',
        explanation: 'The speaker notes: "stimulate economic innovation by creating thousands of new technological careers for young engineers."'
      },
      {
        text: 'Summarize the primary thesis of the listening passage in one sentence.',
        type: 'open_ended',
        correct: 'Transitioning to renewable energy sources like wind and solar protects the environment and stimulates economic growth.',
        explanation: 'The passage argues that clean renewable energy addresses global warming while generating economic innovation.'
      }
    ]
  },

  // 3. RUS DİLİ (A1/A2 - Семья и каникулы)
  {
    id: 'ru_a1_family',
    language: 'rus_dili',
    level: 'A1',
    title: 'Летние каникулы в Баку',
    text: `Здравствуйте! Меня зовут Анна. Прошлым летом я вместе со своей семьей поехала в Баку. Это удивительный и красивый город на берегу Каспийского моря. Каждый день мы гуляли по Приморскому бульвару, любовались современным комплексом «Пламенные башни» и древней Девичьей башней в Ичеришехер. Погода была очень солнечной и тёплой. Нам особенно понравилась национальная азербайджанская кухня: мы пробовали вкусный шах-плов и горячий чай с чабрецом. Я нашла много новых друзей и обязательно хочу вернуться сюда снова следующим летом.`,
    questions: [
      {
        text: 'Куда Анна поехала прошлым летом со своей семьёй?',
        type: 'single_choice',
        options: ['В Москву', 'В Баку', 'В Санкт-Петербург', 'В Париж'],
        correct: 'B',
        explanation: 'В аудио Анна говорит: "Прошлым летом я вместе со своей семьей поехала в Баку."'
      },
      {
        text: 'Какие исторические и современные памятники посетила Анна?',
        type: 'single_choice',
        options: [
          'Красную площадь и Кремль',
          '«Пламенные башни» и Девичью башню',
          'Эйфелеву башню и Лувр',
          'Биг-Бен и Тауэрский мост'
        ],
        correct: 'B',
        explanation: 'В тексте: "любовались современным комплексом «Пламенные башни» и древней Девичьей башней в Ичеришехер."'
      },
      {
        text: 'Какое национальное азербайджанское блюдо особенно понравилось семье Анны?',
        type: 'single_choice',
        options: ['Блины', 'Шах-плов', 'Пельмени', 'Пицца'],
        correct: 'B',
        explanation: 'Анна говорит: "мы пробовали вкусный шах-плов и горячий чай с чабрецом."'
      },
      {
        text: 'Какая была погода во время их поездки?',
        type: 'single_choice',
        options: ['Дождливая и холодная', 'Очень солнечная и тёплая', 'Ветреная и снежная', 'Пасмурная'],
        correct: 'B',
        explanation: 'В тексте: "Погода была очень солнечной и тёплой."'
      },
      {
        text: 'Почему Анна хочет вернуться в Баку следующим летом?',
        type: 'open_ended',
        correct: 'Потому что ей понравился город, кухня и она нашла много новых друзей.',
        explanation: 'Анна отмечает дружелюбную атмосферу и новые знакомства.'
      }
    ]
  },

  // 4. ALMAN DİLİ (A1/A2 - Freizeit und Hobbys)
  {
    id: 'de_a1_hobby',
    language: 'alman_dili',
    level: 'A1',
    title: 'Mein Wochenende in Berlin',
    text: `Guten Tag! Ich heiße Lukas und bin fünfzehn Jahre alt. Ich wohne in Berlin. Am Wochenende habe ich viel Freizeit. Samstags spiele ich gerne Tennis mit meinem Bruder. Nachmittags besuchen wir das Deutsche Technikmuseum, weil Technik mein Lieblingsfach in der Schule ist. Am Sonntag mache ich eine Radtour durch den Tiergarten und trinke frischen Apfelsaft im Parkcafé. Deutsch lernen macht großen Spaß, und ich freue mich immer auf neue Abenteuer mit meinen Schulfreunden.`,
    questions: [
      {
        text: 'Wo wohnt Lukas?',
        type: 'single_choice',
        options: ['In München', 'In Berlin', 'In Wien', 'In Hamburg'],
        correct: 'B',
        explanation: 'Lukas sagt im Text: "Ich heiße Lukas und bin fünfzehn Jahre alt. Ich wohne in Berlin."'
      },
      {
        text: 'Was macht Lukas am Samstagnachmittag?',
        type: 'single_choice',
        options: [
          'Er bleibt den ganzen Tag zu Hause',
          'Er besucht das Deutsche Technikmuseum',
          'Er spielt Klavier',
          'Er fliegt nach Frankfurt'
        ],
        correct: 'B',
        explanation: 'Er erklärt: "Nachmittags besuchen wir das Deutsche Technikmuseum."'
      },
      {
        text: 'Welchen Sport treibt Lukas am Samstag?',
        type: 'single_choice',
        options: ['Fußball', 'Tennis mit seinem Bruder', 'Schwimmen', 'Basketball'],
        correct: 'B',
        explanation: 'Im Text: "Samstags spiele ich gerne Tennis mit meinem Bruder."'
      },
      {
        text: 'Was macht Lukas am Sonntag im Tiergarten?',
        type: 'single_choice',
        options: [
          'Er macht eine Radtour und trinkt Apfelsaft',
          'Er liest eine Zeitung in der Bibliothek',
          'Er kauft neue Schuhe',
          'Er lernt für die Mathematikprüfung'
        ],
        correct: 'A',
        explanation: 'Er sagt: "Am Sonntag mache ich eine Radtour durch den Tiergarten und trinke frischen Apfelsaft."'
      },
      {
        text: 'Wie alt ist Lukas laut dem Hörtext?',
        type: 'open_ended',
        correct: 'Lukas ist fünfzehn (15) Jahre alt.',
        explanation: 'Er stellt sich vor: "Ich bin fünfzehn Jahre alt."'
      }
    ]
  },

  // 5. FRANSIZ DİLİ (A1/A2 - Voyage et Culture)
  {
    id: 'fr_a1_voyage',
    language: 'fransiz_dili',
    level: 'A1',
    title: 'Une Journée à Paris',
    text: `Bonjour! Je m'appelle Claire. Aujourd'hui, je visite Paris pour la première fois avec mes camarades de classe. Ce matin, nous avons admiré la Tour Eiffel et pris un bateau sur la Seine. Le temps est magnifique et le soleil brille. À midi, nous avons déjeuné dans un petit café français: j'ai mangé un croissant chaud et bu un chocolat chaud. L'après-midi, notre professeur nous emmène visiter le Musée du Louvre pour voir la Joconde. J'adore la langue française et j'espère voyager souvent!`,
    questions: [
      {
        text: 'Avec qui Claire visite-t-elle Paris?',
        type: 'single_choice',
        options: ['Avec ses grands-parents', 'Avec ses camarades de classe', 'Seule', 'Avec son entraîneur'],
        correct: 'B',
        explanation: 'Claire dit: "Aujourd\'hui, je visite Paris pour la première fois avec mes camarades de classe."'
      },
      {
        text: 'Qu’est-ce que Claire a mangé au café à midi?',
        type: 'single_choice',
        options: ['Une pizza', 'Un croissant chaud', 'Du poisson', 'Une salade verte'],
        correct: 'B',
        explanation: 'Elle précise: "j\'ai mangé un croissant chaud et bu un chocolat chaud."'
      },
      {
        text: 'Quel célèbre musée Claire va-t-elle visiter l’après-midi?',
        type: 'single_choice',
        options: ['Le Musée d’Orsay', 'Le Musée du Louvre', 'Le Musée Picasso', 'Le Centre Pompidou'],
        correct: 'B',
        explanation: 'Elle annonce: "notre professeur nous emmène visiter le Musée du Louvre pour voir la Joconde."'
      },
      {
        text: 'Quel monument ont-ils admiré ce matin?',
        type: 'single_choice',
        options: ['La Tour Eiffel', 'L’Arc de Triomphe', 'Le Panthéon', 'Le Sacré-Cœur'],
        correct: 'A',
        explanation: 'Dans le texte: "Ce matin, nous avons admiré la Tour Eiffel et pris un bateau sur la Seine."'
      },
      {
        text: 'Quelle célèbre œuvre d’art Claire verra-t-elle au Musée du Louvre?',
        type: 'open_ended',
        correct: 'La Joconde (Mona Lisa).',
        explanation: 'Elle indique explicitement vouloir voir la Joconde au Louvre.'
      }
    ]
  }
];

// Helper to get voice locale for language
export function getLocaleForLanguage(lang: ListeningLanguage): string {
  switch (lang) {
    case 'ingilis_dili':
      return 'en-US';
    case 'rus_dili':
      return 'ru-RU';
    case 'alman_dili':
      return 'de-DE';
    case 'fransiz_dili':
      return 'fr-FR';
    default:
      return 'en-US';
  }
}

export function getLanguageTitle(lang: ListeningLanguage): string {
  switch (lang) {
    case 'ingilis_dili':
      return 'İngilis dili';
    case 'rus_dili':
      return 'Rus dili';
    case 'alman_dili':
      return 'Alman dili';
    case 'fransiz_dili':
      return 'Fransız dili';
    default:
      return 'Xarici dil';
  }
}

// -------------------------------------------------------------
// DİNLƏMƏ TEST GENERASİYASI
// -------------------------------------------------------------
export function generateListeningTest(config: ListeningTestConfig): GeneratedListeningPackage {
  const { language, level, speed, maxPlays, voiceGender, questionCount, customAudioUrl } = config;
  const locale = getLocaleForLanguage(language);

  // Match template by language and level
  let template = LISTENING_TEMPLATES.find(t => t.language === language && t.level === level);
  if (!template) {
    template = LISTENING_TEMPLATES.find(t => t.language === language) || LISTENING_TEMPLATES[0];
  }

  const letters = ['A', 'B', 'C', 'D', 'E'];
  const questions: Question[] = [];

  // Generate requested number of questions (replicating/cycling if needed)
  const targetCount = Math.max(3, Math.min(15, questionCount || 5));

  for (let i = 0; i < targetCount; i++) {
    const rawQ = template.questions[i % template.questions.length];
    const isClosed = rawQ.type === 'single_choice' && rawQ.options && rawQ.options.length > 0;

    let options: QuestionOption[] = [];
    let correctLetter = 'A';

    if (isClosed && rawQ.options) {
      options = rawQ.options.map((optText, optIdx) => {
        const id = letters[optIdx];
        const isCorr = id === rawQ.correct;
        if (isCorr) correctLetter = id;
        return {
          id,
          text: optText,
          is_correct: isCorr
        };
      });
    }

    questions.push({
      id: `listen_${Date.now()}_${i + 1}`,
      subject: getLanguageTitle(language),
      topic: `Dinləmə: ${template.title}`,
      question_text: `${i + 1}. ${rawQ.text}`,
      question_type: isClosed ? 'single_choice' : 'open_ended',
      options,
      correct_answer: isClosed ? correctLetter : rawQ.correct,
      points: isClosed ? 4 : 6,
      explanation: rawQ.explanation,
      is_listening: true,
      listening_passage: template.text,
      order_index: i
    });
  }

  return {
    passageTitle: template.title,
    passageText: template.text,
    language,
    locale,
    level,
    questions,
    audioConfig: {
      speed,
      maxPlays,
      voiceGender,
      customAudioUrl
    }
  };
}

// -------------------------------------------------------------
// WEB SPEECH AUDIO SİNTESATOR SİSTEMİ
// -------------------------------------------------------------
export class ListeningSpeechController {
  private utterance: SpeechSynthesisUtterance | null = null;
  private isSpeaking = false;
  private onEndCallback: (() => void) | null = null;

  public speak(
    text: string,
    localeOrLang: string,
    speed: number,
    gender: VoiceGender = 'female',
    onStart?: () => void,
    onEnd?: () => void,
    onError?: (err?: any) => void
  ): boolean {
    if (!('speechSynthesis' in window)) {
      console.warn('SpeechSynthesis is not supported in this browser.');
      return false;
    }

    // Cancel existing speech
    window.speechSynthesis.cancel();

    const realLocale = localeOrLang.includes('-') ? localeOrLang : getLocaleForLanguage(localeOrLang as any);

    const u = new SpeechSynthesisUtterance(text);
    u.lang = realLocale;
    u.rate = Math.max(0.7, Math.min(1.4, speed));
    u.pitch = gender === 'female' ? 1.05 : 0.9;

    // Pick best matching voice
    const voices = window.speechSynthesis.getVoices();
    const langVoices = voices.filter(v => v.lang.toLowerCase().startsWith(realLocale.substring(0, 2).toLowerCase()));

    if (langVoices.length > 0) {
      // Find voice matching gender or name
      const preferred = langVoices.find(v => {
        const name = v.name.toLowerCase();
        return gender === 'female'
          ? name.includes('female') || name.includes('samantha') || name.includes('zira') || name.includes('anna') || name.includes('claire')
          : name.includes('male') || name.includes('david') || name.includes('george') || name.includes('stefan');
      });
      u.voice = preferred || langVoices[0];
    }

    u.onstart = () => {
      this.isSpeaking = true;
      onStart?.();
    };

    u.onend = () => {
      this.isSpeaking = false;
      onEnd?.();
      this.onEndCallback?.();
    };

    u.onerror = (e) => {
      console.warn('SpeechSynthesis error:', e);
      this.isSpeaking = false;
      onError?.(e);
      onEnd?.();
    };

    this.utterance = u;
    this.onEndCallback = onEnd || null;

    window.speechSynthesis.speak(u);
    return true;
  }

  public pause(): void {
    if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
    }
  }

  public resume(): void {
    if ('speechSynthesis' in window && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  }

  public stop(): void {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      this.isSpeaking = false;
    }
  }

  public isActive(): boolean {
    return 'speechSynthesis' in window && (window.speechSynthesis.speaking || window.speechSynthesis.pending);
  }
}
