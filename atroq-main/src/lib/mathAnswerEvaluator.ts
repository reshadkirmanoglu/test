// src/lib/mathAnswerEvaluator.ts
// EDUNEX - Riyazi Cavabların Avtomatik Müqayisəsi və Yoxlanılması Mühərriki
// Açıq və ədədi suallarda şagirdin daxil etdiyi riyazi ifadəni müəllimin düzgün cavabı ilə
// boşluq, Unicode, kəsr, kök, qüvvət və ekvivalent riyazi formaları nəzərə alaraq müqayisə edir.

/**
 * Riyazi simvolları və xarakterləri standart kanonik formaya çevirir.
 */
export function normalizeMathExpression(raw: string): string {
  if (!raw) return '';
  let str = raw.trim();

  // 1. Dollar işarələrini və LaTeX zərflərini çıxarırıq
  str = str.replace(/^\$+|\$+$/g, '').trim();
  str = str.replace(/\\left|\\right/g, '');

  // 2. Vergülü nöqtəyə çeviririk (ədədi fərqlər üçün: 0,5 -> 0.5)
  str = str.replace(/(\d+),(\d+)/g, '$1.$2');

  // 3. LaTeX kodlarını Unicode və standart formalara çeviririk
  // Kəsrlər
  str = str.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)');
  str = str.replace(/½/g, '(1)/(2)');
  str = str.replace(/¼/g, '(1)/(4)');
  str = str.replace(/¾/g, '(3)/(4)');
  str = str.replace(/⅓/g, '(1)/(3)');
  str = str.replace(/⅔/g, '(2)/(3)');

  // Köklər
  str = str.replace(/\\sqrt\[3\]\{([^}]*)\}/g, 'cbrt($1)');
  str = str.replace(/\\sqrt\[4\]\{([^}]*)\}/g, 'root4($1)');
  str = str.replace(/\\sqrt\[([^\]]+)\]\{([^}]*)\}/g, 'root($1,$2)');
  str = str.replace(/\\sqrt\{([^}]*)\}/g, 'sqrt($1)');
  str = str.replace(/∛\(([^)]+)\)/g, 'cbrt($1)');
  str = str.replace(/∛(\w+)/g, 'cbrt($1)');
  str = str.replace(/√\(([^)]+)\)/g, 'sqrt($1)');
  str = str.replace(/√(\w+)/g, 'sqrt($1)');

  // Qüvvətlər
  str = str.replace(/\^{([^}]+)}/g, '^$1');
  str = str.replace(/[⁰]/g, '^0')
           .replace(/[¹]/g, '^1')
           .replace(/[²]/g, '^2')
           .replace(/[³]/g, '^3')
           .replace(/[⁴]/g, '^4')
           .replace(/[⁵]/g, '^5')
           .replace(/[⁶]/g, '^6')
           .replace(/[⁷]/g, '^7')
           .replace(/[⁸]/g, '^8')
           .replace(/[⁹]/g, '^9')
           .replace(/[ⁿ]/g, '^n');

  // İndekslər
  str = str.replace(/_\{([^}]+)\}/g, '_$1');
  str = str.replace(/[₀]/g, '_0')
           .replace(/[₁]/g, '_1')
           .replace(/[₂]/g, '_2')
           .replace(/[₃]/g, '_3')
           .replace(/[₄]/g, '_4')
           .replace(/[₅]/g, '_5');

  // Hesab və müqayisə əməlləri
  str = str.replace(/\\cdot|\\times|×|·/g, '*');
  str = str.replace(/\\div|÷/g, '/');
  str = str.replace(/\\pm|±/g, '+-');
  str = str.replace(/\\le|≤/g, '<=');
  str = str.replace(/\\ge|≥/g, '>=');
  str = str.replace(/\\ne|≠/g, '!=');
  str = str.replace(/\\approx|≈/g, '~=');
  str = str.replace(/\\pi|π/g, 'pi');
  str = str.replace(/\\infty|∞/g, 'inf');

  // Triqonometriya və loqarifm adları
  str = str.replace(/\\(sin|cos|tan|tg|cot|ctg|arcsin|arccos|arctan|arctg|log|lg|ln)\b/gi, '$1');
  str = str.replace(/\btg\b/gi, 'tan');
  str = str.replace(/\bctg\b/gi, 'cot');
  str = str.replace(/\barctg\b/gi, 'arctan');
  str = str.replace(/\barcctg\b/gi, 'arccot');
  str = str.replace(/\blg\b/gi, 'log10');

  // Dəyişən prefikslərini təmizləmək (məsələn şagird "x = 5" yazıb, müəllim isə sadəcə "5" yazıb)
  str = str.replace(/^[a-zA-Z]\s*=\s*/, '');
  str = str.replace(/^[a-zA-Z]_[0-9]\s*=\s*/, '');

  // Boşluqları tamamilə yığışdırırıq və kiçik hərflərə gətiririk
  str = str.replace(/\s+/g, '').toLowerCase();

  // Əlavə kənar mötərizələri çıxarmaq (məs: "(5)" -> "5")
  if (str.startsWith('(') && str.endsWith(')')) {
    const inner = str.slice(1, -1);
    if (!inner.includes('(') && !inner.includes(')')) {
      str = inner;
    }
  }

  return str;
}

/**
 * Sadə ədədi və ya kəsr ifadəni hesablamağa çalışan köməkçi
 * (məsələn, 5/2 ilə 2.5 bərabər sayılsın)
 */
function tryEvaluateNumeric(expr: string): number | null {
  if (!expr) return null;
  const clean = expr.trim();

  // Sadə ədəd: 25, 2.5, -4
  if (/^-?\d+(\.\d+)?$/.test(clean)) {
    return parseFloat(clean);
  }

  // Sadə adi kəsr: a/b və ya (a)/(b)
  const fracMatch = clean.match(/^\(?(-?\d+(\.\d+)?)\)?\/\(?(-?\d+(\.\d+)?)\)?$/);
  if (fracMatch) {
    const num = parseFloat(fracMatch[1]);
    const den = parseFloat(fracMatch[3]);
    if (den !== 0) {
      return num / den;
    }
  }

  return null;
}

/**
 * İki riyazi cavabın bərabərliyini yoxlayır.
 * @param studentAns Şagirdin verdiyi cavab
 * @param correctAns Müəllimin təyin etdiyi doğru cavab
 */
export function compareMathAnswers(studentAns: string, correctAns: string): boolean {
  if (!studentAns || !correctAns) return false;

  const sRaw = studentAns.trim();
  const cRaw = correctAns.trim();

  // 1. Dəqiq eynilik
  if (sRaw === cRaw) return true;

  // 2. Normalizasiya olunmuş ifadələrin müqayisəsi
  const sNorm = normalizeMathExpression(sRaw);
  const cNorm = normalizeMathExpression(cRaw);

  if (sNorm && sNorm === cNorm) return true;

  // 3. Ədədi qiymət bərabərliyi (məs: 1/2 == 0.5, 3/4 == 0.75, 5 == 5.0)
  const sVal = tryEvaluateNumeric(sNorm);
  const cVal = tryEvaluateNumeric(cNorm);

  if (sVal !== null && cVal !== null) {
    return Math.abs(sVal - cVal) < 1e-7;
  }

  // 4. Çoxsaylı variantlar (əgər müəllim bir neçə doğru cavab yazıbsa: "5; 5.0; 10/2" və ya "x=2; 2")
  if (cRaw.includes(';') || cRaw.includes('|') || cRaw.includes(' və ya ')) {
    const alternatives = cRaw.split(/;|\||\bvə ya\b/i).map(a => a.trim()).filter(Boolean);
    for (const alt of alternatives) {
      if (compareMathAnswers(sRaw, alt)) return true;
    }
  }

  // 5. Boşluqsuz və simvolsuz sadə yoxlama
  const sStrip = sRaw.replace(/\s+/g, '').replace(/,/g, '.').toLowerCase();
  const cStrip = cRaw.replace(/\s+/g, '').replace(/,/g, '.').toLowerCase();
  if (sStrip === cStrip) return true;

  return false;
}
