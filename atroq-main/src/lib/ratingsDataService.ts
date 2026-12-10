// src/lib/ratingsDataService.ts
// EDUNEX Bütün Reytinqlər və Monitorinqlər Vahid Məlumat Xidməti
import { api } from './api';
import {
  SchoolRankingRow,
  StudentRankingRow,
  TeacherRankingRow,
  DistrictRankingRow,
  CityRankingRow,
  ExamRankingSummary,
  MonitoringRankingSummary,
  OtherRankingRow
} from '../types/ratings';
import {
  getAllSchools,
  SchoolRecordItem,
  NAKHCHIVAN_DISTRICTS
} from './nakhchivanData';
import {
  calculateRegionalAnalytics,
  getSessionMonitoringIndex,
  isMatchingSchool
} from './regionalAnalytics';

export interface RatingFilterOptions {
  year?: string;
  district?: string;
  schoolId?: string;
  grade?: string;
  subject?: string;
  searchQuery?: string;
  examId?: string;
  monitoringStage?: 1 | 2 | 3 | 'all';
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

class RatingsDataService {
  private cachedSessions: any[] | null = null;
  private lastFetchTime: number = 0;

  public async getRawSessions(): Promise<any[]> {
    const now = Date.now();
    if (this.cachedSessions && now - this.lastFetchTime < 30000) {
      return this.cachedSessions;
    }
    try {
      const resp = await api.getRegionalStats();
      if (resp && resp.sessions) {
        this.cachedSessions = resp.sessions;
        this.lastFetchTime = now;
        return resp.sessions;
      }
    } catch (e) {
      console.warn('getRawSessions fallback:', e);
    }
    return this.cachedSessions || [];
  }

  // 1. MƏKTƏBLƏR ÜZRƏ REYTİNQ
  public async getSchoolsRanking(opts: RatingFilterOptions = {}): Promise<SchoolRankingRow[]> {
    const sessions = await this.getRawSessions();
    if (!sessions || sessions.length === 0) {
      return [];
    }
    const regData = calculateRegionalAnalytics(sessions);
    const registeredSchools: SchoolRecordItem[] = getAllSchools();

    let rows: SchoolRankingRow[] = regData.schools
      .filter(sch => sch.studentsCount > 0)
      .map((sch, idx) => {
        const isCity = sch.district.includes('şəhəri') || sch.name.toLowerCase().includes('şəhər');
        const regSch = registeredSchools.find(r => r.id === sch.id || r.name === sch.name);
        const avg = sch.overallScore || 0;
        return {
          rank: idx + 1,
          schoolId: sch.id,
          schoolName: sch.name,
          district: sch.district,
          isCity,
          type: regSch?.type || 'tam_orta',
          participantCount: sch.studentsCount || 0,
          avgScore: parseFloat(avg.toFixed(1)),
          successRate: parseFloat((sch.successRate || 0).toFixed(1)),
          qualityRate: parseFloat((avg * 0.9).toFixed(1)),
          examCount: sch.totalTestsTaken || 0,
          bestSubject: 'Riyaziyyat'
        };
      });

    // Filter by district
    if (opts.district && opts.district !== 'all') {
      rows = rows.filter(r => r.district.toLowerCase() === opts.district?.toLowerCase() || r.district.includes(opts.district!));
    }

    // Filter by search query
    if (opts.searchQuery?.trim()) {
      const q = opts.searchQuery.toLowerCase().trim();
      rows = rows.filter(r => r.schoolName.toLowerCase().includes(q) || r.district.toLowerCase().includes(q) || r.schoolId.toLowerCase().includes(q));
    }

    // Sort
    rows.sort((a, b) => b.avgScore - a.avgScore || b.successRate - a.successRate || b.participantCount - a.participantCount);

    return rows.map((r, i) => ({ ...r, rank: i + 1 }));
  }

  // 2. ŞAGİRDLƏR ÜZRƏ REYTİNQ (Ümumi, İmtahan, Monitorinq, Siniflər, Fənlər)
  public async getStudentsRanking(type: 'general' | 'exams' | 'monitoring' | 'grades' | 'subjects', opts: RatingFilterOptions = {}): Promise<StudentRankingRow[]> {
    const sessions = await this.getRawSessions();
    if (!sessions || sessions.length === 0) {
      return [];
    }
    const regData = calculateRegionalAnalytics(sessions);

    let rows: StudentRankingRow[] = regData.students.map((st: any, idx) => {
      let cat: StudentRankingRow['category'] = 'monitoring';
      const examTitle = st.examTitle || st.exam_title || st.test_title || 'Monitorinq İmtahanı';
      if (examTitle.toLowerCase().includes('olimpiada')) cat = 'olympiad';
      else if (examTitle.toLowerCase().includes('qəbul') || examTitle.toLowerCase().includes('blok')) cat = 'entrance';
      else if (st.sourceType === 'internal') cat = 'internal';

      const sc = st.totalScore !== undefined ? st.totalScore : (st.score || 0);
      const pct = st.avgPercentage !== undefined ? st.avgPercentage : (st.percentage || 0);

      return {
        rank: idx + 1,
        studentId: st.id || st.studentId || `st-${idx}`,
        utisCode: st.utisCode || st.utis_code || '',
        fullName: st.fullName || `${st.firstName || ''} ${st.lastName || ''}`.trim() || 'Şagird',
        schoolName: st.school || '',
        district: st.district || '',
        grade: st.grade || 'IX sinif',
        examTitle,
        subject: st.subject || 'Bütün fənlər',
        score: parseFloat(Number(sc).toFixed(1)),
        maxScore: st.maxScore || (sc > 100 ? 300 : 100),
        percentage: parseFloat(Number(pct).toFixed(1)),
        correctCount: st.correctAnswersCount || st.correctCount,
        incorrectCount: st.incorrectAnswersCount || st.incorrectCount,
        category: cat
      };
    });

    // Type filter
    if (type === 'monitoring') {
      rows = rows.filter(r => r.category === 'monitoring' || r.examTitle.toLowerCase().includes('monitorinq'));
    } else if (type === 'exams') {
      rows = rows.filter(r => r.category === 'entrance' || r.category === 'internal' || !r.examTitle.toLowerCase().includes('monitorinq'));
    }

    // Additional filters
    if (opts.grade && opts.grade !== 'all') {
      rows = rows.filter(r => r.grade.toLowerCase().includes(opts.grade!.toLowerCase().replace('sinif', '').trim()));
    }
    if (opts.subject && opts.subject !== 'all') {
      rows = rows.filter(r => (r.subject || '').toLowerCase().includes(opts.subject!.toLowerCase()));
    }
    if (opts.district && opts.district !== 'all') {
      rows = rows.filter(r => r.district.toLowerCase() === opts.district?.toLowerCase() || r.district.includes(opts.district!));
    }
    if (opts.schoolId && opts.schoolId !== 'all') {
      rows = rows.filter(r => r.schoolName === opts.schoolId || isMatchingSchool(r.schoolName, opts.schoolId));
    }
    if (opts.searchQuery?.trim()) {
      const q = opts.searchQuery.toLowerCase().trim();
      rows = rows.filter(r => r.fullName.toLowerCase().includes(q) || r.utisCode.includes(q) || r.schoolName.toLowerCase().includes(q));
    }

    // Sort by score/percentage
    rows.sort((a, b) => b.score - a.score || b.percentage - a.percentage);

    return rows.map((r, i) => ({ ...r, rank: i + 1 }));
  }

  // 3. MÜƏLLİMLƏR ÜZRƏ REYTİNQ
  public async getTeachersRanking(_opts: RatingFilterOptions = {}): Promise<TeacherRankingRow[]> {
    return [];
  }

  // 4. RAYONLAR ÜZRƏ REYTİNQ (Yalnız 7 Rayon)
  public async getDistrictsRanking(): Promise<DistrictRankingRow[]> {
    const sessions = await this.getRawSessions();
    if (!sessions || sessions.length === 0) {
      return [];
    }
    const regData = calculateRegionalAnalytics(sessions);

    // Filter to purely the 7 rayons of Nakhchivan (Excluding Naxçıvan şəhəri)
    const rayonList = NAKHCHIVAN_DISTRICTS.filter(d => d.id !== 'naxcivan_seher');
    const districtMap = new Map(regData.districts.map(d => [d.id, d]));

    const rows: DistrictRankingRow[] = rayonList.map((d, idx) => {
      const existing = districtMap.get(d.id);
      const sc = existing?.overallScore || 0;
      return {
        rank: idx + 1,
        districtId: d.id,
        districtName: d.name,
        center: d.center,
        schoolCount: existing?.schoolsCount || 0,
        studentCount: existing?.studentsCount || 0,
        avgScore: parseFloat(sc.toFixed(1)),
        successRate: parseFloat((existing?.successRate || 0).toFixed(1)),
        qualityRate: parseFloat((sc * 0.9).toFixed(1))
      };
    });

    rows.sort((a, b) => b.avgScore - a.avgScore || b.successRate - a.successRate);
    return rows.map((r, i) => ({ ...r, rank: i + 1 }));
  }

  // 5. ŞƏHƏRLƏR ÜZRƏ REYTİNQ
  public async getCitiesRanking(): Promise<CityRankingRow[]> {
    const sessions = await this.getRawSessions();
    if (!sessions || sessions.length === 0) {
      return [];
    }
    const regData = calculateRegionalAnalytics(sessions);

    const cityItems = [
      { id: 'naxcivan_seher', name: 'Naxçıvan şəhəri', region: 'Naxçıvan Muxtar Respublikası Mərkəzi', schoolCount: 22 },
      { id: 'babek_seher', name: 'Babək şəhəri', region: 'Babək rayonu', schoolCount: 4 },
      { id: 'serur_seher', name: 'Şərur şəhəri', region: 'Şərur rayonu', schoolCount: 5 },
      { id: 'ordubad_seher', name: 'Ordubad şəhəri', region: 'Ordubad rayonu', schoolCount: 4 },
      { id: 'culfa_seher', name: 'Culfa şəhəri', region: 'Culfa rayonu', schoolCount: 3 },
      { id: 'sahbuz_seher', name: 'Şahbuz şəhəri', region: 'Şahbuz rayonu', schoolCount: 2 }
    ];

    const naxDist = regData.districts.find(d => d.id === 'naxcivan_seher');

    const rows: CityRankingRow[] = cityItems.map((c, idx) => {
      let avg = 0;
      let succ = 0;
      let stCount = 0;
      if (c.id === 'naxcivan_seher' && naxDist) {
        avg = naxDist.overallScore || 0;
        succ = naxDist.successRate || 0;
        stCount = naxDist.studentsCount || 0;
      }

      return {
        rank: idx + 1,
        cityId: c.id,
        cityName: c.name,
        region: c.region,
        schoolCount: c.schoolCount,
        studentCount: stCount,
        avgScore: parseFloat(avg.toFixed(1)),
        successRate: parseFloat(succ.toFixed(1)),
        qualityRate: parseFloat((avg * 0.92).toFixed(1))
      };
    });

    rows.sort((a, b) => b.avgScore - a.avgScore || b.successRate - a.successRate);
    return rows.map((r, i) => ({ ...r, rank: i + 1 }));
  }

  // 6. İMTAHANLAR ÜZRƏ REYTİNQ
  public async getExamsRankingSummary(): Promise<ExamRankingSummary[]> {
    const sessions = await this.getRawSessions();
    if (!sessions || sessions.length === 0) {
      return [];
    }
    const examMap = new Map<string, {
      title: string;
      scores: number[];
      schools: Set<string>;
      grade: string;
      subject: string;
      date: string;
    }>();

    sessions.forEach(s => {
      const eId = String(s.exam_id || s.test_id || s.id || 'imtahan');
      const title = (s.test_title || s.exam_title || s.title || 'Sınaq İmtahanı').trim();
      const score = Number(s.score);
      const sch = s.school || '';

      if (!examMap.has(eId)) {
        examMap.set(eId, {
          title,
          scores: [],
          schools: new Set(),
          grade: s.grade || 'IX sinif',
          subject: s.subject || 'Kompleks',
          date: s.completed_at ? new Date(s.completed_at).toLocaleDateString('az-AZ') : '2026-02-21'
        });
      }

      const rec = examMap.get(eId)!;
      if (!isNaN(score) && score !== null) {
        rec.scores.push(score);
      }
      if (sch) rec.schools.add(sch);
    });

    const summaries: ExamRankingSummary[] = Array.from(examMap.entries()).map(([examId, data]) => {
      const pCount = data.scores.length || 1;
      const sum = data.scores.reduce((a, b) => a + b, 0);
      const avg = sum / pCount;
      const maxSc = data.scores.length ? Math.max(...data.scores) : 100;

      return {
        examId,
        title: data.title,
        examType: data.title.toLowerCase().includes('monitorinq') ? 'Monitorinq' : 'DİM Sınaq İmtahanı',
        date: data.date,
        grade: data.grade,
        subject: data.subject,
        participantCount: pCount,
        avgScore: parseFloat(avg.toFixed(1)),
        maxPossibleScore: maxSc > 100 ? 300 : 100,
        topScore: maxSc,
        participatingSchoolsCount: data.schools.size || 1
      };
    });

    summaries.sort((a, b) => b.participantCount - a.participantCount);
    return summaries;
  }

  // 7. MONİTORİNQLƏR ÜZRƏ REYTİNQLƏR (Tələb 2.6: Hər monitorinqin öz ayrıca səhifəsi)
  public async getMonitoringsRankingSummary(): Promise<MonitoringRankingSummary[]> {
    const exams = await this.getExamsRankingSummary();
    const monitorings = exams.filter(e => e.title.toLowerCase().includes('monitorinq') || e.examId.startsWith('excel-mon') || e.examId === '22' || e.examId === '27' || e.examId === '29');

    return monitorings.map(m => {
      const stageIdx: 1 | 2 | 3 = m.title.includes('3') ? 3 : m.title.includes('2') ? 2 : 1;
      return {
        monitoringId: m.examId,
        title: m.title,
        stageIndex: stageIdx,
        date: m.date,
        grade: m.grade,
        subject: m.subject,
        participantCount: m.participantCount,
        avgScore: m.avgScore,
        maxPossibleScore: m.maxPossibleScore,
        topScore: m.topScore,
        avgPercentage: parseFloat(((m.avgScore / m.maxPossibleScore) * 100).toFixed(1)),
        participatingSchoolsCount: m.participatingSchoolsCount,
        participatingDistrictsCount: 8
      };
    });
  }

  // 8. DİGƏR REYTİNQLƏR (Respublika Fənn Olimpiadaları, Liseylərə Qəbul)
  public async getOtherRankings(_category: 'olympiad' | 'lyceum' = 'olympiad'): Promise<OtherRankingRow[]> {
    return [];
  }
}

export const ratingsService = new RatingsDataService();
