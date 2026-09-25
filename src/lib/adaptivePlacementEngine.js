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
 * Evaluates a completed level test attempt (50 questions)
 * @param {string} currentLevel - The level test taken e.g. 'A2', 'B1', 'B2'
 * @param {number} score - out of 50
 * @returns {object} { action: 'PROMOTE' | 'DEMOTE' | 'CONFIRMED', nextLevel, finalLevel, message }
 */
export function evaluatePlacementAttempt(currentLevel, score) {
  const levelUpper = (currentLevel || 'A2').toUpperCase();
  const currentIndex = CEFR_LEVELS.indexOf(levelUpper);
  const validIndex = currentIndex >= 0 ? currentIndex : 1; // default A2

  // 1. High Performance (Score >= 45 / 50) -> PROMOTE if higher test available
  if (score >= 45) {
    if (validIndex < CEFR_LEVELS.length - 1) {
      const candidateNextLevel = CEFR_LEVELS[validIndex + 1];
      // Check if question bank has questions for candidateNextLevel
      const hasQuestions = defaultPlacementQuestionBank[candidateNextLevel] && defaultPlacementQuestionBank[candidateNextLevel].length > 0;

      if (hasQuestions) {
        return {
          action: 'PROMOTE',
          nextLevel: candidateNextLevel,
          message: `Outstanding score ${score}/50! Promoted to challenge Level ${candidateNextLevel} assessment.`
        };
      } else {
        // If question pool is missing (e.g. C1), confirm final placed level directly
        return {
          action: 'CONFIRMED',
          finalLevel: candidateNextLevel,
          message: `Outstanding score ${score}/50! Candidate officially placed at Level ${candidateNextLevel}.`
        };
      }
    } else {
      return {
        action: 'CONFIRMED',
        finalLevel: 'C2',
        message: `Mastery score ${score}/50! Candidate officially placed at Level C2.`
      };
    }
  }

  // 2. Low Performance (Score < 25 / 50) -> DEMOTE if lower test available
  if (score < 25) {
    if (validIndex > 1) { // Lowest test available is A2 (index 1)
      const candidateLowerLevel = CEFR_LEVELS[validIndex - 1];
      const hasQuestions = defaultPlacementQuestionBank[candidateLowerLevel] && defaultPlacementQuestionBank[candidateLowerLevel].length > 0;

      if (hasQuestions) {
        return {
          action: 'DEMOTE',
          nextLevel: candidateLowerLevel,
          message: `Score ${score}/50 is below 25. Shifting to Level ${candidateLowerLevel} test to assess foundation.`
        };
      } else {
        return {
          action: 'CONFIRMED',
          finalLevel: candidateLowerLevel,
          message: `Score ${score}/50. Candidate officially placed at Level ${candidateLowerLevel}.`
        };
      }
    } else {
      // If score < 25 on A2 test, placed at A1
      return {
        action: 'CONFIRMED',
        finalLevel: 'A1',
        message: `Score ${score}/50 on A2 test. Candidate placed at Foundation Level A1.`
      };
    }
  }

  // 3. Solid Confirmation (Score 25 to 44 / 50) -> CONFIRM current level
  return {
    action: 'CONFIRMED',
    finalLevel: levelUpper,
    message: `Score ${score}/50 confirmed. Candidate officially placed at Level ${levelUpper}.`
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
