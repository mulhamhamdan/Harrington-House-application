import { defaultPlacementQuestionBank } from '../data/placementQuestionBank';

// CEFR Level Hierarchy
export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const LEVEL_LABELS = {
  A1: { title: 'A1 Beginner', desc: 'Basic Everyday Phrases & Elementary Foundations' },
  A2: { title: 'A2 Elementary', desc: 'Routine Communication & Simple Grammar/Vocabulary' },
  B1: { title: 'B1 Pre-Intermediate', desc: 'Everyday Conversation & Pre-Intermediate Structure' },
  B2: { title: 'B2 Intermediate', desc: 'Independent Fluency & Intermediate Level Skills' },
  C1: { title: 'C1 Upper-Intermediate / Advanced', desc: 'Complex Discussions & Academic Writing' },
  C2: { title: 'C2 Mastery', desc: 'Native-Like Command & Specialized Proficiency' }
};

/**
 * Harrington Placement Evaluation Policy:
 * Test level selected by Staff/Teacher/Receptionist (e.g. A2, B1, B2, C1).
 *
 * Evaluation Rules:
 * - Score 26 to 48: Placed at the CURRENT exam level.
 * - Score 25 or lower (<= 25): Placed ONE level LOWER than the exam level.
 * - Score 49 or 50 (>= 49): Placed ONE level HIGHER than the exam level.
 *
 * @param {string} currentLevel - Exam level selected by staff e.g. 'B1'
 * @param {number} score - out of 50
 * @returns {object} { action: 'CONFIRMED', finalLevel, message }
 */
export function evaluatePlacementAttempt(currentLevel, score) {
  const levelUpper = (currentLevel || 'A2').toUpperCase();
  const currentIndex = CEFR_LEVELS.indexOf(levelUpper);
  const validIndex = currentIndex >= 0 ? currentIndex : 1; // Default to A2 (index 1)

  let finalLevel = levelUpper;
  let message = '';

  if (score <= 25) {
    // 25 or less -> Placed at 1 level lower
    const lowerIndex = Math.max(0, validIndex - 1);
    finalLevel = CEFR_LEVELS[lowerIndex];
    message = `Score ${score}/50 (25 or less): Placed at Level ${finalLevel} (one level lower than ${levelUpper}).`;
  } else if (score >= 49) {
    // 49 or 50 -> Placed at 1 level higher
    const higherIndex = Math.min(CEFR_LEVELS.length - 1, validIndex + 1);
    finalLevel = CEFR_LEVELS[higherIndex];
    message = `Outstanding score ${score}/50 (49+): Placed at Level ${finalLevel} (one level higher than ${levelUpper}).`;
  } else {
    // 26 to 48 -> Placed at current exam level
    finalLevel = levelUpper;
    message = `Score ${score}/50 (between 26 and 48): Placed at Level ${finalLevel}.`;
  }

  return {
    action: 'CONFIRMED',
    finalLevel: finalLevel,
    message: message
  };
}

/**
 * Evaluates placement score for Spanish (out of 35) according to IELE Scoring Bands:
 * 0 - 12: A1-A2 (Beginner)
 * 13 - 24: B1-B2 (Intermediate)
 * 25 - 35: C1-C2 (Advanced/Proficient)
 */
export function evaluateSpanishPlacementAttempt(score) {
  let finalLevel = 'A2';
  let bandLabel = 'A1-A2';
  let message = '';

  if (score <= 12) {
    finalLevel = score <= 6 ? 'A1' : 'A2';
    bandLabel = 'A1-A2 (Principiante / Elementat)';
    message = `Puntuación: ${score}/35. Nivel asignado: ${finalLevel} (Banda A1-A2).`;
  } else if (score <= 24) {
    finalLevel = score <= 18 ? 'B1' : 'B2';
    bandLabel = 'B1-B2 (Intermedio / Independiente)';
    message = `Puntuación: ${score}/35. Nivel asignado: ${finalLevel} (Banda B1-B2).`;
  } else {
    finalLevel = score <= 30 ? 'C1' : 'C2';
    bandLabel = 'C1-C2 (Avanzado / Dominio Eficaz)';
    message = `Puntuación: ${score}/35. Nivel asignado: ${finalLevel} (Banda C1-C2).`;
  }

  return {
    action: 'CONFIRMED',
    finalLevel,
    bandLabel,
    message
  };
}

/**
 * Evaluates placement score for German (out of 50) per Harrington House Einstufungstest bands:
 * 45-50: C1/C2 | 35-44: B2 | 25-34: B1 | 15-24: A2 | 0-14: A1
 */
export function evaluateGermanPlacementAttempt(score) {
  let finalLevel = 'A1';
  let bandLabel = '';
  let message = '';

  if (score >= 45) {
    finalLevel = score >= 48 ? 'C2' : 'C1';
    bandLabel = 'C1/C2 (Fortgeschrittene Sprachkenntnisse)';
    message = `Ergebnis: ${score}/50. Einstufung: ${finalLevel} (Band C1/C2).`;
  } else if (score >= 35) {
    finalLevel = 'B2';
    bandLabel = 'B2 (Selbstständige Sprachverwendung)';
    message = `Ergebnis: ${score}/50. Einstufung: ${finalLevel} (Band B2).`;
  } else if (score >= 25) {
    finalLevel = 'B1';
    bandLabel = 'B1 (Fortgeschrittene Grundkenntnisse)';
    message = `Ergebnis: ${score}/50. Einstufung: ${finalLevel} (Band B1).`;
  } else if (score >= 15) {
    finalLevel = 'A2';
    bandLabel = 'A2 (Elementare Sprachverwendung)';
    message = `Ergebnis: ${score}/50. Einstufung: ${finalLevel} (Band A2).`;
  } else {
    finalLevel = 'A1';
    bandLabel = 'A1 (Anfänger)';
    message = `Ergebnis: ${score}/50. Einstufung: ${finalLevel} (Band A1).`;
  }

  return {
    action: 'CONFIRMED',
    finalLevel,
    bandLabel,
    message
  };
}

/**
 * Evaluates placement score for French (out of 20) per calibrated French Scoring Bands:
 * 0 - 7: A1 (Débutant - prevents lucky guesses from crossing into A2)
 * 8 - 11: A2 (Élémentaire)
 * 12 - 14: B1 (Intermédiaire / Seuil)
 * 15 - 17: B2 (Intermédiaire supérieur / Avancé opérationnel)
 * 18 - 20: C1-C2 (18: C1, 19-20: C2 - Maîtrise)
 */
export function evaluateFrenchPlacementAttempt(score) {
  let finalLevel = 'A1';
  let bandLabel = '';
  let message = '';

  if (score >= 18) {
    finalLevel = score >= 19 ? 'C2' : 'C1';
    bandLabel = 'C1-C2 (Solide, apte à la rédaction professionnelle)';
    message = `Résultat: ${score}/20. Niveau attribué: ${finalLevel} (Bande C1-C2).`;
  } else if (score >= 15) {
    finalLevel = 'B2';
    bandLabel = 'B2 (Indépendant, bonne maîtrise opérationnelle)';
    message = `Résultat: ${score}/20. Niveau attribué: ${finalLevel} (Bande B2).`;
  } else if (score >= 12) {
    finalLevel = 'B1';
    bandLabel = 'B1 (Seuil fonctionnel, consolidation recommandée)';
    message = `Résultat: ${score}/20. Niveau attribué: ${finalLevel} (Bande B1).`;
  } else if (score >= 8) {
    finalLevel = 'A2';
    bandLabel = 'A2 (Élémentaire, lacunes et révision structurée recommandée)';
    message = `Résultat: ${score}/20. Niveau attribué: ${finalLevel} (Bande A2).`;
  } else {
    finalLevel = 'A1';
    bandLabel = 'A1 (Débutant, révision des bases nécessaire)';
    message = `Résultat: ${score}/20. Niveau attribué: ${finalLevel} (Bande A1).`;
  }

  return {
    action: 'CONFIRMED',
    finalLevel,
    bandLabel,
    message
  };
}

export function evaluatePlacementAttemptBySubject(subject, currentLevel, score) {
  if (subject === 'spanish') {
    return evaluateSpanishPlacementAttempt(score);
  }
  if (subject === 'german') {
    return evaluateGermanPlacementAttempt(score);
  }
  if (subject === 'french') {
    return evaluateFrenchPlacementAttempt(score);
  }
  return evaluatePlacementAttempt(currentLevel, score);
}

/**
 * Generates unique verification certificate code e.g. HH-2026-8942
 */
export function generateCertificateCode() {
  const year = new Date().getFullYear();
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `HH-${year}-${randomNum}`;
}
