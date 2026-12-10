// src/pages/ClassesPage.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { User, ClassItem, StudentItem, Test } from '../types';
import { api } from '../lib/api';
import { getDefaultAvatarForRole } from '../lib/avatarUtils';
import { UiSelect } from '../components/ui/Select';
import {
  Users2,
  GraduationCap,
  Plus,
  Search,
  Phone,
  UserPlus,
  BookOpen,
  CirclePlay,
  FileText,
  Check,
  X,
  Award,
} from 'lucide-react';

interface ClassesPageProps {
  user: User;
}

interface ClassAssignment {
  id: string;
  classId: string;
  type: 'test' | 'lesson';
  itemId: string;
  title: string;
  subject?: string;
  assignedAt: string;
}

const ASSIGNMENTS_KEY = 'edunex_class_assignments_v1';

function loadAssignments(): ClassAssignment[] {
  try {
    const raw = localStorage.getItem(ASSIGNMENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAssignments(items: ClassAssignment[]): void {
  try {
    localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(items));
  } catch {}
}

export const ClassesPage: React.FC<ClassesPageProps> = ({ user }) => {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [teacherTests, setTeacherTests] = useState<Test[]>([]);
  const [mediaLessons, setMediaLessons] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<ClassAssignment[]>(() => loadAssignments());

  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'classes' | 'students'>('classes');
  const [studentSearch, setStudentSearch] = useState<string>('');

  // Add Class / Add Student Modals
  const [showAddClass, setShowAddClass] = useState<boolean>(false);
  const [newClassName, setNewClassName] = useState<string>('');
  const [newClassGrade, setNewClassGrade] = useState<number>(9);
  const [newClassDesc, setNewClassDesc] = useState<string>('');

  const [showAddStudent, setShowAddStudent] = useState<boolean>(false);
  const [newStudentName, setNewStudentName] = useState<string>('');
  const [newStudentPhone, setNewStudentPhone] = useState<string>('');
  const [targetClassId, setTargetClassId] = useState<string>('');

  // Assign Lesson / Test to Specific Class Modal
  const [assignModalClass, setAssignModalClass] = useState<ClassItem | null>(null);
  const [assignTab, setAssignTab] = useState<'tests' | 'lessons'>('tests');

  const loadAll = async () => {
    try {
      setLoading(true);
      const [clsData, stdData, testsData, resData, feedData] = await Promise.all([
        api.getClasses().catch(() => []),
        api.getStudents().catch(() => []),
        api.getTests(user.id).catch(() => []),
        api.getResults().catch(() => []),
        api.getMediaFeed().catch(() => ({ items: [] })),
      ]);
      setClasses(clsData || []);
      setStudents(stdData || []);
      setTeacherTests(testsData || []);
      setResults(resData || []);
      setMediaLessons(Array.isArray(feedData?.items) ? feedData.items : []);
      if (clsData && clsData.length > 0 && !targetClassId) {
        setTargetClassId(clsData[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [user.id]);

  // Compute per-student grade stats from exam results
  const studentGradesMap = useMemo(() => {
    const map = new Map<string, { avgPct: number; lastScore: number; maxScore: number; count: number }>();
    const grouped = new Map<string, { sumPct: number; lastScore: number; maxScore: number; count: number }>();
    for (const r of results) {
      const key = String(r.student_name || '').trim().toLowerCase();
      if (!key) continue;
      const pct = Number(r.percentage || 0);
      const score = Number(r.score || 0);
      const max = Number(r.max_score || 100);
      const prev = grouped.get(key);
      if (prev) {
        grouped.set(key, {
          sumPct: prev.sumPct + pct,
          lastScore: prev.lastScore,
          maxScore: prev.maxScore,
          count: prev.count + 1,
        });
      } else {
        grouped.set(key, { sumPct: pct, lastScore: score, maxScore: max, count: 1 });
      }
    }
    grouped.forEach((v, k) => {
      map.set(k, {
        avgPct: Math.round(v.sumPct / Math.max(1, v.count)),
        lastScore: v.lastScore,
        maxScore: v.maxScore,
        count: v.count,
      });
    });
    return map;
  }, [results]);

  const handleToggleAssignment = (
    classId: string,
    type: 'test' | 'lesson',
    itemId: string,
    title: string,
    subject?: string
  ) => {
    setAssignments((prev) => {
      const exists = prev.some((a) => a.classId === classId && a.type === type && a.itemId === itemId);
      const next = exists
        ? prev.filter((a) => !(a.classId === classId && a.type === type && a.itemId === itemId))
        : [
            {
              id: `${classId}-${type}-${itemId}`,
              classId,
              type,
              itemId,
              title,
              subject,
              assignedAt: new Date().toISOString(),
            },
            ...prev,
          ];
      saveAssignments(next);
      return next;
    });
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    try {
      await api.createClass({
        name: newClassName.trim(),
        grade: newClassGrade,
        description: newClassDesc.trim(),
      });
      setNewClassName('');
      setNewClassDesc('');
      setShowAddClass(false);
      loadAll();
    } catch {
      alert('Sinif yaradılarkən xəta baş verdi');
    }
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;
    try {
      await api.createStudent({
        full_name: newStudentName.trim(),
        phone: newStudentPhone.trim(),
        class_id: targetClassId || undefined,
      });
      setNewStudentName('');
      setNewStudentPhone('');
      setShowAddStudent(false);
      loadAll();
    } catch {
      alert('Şagird əlavə edilərkən xəta baş verdi');
    }
  };

  const filteredStudents = students.filter((s) => {
    const matchesClass = selectedClassId === 'all' || s.class_id === selectedClassId;
    const matchesSearch =
      !studentSearch.trim() ||
      s.full_name.toLowerCase().includes(studentSearch.toLowerCase()) ||
      (s.student_number && s.student_number.toLowerCase().includes(studentSearch.toLowerCase())) ||
      (s.phone && s.phone.includes(studentSearch));
    return matchesClass && matchesSearch;
  });

  const getGradeBadgeStyle = (pct: number) => {
    if (pct >= 75) return 'bg-emerald-100/90 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30';
    if (pct >= 50) return 'bg-amber-100/90 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30';
    return 'bg-rose-100/90 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30';
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto w-full flex flex-col gap-5">
      {/* Başlıq */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
            Siniflər və şagirdlər
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Sinif qruplarını idarə edin, ayrı-ayrı siniflərə dərs və test təyin edin, şagird qiymətlərini izləyin
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddClass(true)}
            className="h-9 px-3.5 bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium text-xs rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Yeni sinif</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddStudent(true)}
            className="h-9 px-4 bg-[#155EEF] hover:bg-[#1249C4] text-white font-medium text-xs rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Şagird əlavə et</span>
          </button>
        </div>
      </div>

      {/* Tablar */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('classes')}
          className={`h-8 px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === 'classes'
              ? 'bg-white dark:bg-slate-900 text-[#155EEF] dark:text-blue-400 font-semibold'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Users2 className="w-3.5 h-3.5" />
          <span>Siniflər ({classes.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('students')}
          className={`h-8 px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === 'students'
              ? 'bg-white dark:bg-slate-900 text-[#155EEF] dark:text-blue-400 font-semibold'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <GraduationCap className="w-3.5 h-3.5" />
          <span>Şagirdlər və qiymətlər ({students.length})</span>
        </button>
      </div>

      {/* TAB 1: SİNİFLƏR VƏ TƏYİN EDİLMİŞ DƏRSLƏR */}
      {activeTab === 'classes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Ümumi Kontingent Kartı */}
          <div
            onClick={() => {
              setSelectedClassId('all');
              setActiveTab('students');
            }}
            className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#155EEF] cursor-pointer transition-colors flex flex-col justify-between gap-4"
          >
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Bütün siniflər
              </span>
              <h3 className="font-semibold text-base mt-1 text-slate-900 dark:text-white">
                Ümumi şagird siyahısı
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Bütün qruplardakı şagirdlərin siyahısı və qiymət göstəriciləri
              </p>
            </div>
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-300">
                {students.length} şagird
              </span>
              <span className="text-[#155EEF] dark:text-blue-400 font-medium">
                Hamısına bax →
              </span>
            </div>
          </div>

          {classes.map((c) => {
            const classAssignments = assignments.filter((a) => a.classId === c.id);
            return (
              <div
                key={c.id}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/50 text-[#155EEF] dark:text-blue-300 border border-sky-200 dark:border-sky-800">
                      {c.grade}-ci sinif
                    </span>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      {c.student_count || 0} şagird
                    </span>
                  </div>

                  <h3 className="font-semibold text-base text-slate-900 dark:text-white truncate">
                    {c.name}
                  </h3>
                  {c.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {c.description}
                    </p>
                  )}

                  {/* Bu sinfə təyin edilmiş dərs və testlər */}
                  <div className="mt-1 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Təyin edilmiş dərs və testlər</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {classAssignments.length}
                      </span>
                    </div>
                    {classAssignments.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {classAssignments.slice(0, 3).map((a) => (
                          <span
                            key={a.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-200 max-w-full truncate"
                          >
                            {a.type === 'lesson' ? (
                              <CirclePlay className="w-3 h-3 text-[#155EEF] shrink-0" />
                            ) : (
                              <FileText className="w-3 h-3 text-emerald-600 shrink-0" />
                            )}
                            <span className="truncate">{a.title}</span>
                          </span>
                        ))}
                        {classAssignments.length > 3 && (
                          <span className="text-[11px] text-slate-400 px-1">
                            +{classAssignments.length - 3}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        Hələ dərs və ya test təyin edilməyib
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAssignTab('tests');
                      setAssignModalClass(c);
                    }}
                    className="h-8 px-3 rounded-lg bg-[#EEF5FF] hover:bg-[#DCEBFF] dark:bg-[#155EEF]/15 dark:hover:bg-[#155EEF]/25 text-[#155EEF] dark:text-blue-300 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Dərs / Test əlavə et</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedClassId(c.id);
                      setActiveTab('students');
                    }}
                    className="h-8 px-2.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium transition-colors cursor-pointer"
                  >
                    Şagirdlər →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: ŞAGİRDLƏR VƏ QİYMƏTLƏR (Təkmilləşdirilmiş UI) */}
      {activeTab === 'students' && (
        <div className="flex flex-col gap-4">
          {/* Axtarış və Sinif Filtri */}
          <div className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
              <div className="relative w-full sm:w-64 flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Şagird adı, kodu və ya telefon..."
                  className="w-full h-9 pl-9 pr-3 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#155EEF]"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Sinif:
                </span>
                <UiSelect
                  size="sm"
                  className="w-48"
                  value={selectedClassId}
                  onChange={setSelectedClassId}
                  options={[
                    { value: 'all', label: `Bütün siniflər (${students.length})` },
                    ...classes.map((c) => ({
                      value: c.id,
                      label: `${c.grade}-ci sinif · ${c.name}`,
                    })),
                  ]}
                  title="Sinif filtri"
                />
              </div>
            </div>

            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Göstərilir:{' '}
              <span className="text-slate-900 dark:text-white font-semibold tabular-nums">
                {filteredStudents.length}
              </span>{' '}
              şagird
            </div>
          </div>

          {/* Şagirdlər və Qiymətlər Cədvəli */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                  <tr>
                    <th className="py-3 px-4 w-12">№</th>
                    <th className="py-3 px-4">Şagird</th>
                    <th className="py-3 px-4">Şagird kodu</th>
                    <th className="py-3 px-4">Sinif / qrup</th>
                    <th className="py-3 px-4">Orta qiymət</th>
                    <th className="py-3 px-4">Əlaqə</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-500">
                        Yüklənir...
                      </td>
                    </tr>
                  ) : filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 px-4 text-center">
                        <div className="flex flex-col items-center gap-2.5">
                          <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
                            <GraduationCap className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                              Bu sinifdə hələ şagird yoxdur
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              Yeni şagird əlavə edərək qiymət və iştirakını izləyə bilərsiniz
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowAddStudent(true)}
                            className="mt-1 h-8 px-3.5 rounded-lg bg-[#155EEF] hover:bg-[#1249C4] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Şagird əlavə et</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((s, idx) => {
                      const grade = studentGradesMap.get(s.full_name.trim().toLowerCase());
                      return (
                        <tr
                          key={s.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3 px-4 font-medium text-slate-400 tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={getDefaultAvatarForRole('student')}
                                alt={s.full_name}
                                className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                              />
                              <span className="font-semibold text-slate-900 dark:text-white">
                                {s.full_name}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono font-medium text-[#155EEF] dark:text-blue-400">
                            {s.student_number || '—'}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                              {s.class_name || 'Təyin edilməyib'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            {grade ? (
                              <div className="flex items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-md border font-semibold tabular-nums ${getGradeBadgeStyle(
                                    grade.avgPct
                                  )}`}
                                >
                                  {grade.avgPct}%
                                </span>
                                <div className="w-16 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden hidden sm:block">
                                  <div
                                    className="h-full rounded-full bg-[#155EEF]"
                                    style={{ width: `${Math.min(100, grade.avgPct)}%` }}
                                  />
                                </div>
                                <span className="text-[11px] text-slate-400 tabular-nums">
                                  ({grade.count} test)
                                </span>
                              </div>
                            ) : (
                              <span className="text-slate-400">Qiymət yoxdur</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                            <span className="inline-flex items-center gap-1.5">
                              <Phone className="w-3 h-3 text-slate-400" />
                              {s.phone || '—'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SİNFƏ DƏRS VƏ TEST TƏYİN ETMƏ MODALI */}
      {assignModalClass && (
        <div
          onClick={() => setAssignModalClass(null)}
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-xl w-full p-5 flex flex-col gap-4 max-h-[85vh] overflow-hidden"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  {assignModalClass.name} — dərs və test təyini
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Bu sinfin şagirdləri üçün görünəcək testləri və video dərsləri seçin
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssignModalClass(null)}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 w-fit">
              <button
                type="button"
                onClick={() => setAssignTab('tests')}
                className={`h-7 px-3 rounded-md text-xs font-medium cursor-pointer ${
                  assignTab === 'tests'
                    ? 'bg-white dark:bg-slate-900 text-[#155EEF] font-semibold'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Testlərim ({teacherTests.length})
              </button>
              <button
                type="button"
                onClick={() => setAssignTab('lessons')}
                className={`h-7 px-3 rounded-md text-xs font-medium cursor-pointer ${
                  assignTab === 'lessons'
                    ? 'bg-white dark:bg-slate-900 text-[#155EEF] font-semibold'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Video dərslər ({mediaLessons.length})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-1 scrollbar-thin">
              {assignTab === 'tests' ? (
                teacherTests.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center">
                    Hələ yaradılmış test yoxdur
                  </p>
                ) : (
                  teacherTests.map((t) => {
                    const checked = assignments.some(
                      (a) => a.classId === assignModalClass.id && a.type === 'test' && a.itemId === t.id
                    );
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          handleToggleAssignment(assignModalClass.id, 'test', t.id, t.title, t.subject)
                        }
                        className={`p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#EEF5FF] dark:bg-[#155EEF]/15 border-[#155EEF]'
                            : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {t.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {t.subject} · {t.question_count || 0} sual
                          </div>
                        </div>
                        <span
                          className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 border ${
                            checked
                              ? 'bg-[#155EEF] border-[#155EEF] text-white'
                              : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </span>
                      </button>
                    );
                  })
                )
              ) : mediaLessons.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  Hələ paylaşılmış video dərs yoxdur
                </p>
              ) : (
                mediaLessons.map((m) => {
                  const checked = assignments.some(
                    (a) => a.classId === assignModalClass.id && a.type === 'lesson' && a.itemId === m.id
                  );
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        handleToggleAssignment(assignModalClass.id, 'lesson', m.id, m.title, m.subject)
                      }
                      className={`p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        checked
                          ? 'bg-[#EEF5FF] dark:bg-[#155EEF]/15 border-[#155EEF]'
                          : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {m.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {m.subject} · {m.duration_label}
                        </div>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 border ${
                          checked
                            ? 'bg-[#155EEF] border-[#155EEF] text-white'
                            : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setAssignModalClass(null)}
                className="h-9 px-4 rounded-lg bg-[#155EEF] hover:bg-[#1249C4] text-white text-xs font-medium cursor-pointer"
              >
                Tamamlandı
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Yeni Sinif Modalı */}
      {showAddClass && (
        <div
          onClick={() => setShowAddClass(false)}
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-5"
          >
            <h3 className="font-semibold text-slate-900 dark:text-white text-base mb-4">
              Yeni sinif əlavə et
            </h3>
            <form onSubmit={handleCreateClass} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Sinif adı
                </label>
                <input
                  type="text"
                  required
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="Məs: 10-A sinfi"
                  className="w-full h-10 px-3 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Dərəcə
                </label>
                <UiSelect
                  value={String(newClassGrade)}
                  onChange={(v) => setNewClassGrade(parseInt(v, 10))}
                  options={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((g) => ({
                    value: String(g),
                    label: `${g}-ci sinif`,
                  }))}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Açıqlama
                </label>
                <input
                  type="text"
                  value={newClassDesc}
                  onChange={(e) => setNewClassDesc(e.target.value)}
                  placeholder="Məs: I qrup hazırlıq"
                  className="w-full h-10 px-3 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setShowAddClass(false)}
                  className="w-1/2 h-9 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg font-medium text-xs cursor-pointer"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  className="w-1/2 h-9 bg-[#155EEF] hover:bg-[#1249C4] text-white rounded-lg font-medium text-xs cursor-pointer"
                >
                  Yarat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Yeni Şagird Modalı */}
      {showAddStudent && (
        <div
          onClick={() => setShowAddStudent(false)}
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-5"
          >
            <h3 className="font-semibold text-slate-900 dark:text-white text-base mb-4">
              Yeni şagird qeydiyyatı
            </h3>
            <form onSubmit={handleCreateStudent} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Ad və soyad
                </label>
                <input
                  type="text"
                  required
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  placeholder="Şagirdin adı və soyadı"
                  className="w-full h-10 px-3 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Sinif
                </label>
                <UiSelect
                  value={targetClassId}
                  onChange={setTargetClassId}
                  options={classes.map((c) => ({ value: c.id, label: c.name }))}
                  placeholder="Sinif seçin"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Əlaqə telefonu
                </label>
                <input
                  type="text"
                  value={newStudentPhone}
                  onChange={(e) => setNewStudentPhone(e.target.value)}
                  placeholder="+994 50 123 45 67"
                  className="w-full h-10 px-3 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setShowAddStudent(false)}
                  className="w-1/2 h-9 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg font-medium text-xs cursor-pointer"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  className="w-1/2 h-9 bg-[#155EEF] hover:bg-[#1249C4] text-white rounded-lg font-medium text-xs cursor-pointer"
                >
                  Əlavə et
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
