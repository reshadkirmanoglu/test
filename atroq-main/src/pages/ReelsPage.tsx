// src/pages/ReelsPage.tsx
// Lingora-styled Educational Reels (9:16), Long-Form Video Lessons (16:9) & Quiz Explanations
// Connected to SQLite (/api/media-feed): EducationalMedia + VideoLessons + Quiz Question Explanations.

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  CirclePlay,
  Heart,
  Bookmark,
  Share2,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Upload,
  Volume2,
  VolumeX,
  Play,
  Sparkles,
  BookOpen,
  Clock,
  Check,
  X,
  Layers,
  GraduationCap,
  User as UserIcon,
  MonitorPlay,
  Smartphone,
  HelpCircle,
  Trash2,
  Link2,
  SlidersHorizontal,
} from 'lucide-react';
import type { User, Test } from '../types';
import { api } from '../lib/api';
import { useThemeLanguage } from '../context/ThemeLanguageContext';
import { UiSelect } from '../components/ui/Select';
import { getDefaultAvatarForRole } from '../lib/avatarUtils';
import { ReelItem, REEL_STYLES } from '../components/reels/ReelItem';
import { VideoGrid, ShortsShelf, WatchView } from '../components/reels/VideoLessons';

export interface ReelsPageProps {
  user: User;
  onNavigateTab?: (tab: string) => void;
  onStartTest?: (shareCodeOrId: string) => void;
  onOpenTeacherProfile?: (teacher: { id?: string; name: string }) => void;
}

export type MediaFormat = 'reel' | 'long_video';
export type MediaContentType = 'lesson_explanation' | 'quiz_explanation' | 'video_lesson';

export interface ReelSlide {
  title: string;
  formula?: string;
  body: string;
}

export interface MediaFeedItem {
  id: string;
  source?: 'media' | 'video_lesson' | 'quiz_question' | 'starter';
  can_delete?: boolean;
  teacher_id?: string;
  teacher_name: string;
  title: string;
  subject: string;
  grade: string;
  format: MediaFormat;
  content_type: MediaContentType;
  summary: string;
  slides: ReelSlide[];
  video_url?: string | null;
  duration_label: string;
  linked_test_id?: string | null;
  linked_test_title?: string | null;
  linked_share_code?: string | null;
  likes_count: number;
  created_at?: string;
}

const SUBJECT_FILTERS = [
  'Hamısı',
  'Riyaziyyat',
  'Fizika',
  'Kimya',
  'Azərbaycan dili',
  'İngilis dili',
  'Tarix',
  'Məntiq',
] as const;

const SUBJECT_GRADIENTS: Record<string, string> = {
  Riyaziyyat: 'from-[#1677FF] via-[#2B8CFF] to-[#5B8DEF]',
  Fizika: 'from-[#0EA5E9] via-[#2563EB] to-[#4F46E5]',
  Kimya: 'from-[#10B981] via-[#059669] to-[#0D9488]',
  'Azərbaycan dili': 'from-[#F97316] via-[#EA580C] to-[#E11D48]',
  'İngilis dili': 'from-[#7C5CFC] via-[#6366F1] to-[#2563EB]',
  Tarix: 'from-[#D97706] via-[#B45309] to-[#9333EA]',
  Məntiq: 'from-[#06B6D4] via-[#1677FF] to-[#7C5CFC]',
};

export const STARTER_MEDIA: MediaFeedItem[] = [
  {
    id: 'starter-math-1',
    source: 'starter',
    title: 'Kvadrat Tənliklərdə Viyet Teoremi — 60 Saniyədə',
    subject: 'Riyaziyyat',
    grade: '9-cu sinif',
    teacher_name: 'Nərmin Məmmədova',
    format: 'reel',
    content_type: 'quiz_explanation',
    duration_label: '01:00',
    likes_count: 142,
    summary: 'Çevrilmiş kvadrat tənliklərdə diskriminant hesablamadan köklərin cəmini və hasilini tapmaq üsulu.',
    slides: [
      {
        title: 'Əsas Düstur',
        formula: 'x² + px + q = 0  ⇒  x₁ + x₂ = -p,  x₁ · x₂ = q',
        body: 'Baş əmsal a = 1 olduqda köklərin cəmi əks işarə ilə ikinci əmsala, hasili isə sərbəst həddə bərabərdir.',
      },
      {
        title: 'Sual Nümunəsi',
        formula: 'x² - 7x + 12 = 0  ⇒  3 + 4 = 7,  3 · 4 = 12',
        body: 'Hasili 12, cəmi 7 olan iki ədəd axtarırıq: köklər dərhal x₁ = 3 və x₂ = 4 tapılır.',
      },
      {
        title: 'İmtahan Qaydası',
        formula: 'x₁² + x₂² = (x₁ + x₂)² - 2x₁x₂',
        body: 'Buraxılış suallarında bu eyniliklə kökləri ayrı-ayrı tapmadan cavabı 10 saniyədə hesablaya bilərsiniz.',
      },
    ],
  },
  {
    id: 'starter-phys-long-1',
    source: 'starter',
    title: 'Nyutonun Hərəkət Qanunları — Tam Video Dərs İzahı',
    subject: 'Fizika',
    grade: '10-cu sinif',
    teacher_name: 'Kamran Əliyev',
    format: 'long_video',
    content_type: 'video_lesson',
    duration_label: '14:30',
    likes_count: 98,
    summary: 'İnersial hesablama sistemləri, təcil vektoru və əvəzləyici qüvvənin təsirinin geniş dərs izahı.',
    slides: [
      {
        title: '1-ci Qanun — Ətalət',
        formula: '∑F = 0  ⇒  v = const',
        body: 'Xarici qüvvələrin əvəzləyicisi sıfır olduqda cisim sükunət halını və ya düzxətli bərabərsürətli hərəkətini saxlayır.',
      },
      {
        title: '2-ci Qanun — Dinamika',
        formula: 'F = m · a  |  a = F / m',
        body: 'Cismin aldığı təcil ona təsir edən əvəzləyici qüvvə ilə düz, kütlə ilə tərs mütənasibdir.',
      },
      {
        title: '3-cü Qanun — Qarşılıqlı Təsir',
        formula: 'F₁₂ = -F₂₁',
        body: 'İki cisim bir-birinə modulca bərabər, istiqamətcə əks olan və eyni düz xətt boyunca yönələn qüvvələrlə təsir edir.',
      },
    ],
  },
  {
    id: 'starter-chem-1',
    source: 'starter',
    title: 'Oksidləşmə Dərəcəsinin Sürətli Təyini',
    subject: 'Kimya',
    grade: '9-cu sinif',
    teacher_name: 'Leyla Quliyeva',
    format: 'reel',
    content_type: 'lesson_explanation',
    duration_label: '00:55',
    likes_count: 87,
    summary: 'Mürəkkəb birləşmələrdə elementlərin oksidləşmə dərəcəsini cəbri cəm sıfır qaydası ilə tapın.',
    slides: [
      {
        title: 'Sabit Dəyərlər',
        formula: 'H = +1  |  O = -2  |  IA qrup = +1',
        body: 'Adi birləşmələrdə hidrogen +1, oksigen isə -2 (peroksidlər və OF₂ istisna olmaqla) götürülür.',
      },
      {
        title: 'Hesablama Addımı',
        formula: 'K₂Cr₂O₇: 2(+1) + 2x + 7(-2) = 0  ⇒  x = +6',
        body: 'Neytral molekulda bütün atomların oksidləşmə dərəcələrinin cəmi həmişə 0-a bərabərdir.',
      },
      {
        title: 'Diqqət Nöqtəsi',
        formula: 'H₂O₂ → O = -1  |  OF₂ → O = +2',
        body: 'Testlərdə tez-tez düşən istisna birləşmələri əzbər saxlayın.',
      },
    ],
  },
  {
    id: 'starter-az-1',
    source: 'starter',
    title: 'Tabeli və Tabesiz Mürəkkəb Cümlə Fərqi',
    subject: 'Azərbaycan dili',
    grade: '11-ci sinif',
    teacher_name: 'Aynur Həsənova',
    format: 'reel',
    content_type: 'quiz_explanation',
    duration_label: '01:05',
    likes_count: 119,
    summary: 'DİM buraxılış imtahanlarında sintaktik təhlil suallarını 100% düzgün yazmaq üçün bağlayıcı açarı.',
    slides: [
      {
        title: 'Tabesiz Mürəkkəb Cümlə',
        formula: 'və, amma, ancaq, lakin, ya da, gah...',
        body: 'Tərəfləri bərabərhüquqludur; bir-birinə intonasiya və ya tabesizlik bağlayıcıları ilə bağlanır.',
      },
      {
        title: 'Tabeli Mürəkkəb Cümlə',
        formula: 'ki, çünki, əgər, baxmayaraq ki, -sa²',
        body: 'Baş və budaq cümlədən ibarətdir; bir tərəf digərindən məna və qrammatik cəhətdən asılı olur.',
      },
      {
        title: 'Sınaq İpucu',
        formula: 'Baş cümlədən sual ver → Budaq cavab verir',
        body: 'Bağlayıcını gizlədib cümlələr arası sual əlaqəsini yoxlamaqla növünü dəqiqləşdirin.',
      },
    ],
  },
  {
    id: 'starter-eng-long-1',
    source: 'starter',
    title: 'Conditionals (0, 1, 2, 3) — Tam Mövzu İzahı',
    subject: 'İngilis dili',
    grade: '11-ci sinif',
    teacher_name: 'Elvin Rəhimov',
    format: 'long_video',
    content_type: 'lesson_explanation',
    duration_label: '12:15',
    likes_count: 134,
    summary: 'Şərt budaq cümlələrinin bütün növləri, zaman uzlaşması və DİM test tələləri.',
    slides: [
      {
        title: 'First Conditional (Real)',
        formula: 'If + Present Simple, will + V1',
        body: 'Gələcəkdə baş verməsi mümkün olan real şərtlər üçün işlənir (If-dən sonra will gəlməz).',
      },
      {
        title: 'Second Conditional (Unreal Now)',
        formula: 'If + Past Simple (were), would + V1',
        body: 'İndiki zamanda xəyali və qeyri-real vəziyyətləri ifadə edir.',
      },
      {
        title: 'Third Conditional (Past)',
        formula: 'If + Past Perfect, would have + V3',
        body: 'Keçmişdə baş verməmiş hadisələrin təəssüf və nəticəsini bildirir.',
      },
    ],
  },
  {
    id: 'starter-logic-1',
    source: 'starter',
    title: 'Ədəd Ardıcıllıqlarında İkiqat Fərq Üsulu',
    subject: 'Məntiq',
    grade: 'Liseyə hazırlıq',
    teacher_name: 'Rəşad Kərimov',
    format: 'reel',
    content_type: 'quiz_explanation',
    duration_label: '00:50',
    likes_count: 91,
    summary: 'Qanunauyğunluğu dərhal görünməyən ardıcıllıqlarda ikinci pillə fərqlərlə həlli tapmaq.',
    slides: [
      {
        title: '1-ci Pillə Fərq',
        formula: '3, 7, 13, 21, 31, ?  →  +4, +6, +8, +10',
        body: 'Hədlər arasındakı artımlar sabit deyilsə, artımların öz arasındakı fərqi yazın.',
      },
      {
        title: '2-ci Pillə Fərq',
        formula: '+4 → +6 → +8 → +10 → (+12)',
        body: 'Artımlar hər addımda +2 böyüyür; növbəti artım +12 olacaq: 31 + 12 = 43.',
      },
      {
        title: 'Sürətli Yoxlama',
        formula: 'f(n) = n² + n + 1',
        body: 'Ardıcıllıq kvadrat funksiya xarakterlidirsə ikinci fərq həmişə sabit qalır.',
      },
    ],
  },
];

const LS_STATE_KEY = 'atroq_reels_state_v1';

interface SavedInteractionState {
  likedIds: string[];
  savedIds: string[];
}

function loadInteractionState(): SavedInteractionState {
  try {
    const raw = localStorage.getItem(LS_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        likedIds: Array.isArray(parsed.likedIds) ? parsed.likedIds : [],
        savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : [],
      };
    }
  } catch {}
  return { likedIds: [], savedIds: [] };
}

function getYouTubeEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch) {
    return `https://www.youtube.com/embed/${ytMatch[1]}`;
  }
  return null;
}

export const ReelsPage: React.FC<ReelsPageProps> = ({
  user,
  onNavigateTab,
  onStartTest,
  onOpenTeacherProfile,
}) => {
  const { language } = useThemeLanguage();
  const isTeacherOrAdmin = user.role === 'teacher' || user.role === 'admin';

  const [backendItems, setBackendItems] = useState<MediaFeedItem[]>([]);
  const [teacherTests, setTeacherTests] = useState<Test[]>([]);
  const [loadingFeed, setLoadingFeed] = useState<boolean>(true);

  const [selectedFormat, setSelectedFormat] = useState<'all' | MediaFormat>('all');
  const [selectedContentType, setSelectedContentType] = useState<'all' | MediaContentType>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('Hamısı');
  const [showFilterMenu, setShowFilterMenu] = useState<boolean>(false);
  const hasActiveFilter = selectedSubject !== 'Hamısı' || selectedContentType !== 'all';

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [watchingId, setWatchingId] = useState<string | null>(null);
  const [pendingReelId, setPendingReelId] = useState<string | null>(null);
  const browseRef = React.useRef<HTMLDivElement | null>(null);
  const [slideIndex, setSlideIndex] = useState<number>(0);
  const [slideByItemId, setSlideByItemId] = useState<Record<string, number>>({});
  const feedContainerRef = React.useRef<HTMLDivElement | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [interactionState, setInteractionState] = useState<SavedInteractionState>(() => loadInteractionState());

  // Upload / Publish Modal state
  const [showUploadModal, setShowUploadModal] = useState<boolean>(false);
  const [formFormat, setFormFormat] = useState<MediaFormat>('reel');
  const [formContentType, setFormContentType] = useState<MediaContentType>('quiz_explanation');
  const [formTitle, setFormTitle] = useState<string>('');
  const [formSubject, setFormSubject] = useState<string>('Riyaziyyat');
  const [formGrade, setFormGrade] = useState<string>('9-cu sinif');
  const [formDuration, setFormDuration] = useState<string>('01:00');
  const [formSummary, setFormSummary] = useState<string>('');
  const [formLinkedTestId, setFormLinkedTestId] = useState<string>('');
  const [formLinkedQuestionId, setFormLinkedQuestionId] = useState<string>('');
  const [formLinkedTestQuestions, setFormLinkedTestQuestions] = useState<any[]>([]);
  const [formVideoLink, setFormVideoLink] = useState<string>('');
  const [formVideoFile, setFormVideoFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string>('');

  // Quick "Videonu sualın həll izahı kimi işarələ" modal state
  const [linkTargetMedia, setLinkTargetMedia] = useState<MediaFeedItem | null>(null);
  const [quickLinkTestId, setQuickLinkTestId] = useState<string>('');
  const [quickLinkQuestions, setQuickLinkQuestions] = useState<any[]>([]);
  const [quickLinkQuestionId, setQuickLinkQuestionId] = useState<string>('');
  const [quickLinking, setQuickLinking] = useState<boolean>(false);
  const [linkToast, setLinkToast] = useState<string>('');

  useEffect(() => {
    if (!formLinkedTestId) {
      setFormLinkedTestQuestions([]);
      setFormLinkedQuestionId('');
      return;
    }
    api
      .getTestById(formLinkedTestId)
      .then((t) => {
        setFormLinkedTestQuestions(Array.isArray(t?.questions) ? t.questions : []);
        setFormLinkedQuestionId('');
      })
      .catch(() => setFormLinkedTestQuestions([]));
  }, [formLinkedTestId]);

  useEffect(() => {
    if (!quickLinkTestId) {
      setQuickLinkQuestions([]);
      setQuickLinkQuestionId('');
      return;
    }
    api
      .getTestById(quickLinkTestId)
      .then((t) => {
        setQuickLinkQuestions(Array.isArray(t?.questions) ? t.questions : []);
        setQuickLinkQuestionId('');
      })
      .catch(() => setQuickLinkQuestions([]));
  }, [quickLinkTestId]);

  const handleConfirmQuickLink = async () => {
    if (!linkTargetMedia || !quickLinkQuestionId) return;
    setQuickLinking(true);
    try {
      const targetUrl = linkTargetMedia.video_url || `edunex-media://${linkTargetMedia.id}`;
      await api.linkQuestionExplanationVideo(
        quickLinkQuestionId,
        targetUrl,
        linkTargetMedia.summary || `Video izah: ${linkTargetMedia.title}`
      );
      const qIdx = quickLinkQuestions.findIndex((q) => q.id === quickLinkQuestionId);
      setLinkToast(`Video Sual #${qIdx >= 0 ? qIdx + 1 : ''} üçün həll izahı kimi bağlandı.`);
      setTimeout(() => setLinkToast(''), 3500);
      setLinkTargetMedia(null);
      setQuickLinkTestId('');
      setQuickLinkQuestionId('');
    } catch (err) {
      console.error('Quick link failed:', err);
    } finally {
      setQuickLinking(false);
    }
  };

  const loadFeed = useCallback(async () => {
    try {
      setLoadingFeed(true);
      const data = await api.getMediaFeed();
      setBackendItems(Array.isArray(data?.items) ? data.items : []);
    } catch {
      setBackendItems([]);
    } finally {
      setLoadingFeed(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
    if (isTeacherOrAdmin) {
      api.getTests(user.id).then((list) => setTeacherTests(list || [])).catch(() => {});
    }
  }, [loadFeed, isTeacherOrAdmin, user.id]);

  const allItems = useMemo(() => [...backendItems, ...STARTER_MEDIA], [backendItems]);

  const filteredItems = useMemo(() => {
    return allItems.filter((item) => {
      if (selectedFormat !== 'all' && item.format !== selectedFormat) return false;
      if (selectedContentType !== 'all' && item.content_type !== selectedContentType) return false;
      if (selectedSubject !== 'Hamısı' && item.subject.toLowerCase() !== selectedSubject.toLowerCase()) {
        return false;
      }
      return true;
    });
  }, [allItems, selectedFormat, selectedContentType, selectedSubject]);

  useEffect(() => {
    setActiveIndex(0);
    setSlideIndex(0);
  }, [selectedFormat, selectedContentType, selectedSubject]);

  const activeItem = filteredItems[activeIndex] || filteredItems[0] || null;
  const activeSlides = activeItem?.slides && activeItem.slides.length > 0
    ? activeItem.slides
    : [{ title: activeItem?.title || '', formula: activeItem?.subject || '', body: activeItem?.summary || '' }];
  const currentSlide = activeSlides[slideIndex] || activeSlides[0];

  useEffect(() => {
    setSlideIndex(0);
  }, [activeItem?.id]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_STATE_KEY, JSON.stringify(interactionState));
    } catch {}
  }, [interactionState]);

  const scrollToFeedItem = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(filteredItems.length - 1, idx));
    const container = feedContainerRef.current;
    if (container) {
      const child = container.children[clamped] as HTMLElement | undefined;
      if (child) {
        child.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
    setActiveIndex(clamped);
  }, [filteredItems.length]);

  const goPrevItem = useCallback(() => {
    if (filteredItems.length === 0) return;
    const nextIdx = activeIndex > 0 ? activeIndex - 1 : filteredItems.length - 1;
    scrollToFeedItem(nextIdx);
  }, [activeIndex, filteredItems.length, scrollToFeedItem]);

  const goNextItem = useCallback(() => {
    if (filteredItems.length === 0) return;
    const nextIdx = activeIndex < filteredItems.length - 1 ? activeIndex + 1 : 0;
    scrollToFeedItem(nextIdx);
  }, [activeIndex, filteredItems.length, scrollToFeedItem]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showUploadModal || selectedFormat !== 'reel') return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        goPrevItem();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        goNextItem();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goPrevItem, goNextItem, showUploadModal, selectedFormat]);

  // Rəfdən klikləndikdə həmin reel-ə keç
  useEffect(() => {
    if (!pendingReelId || selectedFormat !== 'reel') return;
    const idx = filteredItems.findIndex((it) => it.id === pendingReelId);
    if (idx < 0) return;
    const t = window.setTimeout(() => {
      const el = feedContainerRef.current?.querySelector(`[data-reel-index="${idx}"]`) as HTMLElement | null;
      el?.scrollIntoView({ block: 'start' });
      setActiveIndex(idx);
      setPendingReelId(null);
    }, 60);
    return () => window.clearTimeout(t);
  }, [pendingReelId, selectedFormat, filteredItems]);

  // Sürüşdürəndə ekranın ortasındakı reel aktiv olur (avtomatik oynatma üçün)
  useEffect(() => {
    const root = feedContainerRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting && e.intersectionRatio >= 0.6) {
            const idx = Number((e.target as HTMLElement).dataset.reelIndex);
            if (!Number.isNaN(idx)) setActiveIndex(idx);
          }
        });
      },
      { root, threshold: [0.6] },
    );
    root.querySelectorAll('[data-reel-index]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [filteredItems]);

  const toggleLike = async (item: MediaFeedItem) => {
    const wasLiked = interactionState.likedIds.includes(item.id);
    const delta: 1 | -1 = wasLiked ? -1 : 1;
    setInteractionState((prev) => ({
      ...prev,
      likedIds: wasLiked
        ? prev.likedIds.filter((x) => x !== item.id)
        : [...prev.likedIds, item.id],
    }));
    if (item.source === 'media') {
      const res = await api.toggleMediaLike(item.id, delta);
      if (res.success) {
        setBackendItems((prev) =>
          prev.map((m) => (m.id === item.id ? { ...m, likes_count: res.likes_count } : m))
        );
      }
    }
  };

  const toggleSave = (id: string) => {
    setInteractionState((prev) => {
      const exists = prev.savedIds.includes(id);
      return {
        ...prev,
        savedIds: exists ? prev.savedIds.filter((x) => x !== id) : [...prev.savedIds, id],
      };
    });
  };

  const handleShare = async (item: MediaFeedItem) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', 'reels');
      await navigator.clipboard.writeText(`${item.title} — ${url.toString()}`);
    } catch {}
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDeleteMedia = async (item: MediaFeedItem) => {
    if (item.source !== 'media') return;
    try {
      await api.deleteMediaFeedItem(item.id);
      setBackendItems((prev) => prev.filter((x) => x.id !== item.id));
      setActiveIndex(0);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setUploadError('Başlıq daxil edin.');
      return;
    }

    try {
      setUploading(true);
      setUploadError('');

      let finalVideoUrl: string | null = formVideoLink.trim() || null;
      if (formVideoFile) {
        const uploaded = await api.uploadVideo(formVideoFile);
        finalVideoUrl = uploaded.url;
      }

      const rawLines = formSummary
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const slides: ReelSlide[] =
        rawLines.length > 0
          ? rawLines.slice(0, 4).map((line, i) => ({
              title: `Mərhələ ${i + 1}`,
              formula: i === 0 ? formSubject : '',
              body: line,
            }))
          : [
              {
                title: formTitle.trim(),
                formula: `${formSubject} • ${formGrade}`,
                body:
                  formFormat === 'long_video'
                    ? 'Müəllim tərəfindən hazırlanmış geniş video dərs.'
                    : 'Müəllim tərəfindən hazırlanmış qısa izah.',
              },
            ];

      const linkedTest = teacherTests.find((t) => t.id === formLinkedTestId) || null;

      const res = await api.createMediaFeedItem({
        teacher_id: user.id,
        teacher_name: user.full_name,
        title: formTitle.trim(),
        subject: formSubject,
        grade: formGrade.trim() || 'Ümumi',
        format: formFormat,
        content_type: formContentType,
        summary: rawLines.join(' ') || formTitle.trim(),
        slides,
        video_url: finalVideoUrl,
        duration_label: formDuration.trim() || (formFormat === 'long_video' ? '15:00' : '01:00'),
        linked_test_id: linkedTest?.id || null,
        linked_test_title: linkedTest?.title || null,
        linked_share_code: linkedTest?.share_code || null,
      });

      if (res.item) {
        setBackendItems((prev) => [res.item, ...prev]);
        setSelectedFormat('all');
        setSelectedContentType('all');
        setSelectedSubject('Hamısı');
        setActiveIndex(0);

        // Əgər konkret sual seçilibsə, videonu həmin sualın həll izahı kimi işarələ
        if (formLinkedQuestionId) {
          const targetUrl = finalVideoUrl || `edunex-media://${res.item.id}`;
          await api.linkQuestionExplanationVideo(
            formLinkedQuestionId,
            targetUrl,
            rawLines.join(' ') || formTitle.trim()
          );
          setLinkToast('Video seçilmiş sualın həll izahı kimi bağlandı.');
          setTimeout(() => setLinkToast(''), 3500);
        }
      }

      setShowUploadModal(false);
      setFormTitle('');
      setFormSummary('');
      setFormVideoLink('');
      setFormVideoFile(null);
      setFormLinkedTestId('');
      setFormLinkedQuestionId('');
    } catch (err: any) {
      setUploadError(err?.message || 'Yükləmə zamanı xəta baş verdi.');
    } finally {
      setUploading(false);
    }
  };

  const contentTypeMeta = (ct: MediaContentType) => {
    if (ct === 'quiz_explanation') {
      return {
        label: language === 'en' ? 'Quiz Explanation' : language === 'ru' ? 'Разбор вопроса' : 'Quiz / Sual İzahı',
        badge: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/25',
      };
    }
    if (ct === 'video_lesson') {
      return {
        label: language === 'en' ? 'Video Lesson' : language === 'ru' ? 'Видеоурок' : 'Video Dərs',
        badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
      };
    }
    return {
      label: language === 'en' ? 'Lesson Explanation' : language === 'ru' ? 'Объяснение темы' : 'Dərs İzahı',
      badge: 'bg-sky-500/15 text-[#1677FF] dark:text-[#60A9FF] border-sky-500/25',
    };
  };

  // "Reels" — TikTok lenti; "Video dərs" və "Hamısı" — YouTube üslubu (şəbəkə + izləmə səhifəsi)
  const isLandscapeView = selectedFormat !== 'reel';
  const reelItems = filteredItems.filter((it) => it.format === 'reel');
  const videoItems = filteredItems.filter((it) => it.format !== 'reel');
  const watchingItem = watchingId ? allItems.find((it) => it.id === watchingId) || null : null;
  const openReel = (it: MediaFeedItem) => {
    setPendingReelId(it.id);
    setWatchingId(null);
    setSelectedFormat('reel');
  };
  const openVideo = (it: MediaFeedItem) => {
    if (it.format === 'reel') return openReel(it);
    setWatchingId(it.id);
    browseRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const browseView = (
    <div ref={browseRef} className="w-full flex-1 min-h-0 overflow-y-auto">
      <div className="mx-auto w-full max-w-[1600px] px-1 sm:px-2 pb-10 flex flex-col gap-5">
        {watchingItem ? (
          (() => {
            const liked = interactionState.likedIds.includes(watchingItem.id);
            const canStart = Boolean((watchingItem.linked_share_code || watchingItem.linked_test_id) && onStartTest);
            return (
              <WatchView
                item={watchingItem}
                related={videoItems.filter((v) => v.id !== watchingItem.id)}
                embedUrl={getYouTubeEmbedUrl(watchingItem.video_url)}
                liked={liked}
                saved={interactionState.savedIds.includes(watchingItem.id)}
                likes={watchingItem.likes_count + (watchingItem.source !== 'media' && liked ? 1 : 0)}
                copied={copiedId === watchingItem.id}
                onBack={() => setWatchingId(null)}
                onOpen={openVideo}
                onLike={() => toggleLike(watchingItem)}
                onSave={() => toggleSave(watchingItem.id)}
                onShare={() => handleShare(watchingItem)}
                onOpenTeacher={() => onOpenTeacherProfile?.({ id: watchingItem.teacher_id, name: watchingItem.teacher_name })}
                onStartTest={canStart ? () => onStartTest!(watchingItem.linked_share_code || watchingItem.linked_test_id || '') : undefined}
              />
            );
          })()
        ) : (
          <>
            {selectedFormat === 'all' && <ShortsShelf items={reelItems} onOpen={openReel} />}
            {videoItems.length > 0 ? (
              <section className="glass-card p-5 sm:p-6 flex flex-col gap-4">
                {selectedFormat === 'all' && (
                  <h2 className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                    <span className="size-8 rounded-xl bg-[#EAF2FF] dark:bg-white/10 text-[#2F6BEA] dark:text-[#8DB6FF] grid place-items-center"><Play className="size-4" /></span>
                    Video dərslər
                  </h2>
                )}
                <VideoGrid items={videoItems} onOpen={openVideo} />
              </section>
            ) : (
              <p className="py-16 text-center text-sm text-slate-500">{loadingFeed ? 'Yüklənir…' : 'Bu filtr üzrə video dərs tapılmadı.'}</p>
            )}
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="relative w-full h-[calc(100vh-64px)] overflow-hidden flex flex-col items-center justify-center px-3 sm:px-6 py-2 select-none">
      {/* ================================================================== */}
      {/* 1. MİNİMAL ÜST ZOLAQ (Şaquli Reels-də overlay, Yatayda responsive) */}
      {/* ================================================================== */}
      <div
        className={
          isLandscapeView
            ? 'glass-card !rounded-full relative z-30 w-full max-w-[1600px] mb-5 p-1.5 flex items-center justify-between shrink-0'
            : 'absolute top-11 left-1/2 -translate-x-1/2 md:-translate-x-[calc(50%+30px)] z-30 w-[calc(100%-24px)] max-w-[min(390px,calc((100vh-88px)*9/16))] px-4 flex items-center justify-between pointer-events-none'
        }
      >
        {/* Yığcam mətn tabları */}
        <div className={`flex items-center pointer-events-auto ${isLandscapeView ? 'gap-1' : 'gap-3.5'}`}>
          {(
            [
              { id: 'all', label: 'Hamısı' },
              { id: 'reel', label: 'Reels' },
              { id: 'long_video', label: 'Video dərs' },
            ] as const
          ).map((fmt) => {
            const active = selectedFormat === fmt.id;
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => {
                  setWatchingId(null);
                  setSelectedFormat(fmt.id);
                }}
                className={`relative font-medium transition-colors cursor-pointer ${
                  isLandscapeView
                    ? active
                      ? 'h-9 px-4 rounded-full text-sm font-semibold brand-grad text-white shadow-[0_10px_20px_-12px_rgba(62,123,250,0.9)]'
                      : 'h-9 px-4 rounded-full text-sm text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-white/10'
                    : active
                      ? 'text-white drop-shadow'
                      : 'text-white/65 hover:text-white drop-shadow'
                }`}
              >
                {fmt.label}
                {active && !isLandscapeView && (
                  <span
                    className={`absolute left-0 right-0 bottom-0 h-[2px] rounded-full ${
                      isLandscapeView ? 'bg-[#155EEF] dark:bg-blue-400' : 'bg-white'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Sağ yuxarı: Kiçik uyğunlaşdırılmış Filtr və + ikon düymələri */}
        <div className={`flex items-center pointer-events-auto relative ${isLandscapeView ? 'gap-2 pr-0.5' : 'gap-1.5'}`}>
          <button
            type="button"
            onClick={() => setShowFilterMenu((v) => !v)}
            className={`relative rounded-full border flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              isLandscapeView
                ? showFilterMenu || hasActiveFilter
                  ? 'h-9 px-4 bg-[#EAF2FF] dark:bg-white/10 text-[#2F6BEA] dark:text-[#8DB6FF] border-transparent text-sm font-semibold'
                  : 'h-9 px-4 bg-white/80 dark:bg-white/5 text-slate-700 dark:text-slate-200 border-transparent hover:bg-white dark:hover:bg-white/10 text-sm font-semibold'
                : 'border-white/20'
            }`}
            style={
              isLandscapeView
                ? undefined
                : {
                    backgroundColor: showFilterMenu || hasActiveFilter ? 'rgba(255,255,255,0.92)' : 'rgba(0,0,0,0.42)',
                    color: showFilterMenu || hasActiveFilter ? '#0F172A' : '#FFFFFF',
                    backdropFilter: 'blur(12px)',
                    WebkitBackdropFilter: 'blur(12px)',
                  }
            }
            title="Filtr"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {isLandscapeView && <span>Filtr</span>}
            {hasActiveFilter && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#155EEF] ring-2 ring-white" />
            )}
          </button>

          {isTeacherOrAdmin && (
            <button
              type="button"
              onClick={() => {
                setShowFilterMenu(false);
                setShowUploadModal(true);
              }}
              className={
                isLandscapeView
                  ? 'h-9 px-4 rounded-full brand-grad text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-[0_10px_20px_-12px_rgba(62,123,250,0.9)] active:scale-[.975] transition-transform duration-150'
                  : 'w-8 h-8 rounded-full border border-white/20 flex items-center justify-center transition-colors cursor-pointer hover:opacity-90'
              }
              style={
                isLandscapeView
                  ? undefined
                  : { backgroundColor: 'rgba(62, 123, 250, 0.85)', color: '#FFFFFF', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }
              }
              title="Video paylaş"
            >
              <Plus className="w-4 h-4" />
              {isLandscapeView && <span>Video paylaş</span>}
            </button>
          )}

          {/* Şəffaf Glassmorphism Filtr Popover-i */}
          {showFilterMenu && (
            <div
              className="absolute top-10 right-0 w-64 rounded-2xl border border-white/20 p-3.5 shadow-2xl flex flex-col gap-3 z-40"
              style={{
                backgroundColor: 'rgba(15, 23, 42, 0.74)',
                backdropFilter: 'blur(18px)',
                WebkitBackdropFilter: 'blur(18px)',
                color: '#FFFFFF',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: '#FFFFFF' }}>
                  Filtrlər
                </span>
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubject('Hamısı');
                      setSelectedContentType('all');
                    }}
                    className="text-[11px] hover:underline cursor-pointer"
                    style={{ color: '#7DD3FC' }}
                  >
                    Sıfırla
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[10.5px] font-medium" style={{ color: 'rgba(255,255,255,0.6)' }}>
                  Fənn
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SUBJECT_FILTERS.map((subj) => {
                    const active = selectedSubject === subj;
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => setSelectedSubject(subj)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer border"
                        style={
                          active
                            ? {
                                backgroundColor: '#155EEF',
                                borderColor: '#3B82F6',
                                color: '#FFFFFF',
                              }
                            : {
                                backgroundColor: 'rgba(255,255,255,0.1)',
                                borderColor: 'rgba(255,255,255,0.12)',
                                color: 'rgba(255,255,255,0.9)',
                              }
                        }
                      >
                        {subj}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[10.5px] font-medium" style={{ color: 'rgba(255,255,255,0.6)' }}>
                  Məzmun növü
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { value: 'all', label: 'Hamısı' },
                      { value: 'quiz_explanation', label: 'Sual izahı' },
                      { value: 'lesson_explanation', label: 'Dərs izahı' },
                      { value: 'video_lesson', label: 'Video dərs' },
                    ] as const
                  ).map((ct) => {
                    const active = selectedContentType === ct.value;
                    return (
                      <button
                        key={ct.value}
                        type="button"
                        onClick={() => setSelectedContentType(ct.value)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer border"
                        style={
                          active
                            ? {
                                backgroundColor: '#155EEF',
                                borderColor: '#3B82F6',
                                color: '#FFFFFF',
                              }
                            : {
                                backgroundColor: 'rgba(255,255,255,0.1)',
                                borderColor: 'rgba(255,255,255,0.12)',
                                color: 'rgba(255,255,255,0.9)',
                              }
                        }
                      >
                        {ct.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ================================================================== */}
      {/* 2. TAM EKRAN MİNİMAL REELS LENTİ (Referans üslubu)                 */}
      {/* ================================================================== */}
      {isLandscapeView ? browseView : loadingFeed && allItems.length === 0 ? (
        <div className="w-full max-w-[390px] h-[min(calc(100vh-88px),720px)] rounded-[28px] bg-slate-900 border border-slate-800 flex items-center justify-center text-xs text-slate-400">
          Yüklənir...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="w-full max-w-[390px] h-[min(calc(100vh-88px),720px)] rounded-[28px] bg-slate-900 border border-slate-800 p-8 text-center flex flex-col items-center justify-center gap-3 text-white">
          <CirclePlay className="w-9 h-9 text-slate-400" />
          <p className="text-sm font-medium text-slate-200">
            Bu filtr üzrə video tapılmadı
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedFormat('all');
              setSelectedContentType('all');
              setSelectedSubject('Hamısı');
              setShowFilterMenu(false);
            }}
            className="h-8 px-4 rounded-xl bg-[#155EEF] hover:bg-[#1249C4] text-white text-xs font-medium cursor-pointer"
          >
            Filtrləri sıfırla
          </button>
        </div>
      ) : (
        <div
          ref={feedContainerRef}
          className="reels-feed w-full h-full overflow-y-auto snap-y snap-mandatory overscroll-contain"
        >
          {filteredItems.map((item, idx) => {
            const itemLiked = interactionState.likedIds.includes(item.id);
            const itemSaved = interactionState.savedIds.includes(item.id);
            const itemLikes = item.likes_count + (item.source !== 'media' && itemLiked ? 1 : 0);
            const canStart = Boolean((item.linked_share_code || item.linked_test_id) && onStartTest);
            return (
              <article
                key={item.id}
                data-reel-index={idx}
                className="snap-start snap-always shrink-0 w-full h-full flex items-center justify-center py-3"
              >
                <ReelItem
                  item={item}
                  active={idx === activeIndex}
                  landscape={false}
                  embedUrl={getYouTubeEmbedUrl(item.video_url)}
                  liked={itemLiked}
                  saved={itemSaved}
                  likes={itemLikes}
                  copied={copiedId === item.id}
                  muted={isMuted}
                  onToggleMute={() => setIsMuted((m) => !m)}
                  onLike={() => toggleLike(item)}
                  onSave={() => toggleSave(item.id)}
                  onShare={() => handleShare(item)}
                  onOpenTeacher={() => onOpenTeacherProfile?.({ id: item.teacher_id, name: item.teacher_name })}
                  onStartTest={canStart ? () => onStartTest!(item.linked_share_code || item.linked_test_id || '') : undefined}
                  onLinkQuestion={
                    isTeacherOrAdmin && teacherTests.length > 0
                      ? () => {
                          setLinkTargetMedia(item);
                          setQuickLinkTestId(item.linked_test_id || '');
                        }
                      : undefined
                  }
                  onDelete={item.can_delete ? () => handleDeleteMedia(item) : undefined}
                />
              </article>
            );
          })}
        </div>
      )}

      {!isLandscapeView && filteredItems.length > 1 && (
        <div className="hidden lg:flex flex-col items-center gap-2 absolute right-6 top-1/2 -translate-y-1/2 z-30">
          <button
            type="button"
            onClick={goPrevItem}
            className="size-10 rounded-full bg-white dark:bg-slate-900 border border-[#E6EFFA] dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#1677FF] grid place-items-center cursor-pointer transition-colors"
            aria-label="Əvvəlki video"
          >
            <ChevronUp className="size-5" />
          </button>
          <span className="text-[11px] font-semibold text-slate-400 tabular-nums">{activeIndex + 1}/{filteredItems.length}</span>
          <button
            type="button"
            onClick={goNextItem}
            className="size-10 rounded-full bg-white dark:bg-slate-900 border border-[#E6EFFA] dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#1677FF] grid place-items-center cursor-pointer transition-colors"
            aria-label="Növbəti video"
          >
            <ChevronDown className="size-5" />
          </button>
        </div>
      )}
      <style>{REEL_STYLES}</style>

      {/* ================================================================== */}
      {/* 3. YENİ VIDEO / REEL PAYLAŞMA MODALI (Müəllim / Admin)             */}
      {/* ================================================================== */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#141F36] border border-[#E6EFFA] dark:border-white/10 rounded-[28px] shadow-2xl max-w-lg w-full p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200/70 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#1677FF] text-white flex items-center justify-center">
                  <CirclePlay className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Yeni Dərs İzahı / Video Paylaş
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Reels (9:16) və ya Uzun Metrajlı Video Dərs (16:9) kimi yayımlayın.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMedia} className="flex flex-col gap-3.5">
              {/* Format selector */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFormFormat('reel');
                    if (formDuration === '15:00') setFormDuration('01:00');
                  }}
                  className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 cursor-pointer transition-all ${
                    formFormat === 'reel'
                      ? 'bg-[#E7F2FF] dark:bg-[#1A84FF]/20 border-[#1677FF] text-[#1677FF] dark:text-[#60A9FF]'
                      : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Smartphone className="w-4.5 h-4.5 shrink-0" />
                  <div>
                    <span className="text-xs font-extrabold block">Reels (9:16)</span>
                    <span className="text-[10px] opacity-80 block">Suala cavab / qısa izah</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFormFormat('long_video');
                    if (formDuration === '01:00') setFormDuration('15:00');
                  }}
                  className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 cursor-pointer transition-all ${
                    formFormat === 'long_video'
                      ? 'bg-[#E7F2FF] dark:bg-[#1A84FF]/20 border-[#1677FF] text-[#1677FF] dark:text-[#60A9FF]'
                      : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <MonitorPlay className="w-4.5 h-4.5 shrink-0" />
                  <div>
                    <span className="text-xs font-extrabold block">Video Dərs (16:9)</span>
                    <span className="text-[10px] opacity-80 block">Uzun metrajlı dərs</span>
                  </div>
                </button>
              </div>

              {/* Content Type */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Məzmun növü
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'quiz_explanation', label: 'Quiz / Sual İzahı' },
                      { id: 'lesson_explanation', label: 'Dərs İzahı' },
                      { id: 'video_lesson', label: 'Video Dərs' },
                    ] as const
                  ).map((ct) => (
                    <button
                      key={ct.id}
                      type="button"
                      onClick={() => setFormContentType(ct.id)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-bold border cursor-pointer transition-all ${
                        formContentType === ct.id
                          ? 'bg-[#1677FF] text-white border-[#1677FF]'
                          : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {ct.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Başlıq
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Məs: Triqonometrik eyniliklərin izahı"
                  className="atroq-input text-xs"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Fənn
                  </label>
                  <select
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                    className="atroq-input text-xs"
                  >
                    {SUBJECT_FILTERS.filter((s) => s !== 'Hamısı').map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Sinif
                  </label>
                  <input
                    type="text"
                    value={formGrade}
                    onChange={(e) => setFormGrade(e.target.value)}
                    placeholder="9-cu sinif"
                    className="atroq-input text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Müddət
                  </label>
                  <input
                    type="text"
                    value={formDuration}
                    onChange={(e) => setFormDuration(e.target.value)}
                    placeholder="01:00"
                    className="atroq-input text-xs"
                  />
                </div>
              </div>

              {teacherTests.length > 0 && (
                <div className="space-y-2">
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      Əlaqəli Test / Quiz (istəyə bağlı)
                    </label>
                    <select
                      value={formLinkedTestId}
                      onChange={(e) => setFormLinkedTestId(e.target.value)}
                      className="atroq-input text-xs"
                    >
                      <option value="">Test seçilməyib</option>
                      {teacherTests.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title} ({t.subject})
                        </option>
                      ))}
                    </select>
                  </div>

                  {formLinkedTestId && formLinkedTestQuestions.length > 0 && (
                    <div>
                      <label className="text-xs font-bold text-emerald-700 dark:text-emerald-300 block mb-1">
                        Həll izahı olduğu sualı işarələ (istəyə bağlı)
                      </label>
                      <select
                        value={formLinkedQuestionId}
                        onChange={(e) => setFormLinkedQuestionId(e.target.value)}
                        className="atroq-input text-xs"
                      >
                        <option value="">Konkret sual seçilməyib (bütün testə bağlıdır)</option>
                        {formLinkedTestQuestions.map((q, idx) => (
                          <option key={q.id} value={q.id}>
                            Sual #{idx + 1} — {String(q.question_text || '').replace(/<[^>]+>/g, '').slice(0, 65)}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  İzah və ya Addımlar (hər sətir bir slayd)
                </label>
                <textarea
                  rows={3}
                  value={formSummary}
                  onChange={(e) => setFormSummary(e.target.value)}
                  placeholder="1-ci addım: Şərti təhlil edirik&#10;2-ci addım: Düsturu tətbiq edirik"
                  className="atroq-input text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1 mb-1">
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Video / YouTube linki</span>
                  </label>
                  <input
                    type="url"
                    value={formVideoLink}
                    onChange={(e) => setFormVideoLink(e.target.value)}
                    placeholder="https://youtube.com/..."
                    className="atroq-input text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1 mb-1">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Və ya video fayl (MP4)</span>
                  </label>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    onChange={(e) => setFormVideoFile(e.target.files?.[0] || null)}
                    className="atroq-input text-[11px] py-1.5"
                  />
                </div>
              </div>

              {uploadError && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs">
                  {uploadError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 rounded-full border border-slate-300/70 dark:border-white/15 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-5 py-2.5 rounded-full bg-[#1677FF] hover:bg-[#0D65E8] text-white text-xs font-bold shadow-md shadow-[#1677FF]/25 disabled:opacity-50 cursor-pointer"
                >
                  {uploading ? 'Yüklənir...' : 'Yayımla'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Videonu Sualın Həll İzahı Kimi Bağla Modalı */}
      {linkTargetMedia && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Videonu sualın həll izahı kimi işarələ
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                  {linkTargetMedia.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLinkTargetMedia(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Test seçin
                </label>
                <select
                  value={quickLinkTestId}
                  onChange={(e) => setQuickLinkTestId(e.target.value)}
                  className="atroq-input text-xs"
                >
                  <option value="">Test seçin...</option>
                  {teacherTests.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.subject})
                    </option>
                  ))}
                </select>
              </div>

              {quickLinkTestId && (
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Sualı seçin
                  </label>
                  {quickLinkQuestions.length === 0 ? (
                    <div className="text-xs text-slate-400 py-2">Bu testdə sual tapılmadı.</div>
                  ) : (
                    <select
                      value={quickLinkQuestionId}
                      onChange={(e) => setQuickLinkQuestionId(e.target.value)}
                      className="atroq-input text-xs"
                    >
                      <option value="">Sual seçin...</option>
                      {quickLinkQuestions.map((q, idx) => (
                        <option key={q.id} value={q.id}>
                          Sual #{idx + 1} — {String(q.question_text || '').replace(/<[^>]+>/g, '').slice(0, 70)}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLinkTargetMedia(null)}
                className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Ləğv et
              </button>
              <button
                type="button"
                disabled={!quickLinkQuestionId || quickLinking}
                onClick={handleConfirmQuickLink}
                className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {quickLinking ? 'Bağlanır...' : 'Həll izahı kimi bağla'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast bildirişi */}
      {linkToast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-lg">
          {linkToast}
        </div>
      )}
    </div>
  );
};

export default ReelsPage;
