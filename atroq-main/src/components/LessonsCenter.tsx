// src/components/LessonsCenter.tsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  FileText,
  Box,
  FolderOpen,
  Sparkles,
  ClipboardCheck,
  Search,
  Plus,
  Trash2,
  Printer,
  ExternalLink,
  CheckCircle2,
  Clock,
  Send,
  Play,
  X,
  Upload,
  GraduationCap,
} from 'lucide-react';
import {
  GRADES,
  SUBJECTS,
  loadLessonsDb,
  saveLessonsDb,
  type LessonsDatabase,
  type TextbookItem,
  type LessonPlanItem,
  type InteractiveLessonItem,
  type TopicMaterialItem,
  type HomeworkAssignment,
} from '../lib/lessonsStore';
import { PdfJsReaderModal } from './PdfJsReaderModal';

export type LessonModuleId =
  | 'textbooks'
  | 'lesson_prep'
  | 'interactive'
  | 'materials'
  | 'ai_tutor'
  | 'homework';

interface LessonsCenterProps {
  role: 'teacher' | 'student' | 'admin';
  userId: string;
  userName: string;
}

export const LessonsCenter: React.FC<LessonsCenterProps> = ({ role, userId, userName }) => {
  const isTeacher = role === 'teacher' || role === 'admin';
  const [db, setDb] = useState<LessonsDatabase>(() => loadLessonsDb());
  const [activeModule, setActiveModule] = useState<LessonModuleId | null>(null);

  // Shared filters
  const [selectedGrade, setSelectedGrade] = useState<string>('Hamısı');
  const [selectedSubject, setSelectedSubject] = useState<string>('Hamısı');
  const [selectedSection, setSelectedSection] = useState<string>('Hamısı');
  const [searchQuery, setSearchQuery] = useState('');

  // Textbook reader modal
  const [readingBook, setReadingBook] = useState<TextbookItem | null>(null);
  const [showAddBook, setShowAddBook] = useState(false);
  const [newBook, setNewBook] = useState({
    title: '',
    grade: 'IX',
    subject: 'Riyaziyyat',
    section: 'Azərbaycan' as 'Azərbaycan' | 'Rus',
    author: '',
    pages: 180,
    pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    topicsText: '',
  });

  // Lesson Prep state
  const [planForm, setPlanForm] = useState({
    title: '',
    grade: 'IX',
    subject: 'Riyaziyyat',
    standards: '',
    motivation: '',
    researchQuestion: '',
    lessonFlow: '',
    assessment: '',
  });
  const [previewPlan, setPreviewPlan] = useState<LessonPlanItem | null>(null);

  // Interactive simulation modal
  const [activeSim, setActiveSim] = useState<InteractiveLessonItem | null>(null);
  const [simParam1, setSimParam1] = useState(50);
  const [simParam2, setSimParam2] = useState(3);

  // Materials state
  const [showAddMaterial, setShowAddMaterial] = useState(false);
  const [newMat, setNewMat] = useState<{
    title: string;
    grade: string;
    subject: string;
    category: TopicMaterialItem['category'];
    fileType: TopicMaterialItem['fileType'];
    fileName: string;
    fileDataUrl: string;
    summary: string;
  }>({
    title: '',
    grade: 'IX',
    subject: 'Riyaziyyat',
    category: 'Konspekt',
    fileType: 'PDF',
    fileName: '',
    fileDataUrl: '',
    summary: '',
  });

  // AI Tutor state
  const [aiTopic, setAiTopic] = useState('');
  const [aiGrade, setAiGrade] = useState('IX');
  const [aiSubject, setAiSubject] = useState('Riyaziyyat');
  const [aiMessages, setAiMessages] = useState<Array<{ role: 'user' | 'ai'; text: string }>>([
    {
      role: 'ai',
      text: 'Salam! Mən ATROQ AI Müəlliməm. İstənilən mövzunu sadə dildə izah edə, nümunələr və praktik çalışmalar hazırlaya bilərəm. Hansı mövzunu öyrənmək istərdiniz?',
    },
  ]);

  // Homework state
  const [showAddHw, setShowAddHw] = useState(false);
  const [newHw, setNewHw] = useState({
    title: '',
    grade: 'IX',
    subject: 'Riyaziyyat',
    description: '',
    dueDate: '2026-12-20',
  });
  const [studentAnswers, setStudentAnswers] = useState<Record<string, string>>({});
  const [gradeInputs, setGradeInputs] = useState<Record<string, { score: string; feedback: string }>>({});

  useEffect(() => {
    saveLessonsDb(db);
  }, [db]);

  const modules = useMemo(() => {
    const all: Array<{
      id: LessonModuleId;
      label: string;
      desc: string;
      icon: any;
      color: string;
      teacherOnly?: boolean;
    }> = [
      {
        id: 'textbooks',
        label: 'Elektron dərsliklər',
        desc: 'I–XI sinif PDF dərsliklər',
        icon: BookOpen,
        color: 'from-blue-500 to-cyan-500',
      },
      {
        id: 'lesson_prep',
        label: 'Dərs hazırlığı',
        desc: 'Gündəlik plan və icmallar',
        icon: FileText,
        color: 'from-indigo-500 to-blue-500',
        teacherOnly: true,
      },
      {
        id: 'interactive',
        label: 'İnteraktiv dərslər',
        desc: '3D modellər və simulyasiyalar',
        icon: Box,
        color: 'from-cyan-500 to-teal-500',
      },
      {
        id: 'materials',
        label: 'Mövzu materialları',
        desc: 'Konspekt, təqdimat və fayllar',
        icon: FolderOpen,
        color: 'from-sky-500 to-indigo-500',
      },
      {
        id: 'ai_tutor',
        label: 'AI ilə dərs öyrən',
        desc: 'Süni intellekt müəllim',
        icon: Sparkles,
        color: 'from-violet-500 to-blue-500',
      },
      {
        id: 'homework',
        label: 'Tapşırıqlar',
        desc: 'Ev tapşırıqları və yoxlama',
        icon: ClipboardCheck,
        color: 'from-emerald-500 to-cyan-500',
      },
    ];
    return isTeacher ? all : all.filter((m) => !m.teacherOnly);
  }, [isTeacher]);

  const matchesFilter = (grade: string, subject: string, text: string, section?: string) => {
    if (selectedGrade !== 'Hamısı' && grade !== selectedGrade) return false;
    if (selectedSubject !== 'Hamısı' && subject !== selectedSubject) return false;
    if (selectedSection !== 'Hamısı' && (section || 'Azərbaycan') !== selectedSection) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return text.toLowerCase().includes(q);
    }
    return true;
  };

  // Handlers
  const handleAddBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBook.title.trim()) return;
    const item: TextbookItem = {
      id: `tb-${Date.now()}`,
      title: newBook.title.trim(),
      grade: newBook.grade,
      subject: newBook.subject,
      section: newBook.section,
      author: newBook.author.trim() || userName,
      pages: Number(newBook.pages) || 150,
      pdfUrl: newBook.pdfUrl.trim() || 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      topics: newBook.topicsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setDb((prev) => ({ ...prev, textbooks: [item, ...prev.textbooks] }));
    setNewBook({
      title: '',
      grade: 'IX',
      subject: 'Riyaziyyat',
      author: '',
      pages: 180,
      pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      topicsText: '',
    });
    setShowAddBook(false);
  };

  const handleBookFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewBook((prev) => ({
          ...prev,
          title: prev.title || file.name.replace(/\.pdf$/i, ''),
          pdfUrl: reader.result as string,
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planForm.title.trim()) return;
    const item: LessonPlanItem = {
      id: `lp-${Date.now()}`,
      ...planForm,
      teacherId: userId,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setDb((prev) => ({ ...prev, lessonPlans: [item, ...prev.lessonPlans] }));
    setPlanForm({
      title: '',
      grade: 'IX',
      subject: 'Riyaziyyat',
      standards: '',
      motivation: '',
      researchQuestion: '',
      lessonFlow: '',
      assessment: '',
    });
  };

  const handleMaterialFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setNewMat((prev) => ({
        ...prev,
        fileName: file.name,
        fileDataUrl: typeof reader.result === 'string' ? reader.result : '',
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleAddMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMat.title.trim()) return;
    const item: TopicMaterialItem = {
      id: `mat-${Date.now()}`,
      title: newMat.title.trim(),
      grade: newMat.grade,
      subject: newMat.subject,
      category: newMat.category,
      fileType: newMat.fileType,
      fileName: newMat.fileName || `${newMat.title.toLowerCase().replace(/\s+/g, '-')}.pdf`,
      fileDataUrl: newMat.fileDataUrl,
      summary: newMat.summary.trim(),
      teacherName: userName,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setDb((prev) => ({ ...prev, materials: [item, ...prev.materials] }));
    setNewMat({
      title: '',
      grade: 'IX',
      subject: 'Riyaziyyat',
      category: 'Konspekt',
      fileType: 'PDF',
      fileName: '',
      fileDataUrl: '',
      summary: '',
    });
    setShowAddMaterial(false);
  };

  const handleAskAi = (mode: 'explain' | 'example' | 'practice' | 'material') => {
    const topic = aiTopic.trim() || `${aiGrade} sinif ${aiSubject}`;
    const promptLabels = {
      explain: `"${topic}" mövzusunu sadə dildə izah et`,
      example: `"${topic}" üzrə nümunələr göstər`,
      practice: `"${topic}" üzrə praktik çalışma ver`,
      material: `"${topic}" üçün öyrənmə materialı hazırla`,
    };
    const userMsg = promptLabels[mode];

    let reply = '';
    if (mode === 'explain') {
      reply = `📘 **${topic} (${aiGrade} sinif • ${aiSubject}) — Sadə İzah:**\n\n1. **Əsas anlayış:** Bu mövzu gündəlik həyatda və imtahan tapşırıqlarında tez-tez rast gəlinən fundamental qanunauyğunluqları əhatə edir.\n2. **Addım-addım yanaşma:** Əvvəlcə verilənləri ayırın, əsas düsturu və ya qaydanı müəyyənləşdirin, sonra mərhələli şəkildə tətbiq edin.\n3. **Yadda saxla:** Çətin görünən hissələri kiçik addımlara bölmək həlli 2 dəfə asanlaşdırır.`;
    } else if (mode === 'example') {
      reply = `💡 **${topic} — Nümunə Həllər:**\n\n• **Nümunə 1:** Sadə şərtli tapşırıqda əsas qaydanı birbaşa tətbiq edirik → Nəticə aydın və yoxlanıla bilən olur.\n• **Nümunə 2:** Qarışıq şərtli tapşırıqda əvvəlcə məchulu işarələyib tənlik və ya sxem qururuq, sonra addım-addım hesablayırıq.`;
    } else if (mode === 'practice') {
      reply = `✍️ **${topic} — Praktik Çalışmalar:**\n\n1. Öz sözlərinizlə əsas qaydanı 2 cümlə ilə yazın.\n2. Verilən mövzuya aid 1 sadə və 1 orta çətinlikli məsələ tərtib edib həll edin.\n3. Cavabınızı yoxlamaq üçün əks əməliyyatdan istifadə edin.`;
    } else {
      reply = `📑 **${topic} — Qısa Öyrənmə Materialı:**\n\n• **Məqsəd:** Mövzunun əsas terminlərini və tətbiq sahələrini mənimsəmək.\n• **Açar sözlər:** Əsas anlayış, düstur/qayda, praktik tətbiq.\n• **Tövsiyə:** Elektron dərslikdən müvafiq fəsli oxuyub İnteraktiv dərslər bölməsində vizual izaha baxın.`;
    }

    setAiMessages((prev) => [...prev, { role: 'user', text: userMsg }, { role: 'ai', text: reply }]);
  };

  const handleAddHw = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHw.title.trim()) return;
    const item: HomeworkAssignment = {
      id: `hw-${Date.now()}`,
      title: newHw.title.trim(),
      grade: newHw.grade,
      subject: newHw.subject,
      description: newHw.description.trim(),
      dueDate: newHw.dueDate,
      teacherId: userId,
      teacherName: userName,
      createdAt: new Date().toISOString().slice(0, 10),
      submissions: [],
    };
    setDb((prev) => ({ ...prev, homeworks: [item, ...prev.homeworks] }));
    setNewHw({ title: '', grade: 'IX', subject: 'Riyaziyyat', description: '', dueDate: '2026-12-20' });
    setShowAddHw(false);
  };

  const handleSubmitHw = (hwId: string) => {
    const answer = (studentAnswers[hwId] || '').trim();
    if (!answer) return;
    setDb((prev) => ({
      ...prev,
      homeworks: prev.homeworks.map((hw) =>
        hw.id !== hwId
          ? hw
          : {
              ...hw,
              submissions: [
                ...hw.submissions.filter((s) => s.studentId !== userId),
                {
                  id: `sub-${Date.now()}`,
                  studentId: userId,
                  studentName: userName,
                  answerText: answer,
                  submittedAt: new Date().toISOString().slice(0, 10),
                  status: 'submitted',
                },
              ],
            }
      ),
    }));
    setStudentAnswers((prev) => ({ ...prev, [hwId]: '' }));
  };

  const handleGradeSubmission = (hwId: string, subId: string) => {
    const g = gradeInputs[subId];
    if (!g || !g.score) return;
    const score = Math.min(100, Math.max(0, Number(g.score)));
    setDb((prev) => ({
      ...prev,
      homeworks: prev.homeworks.map((hw) =>
        hw.id !== hwId
          ? hw
          : {
              ...hw,
              submissions: hw.submissions.map((s) =>
                s.id !== subId
                  ? s
                  : { ...s, gradeScore: score, teacherFeedback: g.feedback || '', status: 'graded' }
              ),
            }
      ),
    }));
  };

  const glassCard =
    'rounded-2xl bg-white/75 dark:bg-[#0F1B33]/75 backdrop-blur-md border border-slate-500/20 dark:border-slate-500/30 shadow-[0_8px_24px_-6px_rgba(15,23,42,0.06)] dark:shadow-[0_8px_24px_-6px_rgba(0,0,0,0.45)]';

  return (
    <div className="space-y-4 pb-8">
      {/* Header */}
      <div className={`${glassCard} p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
        <div className="flex items-center gap-3">
          {activeModule && (
            <button
              type="button"
              onClick={() => setActiveModule(null)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-500/10 hover:bg-slate-500/20 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              ← Geri
            </button>
          )}
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#1677FF] to-[#06B6D4] text-white flex items-center justify-center shadow-md shadow-blue-500/25 shrink-0">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Dərslər
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-300">
              Rəqəmsal tədris və öyrənmə mərkəzi
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#1677FF]/12 text-[#0050B3] dark:bg-[#1A84FF]/25 dark:text-[#7CC0FF] border border-[#1677FF]/20 self-start sm:self-center">
          {isTeacher ? 'Müəllim Paneli' : 'Şagird Paneli'}
        </span>
      </div>

      {/* 6 Module Cards (Hub View when activeModule is null) */}
      {activeModule === null && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveModule(m.id)}
                className={`${glassCard} p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1677FF]/45 dark:hover:border-[#38BDF8]/50 hover:shadow-[0_12px_28px_-6px_rgba(22,119,255,0.2)] cursor-pointer flex flex-col justify-between gap-4 min-h-[150px] group`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-11 h-11 rounded-2xl bg-gradient-to-tr ${m.color} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-bold text-[#1677FF] dark:text-[#69B1FF] opacity-80 group-hover:opacity-100">
                    Aç →
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">{m.label}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{m.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Shared Grade / Subject / Search Filter Bar (for textbooks, interactive, materials, homework) */}
      {activeModule !== 'lesson_prep' && activeModule !== 'ai_tutor' && (
        <div className={`${glassCard} p-3 flex flex-wrap items-center gap-2.5`}>
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Axtarış..."
              className="w-full pl-9 pr-3 py-1.5 rounded-xl text-xs bg-white/80 dark:bg-slate-900/70 border border-slate-300/60 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1677FF]/40"
            />
          </div>
          <select
            value={selectedGrade}
            onChange={(e) => setSelectedGrade(e.target.value)}
            className="px-3 py-1.5 rounded-xl text-xs bg-white/80 dark:bg-slate-900/70 border border-slate-300/60 dark:border-slate-700 text-slate-800 dark:text-slate-100"
          >
            <option value="Hamısı">Bütün siniflər (I–XI)</option>
            {GRADES.map((g) => (
              <option key={g} value={g}>
                {g} sinif
              </option>
            ))}
          </select>
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="px-3 py-1.5 rounded-xl text-xs bg-white/80 dark:bg-slate-900/70 border border-slate-300/60 dark:border-slate-700 text-slate-800 dark:text-slate-100"
          >
            <option value="Hamısı">Bütün fənlər</option>
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            className="px-3 py-1.5 rounded-xl text-xs bg-white/80 dark:bg-slate-900/70 border border-slate-300/60 dark:border-slate-700 text-slate-800 dark:text-slate-100"
          >
            <option value="Hamısı">Bütün bölmələr</option>
            <option value="Azərbaycan">Azərbaycan bölməsi</option>
            <option value="Rus">Rus bölməsi</option>
          </select>
        </div>
      )}

      {/* ============================================================ */}
      {/* 1. ELEKTRON DƏRSLİKLƏR                                       */}
      {/* ============================================================ */}
      {activeModule === 'textbooks' && (
        <div className="space-y-3">
          {isTeacher && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowAddBook((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#1677FF] hover:bg-[#0958D9] text-white shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Dərslik əlavə et
              </button>
            </div>
          )}

          {showAddBook && isTeacher && (
            <form onSubmit={handleAddBook} className={`${glassCard} p-4 grid grid-cols-1 sm:grid-cols-2 gap-3`}>
              <input
                required
                placeholder="Dərslik adı (məs: Riyaziyyat 9)"
                value={newBook.title}
                onChange={(e) => setNewBook({ ...newBook, title: e.target.value })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <input
                placeholder="Müəlliflər"
                value={newBook.author}
                onChange={(e) => setNewBook({ ...newBook, author: e.target.value })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <select
                value={newBook.grade}
                onChange={(e) => setNewBook({ ...newBook, grade: e.target.value })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g} sinif
                  </option>
                ))}
              </select>
              <select
                value={newBook.subject}
                onChange={(e) => setNewBook({ ...newBook, subject: e.target.value })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                placeholder="PDF linki (və ya aşağıdan lokal PDF seçin)"
                value={newBook.pdfUrl}
                onChange={(e) => setNewBook({ ...newBook, pdfUrl: e.target.value })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white sm:col-span-2"
              />
              <div className="sm:col-span-2 flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                  Kompüterdən PDF yüklə:
                </label>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={handleBookFile}
                  className="text-xs text-slate-600 dark:text-slate-300"
                />
              </div>
              <input
                placeholder="Mövzular (vergüllə ayırın)"
                value={newBook.topicsText}
                onChange={(e) => setNewBook({ ...newBook, topicsText: e.target.value })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white sm:col-span-2"
              />
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddBook(false)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl text-xs font-bold bg-[#1677FF] text-white cursor-pointer"
                >
                  Yadda saxla
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {db.textbooks
              .filter((b) => matchesFilter(b.grade, b.subject, `${b.title} ${b.author} ${b.topics.join(' ')}`, b.section))
              .map((book) => (
                <div key={book.id} className={`${glassCard} p-4 flex flex-col justify-between gap-3`}>
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-bold bg-blue-500/15 text-blue-700 dark:text-blue-300">
                        {book.grade} sinif • {book.subject}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">{book.pages} səh.</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{book.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">{book.author}</p>
                    {book.topics.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {book.topics.slice(0, 3).map((t, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-md text-[10px] bg-slate-500/10 text-slate-600 dark:text-slate-300"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-500/15">
                    <button
                      type="button"
                      onClick={() => setReadingBook(book)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1677FF] dark:text-[#69B1FF] hover:underline cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" /> PDF Oxu
                    </button>
                    {isTeacher && (
                      <button
                        type="button"
                        onClick={() =>
                          setDb((prev) => ({ ...prev, textbooks: prev.textbooks.filter((x) => x.id !== book.id) }))
                        }
                        className="p-1 text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                        title="Sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 2. DƏRS HAZIRLIĞI (MÜƏLLİM)                                  */}
      {/* ============================================================ */}
      {activeModule === 'lesson_prep' && isTeacher && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <form onSubmit={handleSavePlan} className={`${glassCard} p-4 space-y-3`}>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Yeni Gündəlik Dərs Planı</h2>
            <input
              required
              placeholder="Dərsin mövzusu"
              value={planForm.title}
              onChange={(e) => setPlanForm({ ...planForm, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={planForm.grade}
                onChange={(e) => setPlanForm({ ...planForm, grade: e.target.value })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g} sinif
                  </option>
                ))}
              </select>
              <select
                value={planForm.subject}
                onChange={(e) => setPlanForm({ ...planForm, subject: e.target.value })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <input
              placeholder="Standartlar (məs: 2.1.1, 2.2.2)"
              value={planForm.standards}
              onChange={(e) => setPlanForm({ ...planForm, standards: e.target.value })}
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <textarea
              rows={2}
              placeholder="Motivasiya"
              value={planForm.motivation}
              onChange={(e) => setPlanForm({ ...planForm, motivation: e.target.value })}
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <textarea
              rows={2}
              placeholder="Tədqiqat sualı"
              value={planForm.researchQuestion}
              onChange={(e) => setPlanForm({ ...planForm, researchQuestion: e.target.value })}
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <textarea
              rows={3}
              placeholder="Dərsin gedişatı"
              value={planForm.lessonFlow}
              onChange={(e) => setPlanForm({ ...planForm, lessonFlow: e.target.value })}
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <textarea
              rows={2}
              placeholder="Qiymətləndirmə"
              value={planForm.assessment}
              onChange={(e) => setPlanForm({ ...planForm, assessment: e.target.value })}
              className="w-full px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="w-full py-2 rounded-xl text-xs font-bold bg-[#1677FF] hover:bg-[#0958D9] text-white cursor-pointer"
            >
              Dərs planını yadda saxla
            </button>
          </form>

          <div className="space-y-3">
            {db.lessonPlans.map((plan) => (
              <div key={plan.id} className={`${glassCard} p-4 space-y-2`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-bold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                    {plan.grade} sinif • {plan.subject}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">{plan.createdAt}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{plan.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  <strong>Standartlar:</strong> {plan.standards || '—'}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  <strong>Tədqiqat sualı:</strong> {plan.researchQuestion || '—'}
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-slate-500/15">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewPlan(plan);
                      setTimeout(() => window.print(), 200);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1677FF] dark:text-[#69B1FF] cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> PDF / Çap et
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDb((prev) => ({ ...prev, lessonPlans: prev.lessonPlans.filter((x) => x.id !== plan.id) }))
                    }
                    className="p-1 text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 3. İNTERAKTİV DƏRSLƏR                                        */}
      {/* ============================================================ */}
      {activeModule === 'interactive' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {db.interactiveLessons
            .filter((item) => matchesFilter(item.grade, item.subject, `${item.title} ${item.description} ${item.type}`))
            .map((item) => (
              <div key={item.id} className={`${glassCard} p-4 flex flex-col justify-between gap-3`}>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-bold bg-cyan-500/15 text-cyan-700 dark:text-cyan-300">
                      {item.type} • {item.grade} sinif
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">{item.duration}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{item.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSim(item)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#1677FF] to-[#06B6D4] text-white cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" /> Simulyasiyanı başlat
                </button>
              </div>
            ))}
        </div>
      )}

      {/* ============================================================ */}
      {/* 4. MÖVZU MATERİALLARI                                        */}
      {/* ============================================================ */}
      {activeModule === 'materials' && (
        <div className="space-y-3">
          {isTeacher && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowAddMaterial((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#1677FF] hover:bg-[#0958D9] text-white cursor-pointer"
              >
                <Upload className="w-4 h-4" /> Material əlavə et
              </button>
            </div>
          )}

          {showAddMaterial && isTeacher && (
            <form onSubmit={handleAddMaterial} className={`${glassCard} p-4 grid grid-cols-1 sm:grid-cols-2 gap-3`}>
              <input
                required
                placeholder="Materialın adı"
                value={newMat.title}
                onChange={(e) => setNewMat({ ...newMat, title: e.target.value })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white sm:col-span-2"
              />
              <select
                value={newMat.grade}
                onChange={(e) => setNewMat({ ...newMat, grade: e.target.value })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g} sinif
                  </option>
                ))}
              </select>
              <select
                value={newMat.subject}
                onChange={(e) => setNewMat({ ...newMat, subject: e.target.value })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={newMat.category}
                onChange={(e) => setNewMat({ ...newMat, category: e.target.value as TopicMaterialItem['category'] })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                <option value="Konspekt">Konspekt</option>
                <option value="Təqdimat">Təqdimat</option>
                <option value="Oxu materialı">Əlavə oxu materialı</option>
                <option value="İş vərəqi">İş vərəqi</option>
              </select>
              <select
                value={newMat.fileType}
                onChange={(e) => setNewMat({ ...newMat, fileType: e.target.value as TopicMaterialItem['fileType'] })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                <option value="PDF">PDF</option>
                <option value="Word">Word (.docx)</option>
                <option value="PowerPoint">PowerPoint (.pptx)</option>
                <option value="Şəkil">Şəkil (.png/.jpg)</option>
              </select>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg"
                onChange={handleMaterialFile}
                className="text-xs text-slate-600 dark:text-slate-300 sm:col-span-2"
              />
              <textarea
                rows={2}
                placeholder="Qısa məzmun"
                value={newMat.summary}
                onChange={(e) => setNewMat({ ...newMat, summary: e.target.value })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white sm:col-span-2"
              />
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddMaterial(false)}
                  className="px-3 py-1.5 rounded-xl text-xs text-slate-600 dark:text-slate-300"
                >
                  Ləğv et
                </button>
                <button type="submit" className="px-4 py-1.5 rounded-xl text-xs font-bold bg-[#1677FF] text-white">
                  Əlavə et
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {db.materials
              .filter((m) => matchesFilter(m.grade, m.subject, `${m.title} ${m.summary} ${m.category}`))
              .map((mat) => (
                <div key={mat.id} className={`${glassCard} p-4 flex flex-col justify-between gap-2`}>
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-bold bg-sky-500/15 text-sky-700 dark:text-sky-300">
                        {mat.category} • {mat.fileType}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {mat.grade} sinif • {mat.subject}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{mat.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{mat.summary}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-500/15 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{mat.fileName}</span>
                    <div className="flex items-center gap-2">
                      {mat.fileDataUrl && (
                        <a
                          href={mat.fileDataUrl}
                          download={mat.fileName}
                          className="text-xs font-bold text-[#1677FF] dark:text-[#69B1FF] hover:underline"
                        >
                          Yüklə
                        </a>
                      )}
                      {isTeacher && (
                        <button
                          type="button"
                          onClick={() =>
                            setDb((prev) => ({ ...prev, materials: prev.materials.filter((x) => x.id !== mat.id) }))
                          }
                          className="p-1 text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 5. AI İLƏ DƏRS ÖYRƏN                                         */}
      {/* ============================================================ */}
      {activeModule === 'ai_tutor' && (
        <div className={`${glassCard} p-4 space-y-3`}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={aiGrade}
              onChange={(e) => setAiGrade(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {g} sinif
                </option>
              ))}
            </select>
            <select
              value={aiSubject}
              onChange={(e) => setAiSubject(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              placeholder="Mövzu və ya sualınız (məs: Pifaqor teoremi)"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleAskAi('explain')}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#1677FF]/15 text-[#0050B3] dark:text-[#7CC0FF] hover:bg-[#1677FF]/25 cursor-pointer"
            >
              Sadə dildə izah et
            </button>
            <button
              type="button"
              onClick={() => handleAskAi('example')}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/25 cursor-pointer"
            >
              Nümunələr göstər
            </button>
            <button
              type="button"
              onClick={() => handleAskAi('practice')}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
            >
              Praktik çalışma ver
            </button>
            <button
              type="button"
              onClick={() => handleAskAi('material')}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-violet-500/15 text-violet-700 dark:text-violet-300 hover:bg-violet-500/25 cursor-pointer"
            >
              Öyrənmə materialı hazırla
            </button>
          </div>

          <div className="max-h-[340px] overflow-y-auto space-y-2.5 p-3 rounded-xl bg-slate-500/5 border border-slate-500/15">
            {aiMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl text-xs whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'bg-[#1677FF] text-white ml-auto max-w-[85%]'
                    : 'bg-white/90 dark:bg-slate-900/85 text-slate-800 dark:text-slate-100 mr-auto max-w-[90%] border border-slate-500/15'
                }`}
              >
                {msg.text}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 6. TAPŞIRIQLAR                                               */}
      {/* ============================================================ */}
      {activeModule === 'homework' && (
        <div className="space-y-3">
          {isTeacher && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowAddHw((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#1677FF] hover:bg-[#0958D9] text-white cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Yeni tapşırıq ver
              </button>
            </div>
          )}

          {showAddHw && isTeacher && (
            <form onSubmit={handleAddHw} className={`${glassCard} p-4 grid grid-cols-1 sm:grid-cols-2 gap-3`}>
              <input
                required
                placeholder="Tapşırığın adı"
                value={newHw.title}
                onChange={(e) => setNewHw({ ...newHw, title: e.target.value })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white sm:col-span-2"
              />
              <select
                value={newHw.grade}
                onChange={(e) => setNewHw({ ...newHw, grade: e.target.value })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g} sinif
                  </option>
                ))}
              </select>
              <select
                value={newHw.subject}
                onChange={(e) => setNewHw({ ...newHw, subject: e.target.value })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-300 mb-1">
                  Son icra tarixi
                </label>
                <input
                  type="date"
                  value={newHw.dueDate}
                  onChange={(e) => setNewHw({ ...newHw, dueDate: e.target.value })}
                  className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Tapşırığın şərti"
                value={newHw.description}
                onChange={(e) => setNewHw({ ...newHw, description: e.target.value })}
                className="px-3 py-2 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white sm:col-span-2"
              />
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddHw(false)}
                  className="px-3 py-1.5 rounded-xl text-xs text-slate-600 dark:text-slate-300"
                >
                  Ləğv et
                </button>
                <button type="submit" className="px-4 py-1.5 rounded-xl text-xs font-bold bg-[#1677FF] text-white">
                  Göndər
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {db.homeworks
              .filter((hw) => matchesFilter(hw.grade, hw.subject, `${hw.title} ${hw.description}`))
              .map((hw) => {
                const mySub = hw.submissions.find((s) => s.studentId === userId);
                return (
                  <div key={hw.id} className={`${glassCard} p-4 space-y-3`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                        {hw.grade} sinif • {hw.subject}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <Clock className="w-3.5 h-3.5" /> Son tarix: {hw.dueDate}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{hw.title}</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{hw.description}</p>
                    </div>

                    {isTeacher ? (
                      <div className="space-y-2 pt-2 border-t border-slate-500/15">
                        <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                          Şagird cavabları ({hw.submissions.length})
                        </div>
                        {hw.submissions.length === 0 ? (
                          <p className="text-xs text-slate-500 dark:text-slate-400">Hələ cavab göndərilməyib.</p>
                        ) : (
                          hw.submissions.map((sub) => (
                            <div
                              key={sub.id}
                              className="p-2.5 rounded-xl bg-slate-500/5 border border-slate-500/15 space-y-2"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-slate-900 dark:text-white">{sub.studentName}</span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    sub.status === 'graded'
                                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                  }`}
                                >
                                  {sub.status === 'graded' ? `Qiymət: ${sub.gradeScore}/100` : 'Yoxlanılmayıb'}
                                </span>
                              </div>
                              <p className="text-xs text-slate-700 dark:text-slate-200">{sub.answerText}</p>
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  placeholder="Bal (0-100)"
                                  value={gradeInputs[sub.id]?.score ?? sub.gradeScore ?? ''}
                                  onChange={(e) =>
                                    setGradeInputs((prev) => ({
                                      ...prev,
                                      [sub.id]: {
                                        score: e.target.value,
                                        feedback: prev[sub.id]?.feedback ?? sub.teacherFeedback ?? '',
                                      },
                                    }))
                                  }
                                  className="w-24 px-2 py-1 rounded-lg text-xs bg-white/90 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                                />
                                <input
                                  placeholder="Rəy..."
                                  value={gradeInputs[sub.id]?.feedback ?? sub.teacherFeedback ?? ''}
                                  onChange={(e) =>
                                    setGradeInputs((prev) => ({
                                      ...prev,
                                      [sub.id]: {
                                        score: prev[sub.id]?.score ?? String(sub.gradeScore ?? ''),
                                        feedback: e.target.value,
                                      },
                                    }))
                                  }
                                  className="flex-1 min-w-[140px] px-2 py-1 rounded-lg text-xs bg-white/90 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleGradeSubmission(hw.id, sub.id)}
                                  className="px-3 py-1 rounded-lg text-xs font-bold bg-[#1677FF] text-white cursor-pointer"
                                >
                                  Qiymətləndir
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-slate-500/15 space-y-2">
                        {mySub ? (
                          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs space-y-1">
                            <div className="flex items-center justify-between font-bold text-emerald-700 dark:text-emerald-300">
                              <span className="inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Cavab göndərilib
                              </span>
                              {mySub.status === 'graded' && <span>Qiymət: {mySub.gradeScore}/100</span>}
                            </div>
                            <p className="text-slate-700 dark:text-slate-200">{mySub.answerText}</p>
                            {mySub.teacherFeedback && (
                              <p className="text-slate-500 dark:text-slate-300">
                                <strong>Müəllim rəyi:</strong> {mySub.teacherFeedback}
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <input
                              placeholder="Cavabınızı yazın..."
                              value={studentAnswers[hw.id] || ''}
                              onChange={(e) => setStudentAnswers((prev) => ({ ...prev, [hw.id]: e.target.value }))}
                              className="flex-1 px-3 py-1.5 rounded-xl text-xs bg-white/90 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() => handleSubmitHw(hw.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#1677FF] text-white cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" /> Göndər
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* PDF.JS READER MODAL                                          */}
      {/* ============================================================ */}
      {readingBook && <PdfJsReaderModal book={readingBook} onClose={() => setReadingBook(null)} />}

      {/* ============================================================ */}
      {/* INTERACTIVE SIMULATION MODAL                                 */}
      {/* ============================================================ */}
      {activeSim && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`${glassCard} w-full max-w-xl p-5 space-y-4`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{activeSim.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-300">
                  {activeSim.type} • {activeSim.grade} sinif • {activeSim.subject}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSim(null)}
                className="p-1.5 rounded-xl hover:bg-slate-500/15 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="h-52 rounded-2xl bg-gradient-to-br from-slate-900 to-[#0B1938] flex items-center justify-center relative overflow-hidden border border-cyan-500/30">
              <svg viewBox="0 0 300 120" className="w-full h-full">
                <path
                  d={`M 0 60 Q ${75 / simParam2} ${60 - simParam1}, 150 60 T 300 60`}
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="3"
                />
                <circle cx="150" cy="60" r={Math.max(8, simParam1 / 3)} fill="rgba(56,189,248,0.35)" stroke="#38bdf8" />
              </svg>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1 text-slate-700 dark:text-slate-200">
                <span>Amplitud / Ölçü: {simParam1}</span>
                <input
                  type="range"
                  min={10}
                  max={55}
                  value={simParam1}
                  onChange={(e) => setSimParam1(Number(e.target.value))}
                  className="w-full"
                />
              </label>
              <label className="space-y-1 text-slate-700 dark:text-slate-200">
                <span>Tezlik / Sürət: {simParam2}x</span>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={simParam2}
                  onChange={(e) => setSimParam2(Number(e.target.value))}
                  className="w-full"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Hidden Print Preview for Lesson Plan */}
      {previewPlan && (
        <div className="hidden print:block p-8 bg-white text-black">
          <h1 className="text-xl font-bold mb-2">{previewPlan.title}</h1>
          <p className="mb-4">
            Sinif: {previewPlan.grade} | Fənn: {previewPlan.subject} | Tarix: {previewPlan.createdAt}
          </p>
          <p className="mb-2">
            <strong>Standartlar:</strong> {previewPlan.standards}
          </p>
          <p className="mb-2">
            <strong>Motivasiya:</strong> {previewPlan.motivation}
          </p>
          <p className="mb-2">
            <strong>Tədqiqat sualı:</strong> {previewPlan.researchQuestion}
          </p>
          <p className="mb-2 whitespace-pre-line">
            <strong>Dərsin gedişatı:</strong> {previewPlan.lessonFlow}
          </p>
          <p>
            <strong>Qiymətləndirmə:</strong> {previewPlan.assessment}
          </p>
        </div>
      )}
    </div>
  );
};
