// src/pages/ratings/StudentRankingsPages.tsx
// EDUNEX Şagirdlər Üzrə Reytinq Səhifələri (Tələb 2.2)
// Hər reytinqin özünəməxsus ayrıca səhifəsi və URL-i:
// 1. Ümumi şagird reytinqi
// 2. İmtahan nəticələrinə görə şagird reytinqi
// 3. Monitorinq nəticələrinə görə şagird reytinqi
// 4. Siniflər üzrə şagird reytinqi
// 5. Fənlər üzrə şagird reytinqi

import React, { useState, useEffect, useMemo } from 'react';
import { RatingPageLayout } from '../../components/ratings/RatingPageLayout';
import { ratingsService } from '../../lib/ratingsDataService';
import { StudentRankingRow } from '../../types/ratings';
import { Award, User, CheckCircle2, XCircle } from 'lucide-react';

interface StudentRankingBaseProps {
  onBack: () => void;
  onGoToHub: () => void;
  initialSchool?: string;
  initialGrade?: string;
  initialSubject?: string;
}

const StudentTable: React.FC<{
  students: StudentRankingRow[];
  loading: boolean;
}> = ({ students, loading }) => {
  return (
    <table className="w-full text-left border-collapse text-xs">
      <thead>
        <tr className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
          <th className="py-3 px-3 w-16 text-center">Sıra</th>
          <th className="py-3 px-4">Şagirdin Tam Adı</th>
          <th className="py-3 px-3">UTİS Kodu</th>
          <th className="py-3 px-3">Məktəb</th>
          <th className="py-3 px-3">Rayon / Şəhər</th>
          <th className="py-3 px-3 text-center">Sinif</th>
          <th className="py-3 px-3 text-center">İmtahan / Monitorinq</th>
          <th className="py-3 px-3 text-center">Topladığı Bal</th>
          <th className="py-3 px-3 text-center">Faiz %</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
        {loading ? (
          <tr>
            <td colSpan={9} className="py-12 text-center text-slate-400">
              Məlumatlar yüklənir...
            </td>
          </tr>
        ) : students.length === 0 ? (
          <tr>
            <td colSpan={9} className="py-12 text-center text-slate-400">
              Axtarışa uyğun şagird tapılmadı.
            </td>
          </tr>
        ) : (
          students.map((st) => (
            <tr
              key={st.studentId}
              className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors group"
            >
              <td className="py-3 px-3 text-center">
                <span
                  className={`inline-flex items-center justify-center w-7 h-7 rounded-xl font-black text-xs ${
                    st.rank === 1
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 ring-2 ring-amber-400/30'
                      : st.rank === 2
                      ? 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                      : st.rank === 3
                      ? 'bg-amber-50 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {st.rank}
                </span>
              </td>
              <td className="py-3 px-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/50 dark:border-indigo-800/50 flex items-center justify-center shrink-0 text-indigo-600 dark:text-indigo-400">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {st.fullName}
                    </div>
                    <div className="text-[10.5px] text-slate-400 font-mono">
                      {st.subject ? `Fənn: ${st.subject}` : 'Kompleks Qiymətləndirmə'}
                    </div>
                  </div>
                </div>
              </td>
              <td className="py-3 px-3 font-mono font-semibold text-slate-600 dark:text-slate-300">
                {st.utisCode || '—'}
              </td>
              <td className="py-3 px-3 text-slate-700 dark:text-slate-300 font-medium">
                {st.schoolName}
              </td>
              <td className="py-3 px-3 text-slate-500 dark:text-slate-400">
                {st.district}
              </td>
              <td className="py-3 px-3 text-center">
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-bold text-[11px] text-slate-700 dark:text-slate-300">
                  {st.grade}
                </span>
              </td>
              <td className="py-3 px-3 text-center text-slate-600 dark:text-slate-300 font-medium">
                {st.examTitle}
              </td>
              <td className="py-3 px-3 text-center font-black text-slate-900 dark:text-white">
                <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                  {st.score} bal
                </span>
              </td>
              <td className="py-3 px-3 text-center font-bold text-emerald-600 dark:text-emerald-400">
                {st.percentage}%
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
};

// 1. ÜMUMİ ŞAGİRD REYTİNQİ
export const StudentGeneralRankingsPage: React.FC<StudentRankingBaseProps> = ({
  onBack,
  onGoToHub,
  initialSchool
}) => {
  const [students, setStudents] = useState<StudentRankingRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedGrade, setSelectedGrade] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await ratingsService.getStudentsRanking('general', {
          district: selectedDistrict,
          grade: selectedGrade,
          schoolId: initialSchool,
          searchQuery,
          year: selectedYear
        });
        setStudents(data);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [selectedDistrict, selectedGrade, initialSchool, searchQuery, selectedYear]);

  const totalRecords = students.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return students.slice(start, start + pageSize);
  }, [students, currentPage, pageSize]);

  return (
    <RatingPageLayout
      title="Ümumi Şagird Reytinqi"
      subtitle="Naxçıvan Muxtar Respublikası üzrə bütün sınaq və monitorinq iştirakçılarının ümumi sıralaması"
      categoryName="Şagird Reytinqləri"
      activeYear={selectedYear}
      onYearChange={setSelectedYear}
      onBack={onBack}
      onGoToHub={onGoToHub}
      searchQuery={searchQuery}
      onSearchChange={(q) => { setSearchQuery(q); setCurrentPage(1); }}
      searchPlaceholder="Şagird adı, UTİS və ya məktəb axtar..."
      selectedDistrict={selectedDistrict}
      onDistrictChange={(d) => { setSelectedDistrict(d); setCurrentPage(1); }}
      showDistrictFilter={true}
      selectedGrade={selectedGrade}
      onGradeChange={(g) => { setSelectedGrade(g); setCurrentPage(1); }}
      showGradeFilter={true}
      onResetFilters={() => {
        setSearchQuery('');
        setSelectedDistrict('all');
        setSelectedGrade('all');
        setCurrentPage(1);
      }}
      currentPage={currentPage}
      totalPages={totalPages}
      totalRecords={totalRecords}
      pageSize={pageSize}
      onPageChange={setCurrentPage}
      onPageSizeChange={(s) => { setPageSize(s); setCurrentPage(1); }}
    >
      <StudentTable students={paginatedData} loading={loading} />
    </RatingPageLayout>
  );
};

// 2. İMTAHAN NƏTİCƏLƏRİNƏ GÖRƏ ŞAGİRD REYTİNQİ
export const StudentExamRankingsPage: React.FC<StudentRankingBaseProps> = ({
  onBack,
  onGoToHub
}) => {
  const [students, setStudents] = useState<StudentRankingRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedGrade, setSelectedGrade] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await ratingsService.getStudentsRanking('exams', {
          district: selectedDistrict,
          grade: selectedGrade,
          searchQuery,
          year: selectedYear
        });
        setStudents(data);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [selectedDistrict, selectedGrade, searchQuery, selectedYear]);

  const totalRecords = students.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return students.slice(start, start + pageSize);
  }, [students, currentPage, pageSize]);

  return (
    <RatingPageLayout
      title="İmtahan Nəticələrinə Görə Şagird Reytinqi"
      subtitle="DİM Qəbul və Buraxılış sınaq imtahanlarında ən yüksək nəticə göstərən şagirdlər"
      categoryName="Şagird Reytinqləri"
      activeYear={selectedYear}
      onYearChange={setSelectedYear}
      onBack={onBack}
      onGoToHub={onGoToHub}
      searchQuery={searchQuery}
      onSearchChange={(q) => { setSearchQuery(q); setCurrentPage(1); }}
      searchPlaceholder="Şagird adı və ya UTİS axtar..."
      selectedDistrict={selectedDistrict}
      onDistrictChange={(d) => { setSelectedDistrict(d); setCurrentPage(1); }}
      showDistrictFilter={true}
      selectedGrade={selectedGrade}
      onGradeChange={(g) => { setSelectedGrade(g); setCurrentPage(1); }}
      showGradeFilter={true}
      currentPage={currentPage}
      totalPages={totalPages}
      totalRecords={totalRecords}
      pageSize={pageSize}
      onPageChange={setCurrentPage}
      onPageSizeChange={(s) => { setPageSize(s); setCurrentPage(1); }}
    >
      <StudentTable students={paginatedData} loading={loading} />
    </RatingPageLayout>
  );
};

// 3. MONİTORİNQ NƏTİCƏLƏRİNƏ GÖRƏ ŞAGİRD REYTİNQİ
export const StudentMonitoringRankingsPage: React.FC<StudentRankingBaseProps> = ({
  onBack,
  onGoToHub
}) => {
  const [students, setStudents] = useState<StudentRankingRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedGrade, setSelectedGrade] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await ratingsService.getStudentsRanking('monitoring', {
          district: selectedDistrict,
          grade: selectedGrade,
          searchQuery,
          year: selectedYear
        });
        setStudents(data);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [selectedDistrict, selectedGrade, searchQuery, selectedYear]);

  const totalRecords = students.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return students.slice(start, start + pageSize);
  }, [students, currentPage, pageSize]);

  return (
    <RatingPageLayout
      title="Monitorinq Nəticələrinə Görə Şagird Reytinqi"
      subtitle="Rəsmi dövlət monitorinq qiymətləndirmələrində fərqlənən şagirdlərin sıralaması"
      categoryName="Şagird Reytinqləri"
      activeYear={selectedYear}
      onYearChange={setSelectedYear}
      onBack={onBack}
      onGoToHub={onGoToHub}
      searchQuery={searchQuery}
      onSearchChange={(q) => { setSearchQuery(q); setCurrentPage(1); }}
      searchPlaceholder="Şagird adı və ya UTİS axtar..."
      selectedDistrict={selectedDistrict}
      onDistrictChange={(d) => { setSelectedDistrict(d); setCurrentPage(1); }}
      showDistrictFilter={true}
      selectedGrade={selectedGrade}
      onGradeChange={(g) => { setSelectedGrade(g); setCurrentPage(1); }}
      showGradeFilter={true}
      currentPage={currentPage}
      totalPages={totalPages}
      totalRecords={totalRecords}
      pageSize={pageSize}
      onPageChange={setCurrentPage}
      onPageSizeChange={(s) => { setPageSize(s); setCurrentPage(1); }}
    >
      <StudentTable students={paginatedData} loading={loading} />
    </RatingPageLayout>
  );
};

// 4. SİNİFLƏR ÜZRƏ ŞAGİRD REYTİNQİ
export const StudentGradeRankingsPage: React.FC<StudentRankingBaseProps> = ({
  onBack,
  onGoToHub
}) => {
  const [students, setStudents] = useState<StudentRankingRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedGrade, setSelectedGrade] = useState<string>('IX sinif');
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await ratingsService.getStudentsRanking('grades', {
          district: selectedDistrict,
          grade: selectedGrade,
          searchQuery,
          year: selectedYear
        });
        setStudents(data);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [selectedDistrict, selectedGrade, searchQuery, selectedYear]);

  const totalRecords = students.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return students.slice(start, start + pageSize);
  }, [students, currentPage, pageSize]);

  return (
    <RatingPageLayout
      title={`Siniflər Üzrə Şagird Reytinqi (${selectedGrade})`}
      subtitle="Müvafiq sinif səviyyələri üzrə şagirdlərin akademik müqayisəsi və reytinqi"
      categoryName="Şagird Reytinqləri"
      activeYear={selectedYear}
      onYearChange={setSelectedYear}
      onBack={onBack}
      onGoToHub={onGoToHub}
      searchQuery={searchQuery}
      onSearchChange={(q) => { setSearchQuery(q); setCurrentPage(1); }}
      searchPlaceholder="Şagird adı və ya UTİS axtar..."
      selectedDistrict={selectedDistrict}
      onDistrictChange={(d) => { setSelectedDistrict(d); setCurrentPage(1); }}
      showDistrictFilter={true}
      selectedGrade={selectedGrade}
      onGradeChange={(g) => { setSelectedGrade(g); setCurrentPage(1); }}
      showGradeFilter={true}
      currentPage={currentPage}
      totalPages={totalPages}
      totalRecords={totalRecords}
      pageSize={pageSize}
      onPageChange={setCurrentPage}
      onPageSizeChange={(s) => { setPageSize(s); setCurrentPage(1); }}
    >
      <StudentTable students={paginatedData} loading={loading} />
    </RatingPageLayout>
  );
};

// 5. FƏNLƏR ÜZRƏ ŞAGİRD REYTİNQİ
export const StudentSubjectRankingsPage: React.FC<StudentRankingBaseProps> = ({
  onBack,
  onGoToHub
}) => {
  const [students, setStudents] = useState<StudentRankingRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('Riyaziyyat');
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await ratingsService.getStudentsRanking('subjects', {
          district: selectedDistrict,
          subject: selectedSubject,
          searchQuery,
          year: selectedYear
        });
        setStudents(data);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [selectedDistrict, selectedSubject, searchQuery, selectedYear]);

  const totalRecords = students.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return students.slice(start, start + pageSize);
  }, [students, currentPage, pageSize]);

  return (
    <RatingPageLayout
      title={`Fənlər Üzrə Şagird Reytinqi (${selectedSubject})`}
      subtitle="Ayrı-ayrı fənlər üzrə ən yüksək nəticə göstərən istedadlı şagirdlərin sıralaması"
      categoryName="Şagird Reytinqləri"
      activeYear={selectedYear}
      onYearChange={setSelectedYear}
      onBack={onBack}
      onGoToHub={onGoToHub}
      searchQuery={searchQuery}
      onSearchChange={(q) => { setSearchQuery(q); setCurrentPage(1); }}
      searchPlaceholder="Şagird adı və ya UTİS axtar..."
      selectedDistrict={selectedDistrict}
      onDistrictChange={(d) => { setSelectedDistrict(d); setCurrentPage(1); }}
      showDistrictFilter={true}
      selectedSubject={selectedSubject}
      onSubjectChange={(s) => { setSelectedSubject(s); setCurrentPage(1); }}
      showSubjectFilter={true}
      currentPage={currentPage}
      totalPages={totalPages}
      totalRecords={totalRecords}
      pageSize={pageSize}
      onPageChange={setCurrentPage}
      onPageSizeChange={(s) => { setPageSize(s); setCurrentPage(1); }}
    >
      <StudentTable students={paginatedData} loading={loading} />
    </RatingPageLayout>
  );
};
