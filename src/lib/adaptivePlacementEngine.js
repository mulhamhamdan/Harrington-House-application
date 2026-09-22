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
 * Evaluates a completed test attempt (50 questions: 25 Grammar + 25 Vocabulary)
 * @param {string} currentLevel - e.g. 'A2'
 * @param {number} score - out of 50
 * @returns {object} { action: 'DEMOTE' | 'PROMOTE' | 'CONFIRMED', nextLevel, finalLevel, message }
 */
export function evaluatePlacementAttempt(currentLevel, score) {
  const currentIndex = CEFR_LEVELS.indexOf(currentLevel.toUpperCase());
  if (currentIndex === -1) {
    return { action: 'CONFIRMED', finalLevel: 'A1', message: 'Level initialized to A1.' };
  }

  // Rule 1: Score < 25 (out of 50) -> Demote to lower level if possible
  if (score < 25) {
    if (currentIndex > 0) {
      const lowerLevel = CEFR_LEVELS[currentIndex - 1];
      return {
        action: 'DEMOTE',
        nextLevel: lowerLevel,
        message: `Score ${score}/50 is below 25. System recommends taking Level ${lowerLevel} assessment to establish foundation.`
      };
    } else {
      return {
        action: 'CONFIRMED',
        finalLevel: 'A1',
        message: `Score ${score}/50. Placed at Foundation Level A1.`
      };
    }
  }

  // Rule 2: Score >= 45 (out of 50) -> Promote to higher level if possible
  if (score >= 45) {
    if (currentIndex < CEFR_LEVELS.length - 1) {
      const higherLevel = CEFR_LEVELS[currentIndex + 1];
      return {
        action: 'PROMOTE',
        nextLevel: higherLevel,
        message: `Outstanding score ${score}/50! System recommends challenging Level ${higherLevel} assessment.`
      };
    } else {
      return {
        action: 'CONFIRMED',
        finalLevel: 'C2',
        message: `Mastery score ${score}/50. Placed at Level C2!`
      };
    }
  }

  // Rule 3: Score 25 - 44 -> Level confirmed!
  return {
    action: 'CONFIRMED',
    finalLevel: currentLevel,
    message: `Score ${score}/50 confirmed. Student placed officially at Level ${currentLevel}.`
  };
}

/**
 * Generates unique verification certificate code e.g. HH-2026-8942
 */
export function generateCertificateCode() {
  const year = new Date().getFullYear();
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `HH-${year}-${randomNum}`;
}
