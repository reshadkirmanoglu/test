// src/lib/matchingUtils.ts
import { Question, QuestionOption } from '../types';

export interface MatchingItem {
  id: string;
  text: string;
}

export interface ParsedMatchingData {
  leftItems: MatchingItem[];
  rightItems: MatchingItem[];
  correctMap: Record<string, string>; // leftId -> rightId
}

export interface MatchingEvaluation {
  totalPairs: number;
  matchedCorrect: number;
  earnedPoints: number;
  maxPoints: number;
  isFullyCorrect: boolean;
  isPartiallyCorrect: boolean;
  isBlank: boolean;
  pairDetails: Array<{
    leftId: string;
    leftText: string;
    expectedRightId: string;
    expectedRightText: string;
    studentRightId: string;
    studentRightText: string;
    isCorrect: boolean;
  }>;
}

export function createDefaultMatchingData(): ParsedMatchingData {
  return {
    leftItems: [
      { id: 'L1', text: '' },
      { id: 'L2', text: '' },
      { id: 'L3', text: '' },
    ],
    rightItems: [
      { id: 'R1', text: '' },
      { id: 'R2', text: '' },
      { id: 'R3', text: '' },
    ],
    correctMap: {
      L1: 'R1',
      L2: 'R2',
      L3: 'R3',
    },
  };
}

export function parseMatchingData(q: Partial<Question>): ParsedMatchingData {
  const opts = Array.isArray(q.options) ? q.options : [];
  const leftItems: MatchingItem[] = opts
    .filter((o) => o.side === 'left' || o.id?.startsWith('L'))
    .map((o) => ({ id: o.id, text: o.text || '' }));

  const rightItems: MatchingItem[] = opts
    .filter((o) => o.side === 'right' || o.id?.startsWith('R'))
    .map((o) => ({ id: o.id, text: o.text || '' }));

  let correctMap: Record<string, string> = {};
  if (q.correct_answer && typeof q.correct_answer === 'string') {
    const trimmed = q.correct_answer.trim();
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === 'object') {
          correctMap = parsed;
        }
      } catch {}
    }
  }

  if (leftItems.length === 0 && rightItems.length === 0) {
    return createDefaultMatchingData();
  }

  return { leftItems, rightItems, correctMap };
}

export function serializeMatchingData(
  leftItems: MatchingItem[],
  rightItems: MatchingItem[],
  correctMap: Record<string, string>
): { options: QuestionOption[]; correct_answer: string } {
  const options: QuestionOption[] = [
    ...leftItems.map((item) => ({
      id: item.id,
      text: item.text,
      side: 'left' as const,
    })),
    ...rightItems.map((item) => ({
      id: item.id,
      text: item.text,
      side: 'right' as const,
    })),
  ];

  // Clean out deleted left/right IDs from correctMap
  const validLeft = new Set(leftItems.map((l) => l.id));
  const validRight = new Set(rightItems.map((r) => r.id));
  const cleanMap: Record<string, string> = {};
  Object.entries(correctMap).forEach(([lId, rId]) => {
    if (validLeft.has(lId) && validRight.has(rId)) {
      cleanMap[lId] = rId;
    }
  });

  return {
    options,
    correct_answer: JSON.stringify(cleanMap),
  };
}

export function parseStudentMatchingAnswer(ans: string | undefined | null): Record<string, string> {
  if (!ans || typeof ans !== 'string') return {};
  const trimmed = ans.trim();
  if (!trimmed.startsWith('{')) return {};
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
  } catch {}
  return {};
}

export function evaluateMatchingQuestion(q: Question, studentAns: string | undefined | null): MatchingEvaluation {
  const { leftItems, rightItems, correctMap } = parseMatchingData(q);
  const studentMap = parseStudentMatchingAnswer(studentAns);
  const maxPoints = typeof q.points === 'number' && q.points > 0 ? q.points : 4;

  const rightTextMap = new Map(rightItems.map((r) => [r.id, r.text]));

  const activeLeftItems = leftItems.filter((l) => correctMap[l.id]);
  const targetItems = activeLeftItems.length > 0 ? activeLeftItems : leftItems;
  const totalPairs = targetItems.length;

  let matchedCorrect = 0;
  let answeredPairs = 0;

  const pairDetails = targetItems.map((l) => {
    const expectedRightId = correctMap[l.id] || '';
    const studentRightId = studentMap[l.id] || '';
    if (studentRightId) answeredPairs++;
    const isCorrect = Boolean(expectedRightId && studentRightId && expectedRightId === studentRightId);
    if (isCorrect) matchedCorrect++;
    return {
      leftId: l.id,
      leftText: l.text,
      expectedRightId,
      expectedRightText: rightTextMap.get(expectedRightId) || expectedRightId,
      studentRightId,
      studentRightText: rightTextMap.get(studentRightId) || studentRightId,
      isCorrect,
    };
  });

  const earnedPoints =
    totalPairs > 0 ? Number(((maxPoints * matchedCorrect) / totalPairs).toFixed(2)) : 0;

  return {
    totalPairs,
    matchedCorrect,
    earnedPoints,
    maxPoints,
    isFullyCorrect: totalPairs > 0 && matchedCorrect === totalPairs,
    isPartiallyCorrect: matchedCorrect > 0 && matchedCorrect < totalPairs,
    isBlank: answeredPairs === 0,
    pairDetails,
  };
}

export function formatMatchingSummary(q: Question, ans: string | undefined | null, isCorrectMap = false): string {
  const { leftItems, rightItems, correctMap } = parseMatchingData(q);
  const map = isCorrectMap ? correctMap : parseStudentMatchingAnswer(ans);
  const rightIdxMap = new Map(rightItems.map((r, idx) => [r.id, String.fromCharCode(65 + idx)]));
  const parts: string[] = [];
  leftItems.forEach((l, idx) => {
    const rId = map[l.id];
    if (rId) {
      const letter = rightIdxMap.get(rId) || rId;
      parts.push(`${idx + 1}→${letter}`);
    }
  });
  return parts.length > 0 ? parts.join(', ') : 'Cavab verilməyib';
}

export function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}
