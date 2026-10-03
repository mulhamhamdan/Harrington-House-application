import elementaryData from '../../public/elementary_entry_test_questions.json';
import preIntData from '../../public/nef_preintermediate_entry_test.json';
import intData from '../../public/intermedate_entry_test_Questions.json';
import upperIntData from '../../public/upper_intermediate_entry_test_questions.json';

// Helper to generate sample fallback pools for levels pending JSON input (A1, C2)
const createSamplePool = (level, levelName) => {
  const samples = [];
  for (let i = 1; i <= 50; i++) {
    const isGrammar = i <= 25;
    samples.push({
      id: `${level.toLowerCase()}_q${i}`,
      section: isGrammar ? 'Grammar' : 'Vocabulary',
      cleanText: `[Level ${level} ${isGrammar ? 'Grammar' : 'Vocabulary'} Q${i}/50] Select the option that best completes the sentence:`,
      questionText: `[Level ${level} ${isGrammar ? 'Grammar' : 'Vocabulary'} Q${i}/50] Select the option that best completes the sentence:`,
      instruction: isGrammar ? 'Select the correct grammatical form.' : 'Select the appropriate vocabulary word.',
      options: {
        A: `Option A for ${levelName} question ${i}`,
        B: `Option B for ${levelName} question ${i}`,
        C: `Option C for ${levelName} question ${i}`,
        D: `Option D for ${levelName} question ${i}`
      },
      correctAnswer: i % 2 === 0 ? 'A' : 'B'
    });
  }
  return samples;
};

const formatQuestions = (dataQuestions) => {
  return dataQuestions.map((q) => {
    // Strip raw prefixed text if present
    let rawText = q.question_text || '';
    if (q.subsection_description && rawText.includes(q.subsection_description)) {
      rawText = rawText.replace(q.subsection_description, '').trim();
    }
    // Remove leading brackets if any
    rawText = rawText.replace(/^\([^)]+\)\s*/, '').trim();

    return {
      id: q.id,
      section: q.section || 'Grammar',
      cleanText: rawText,
      questionText: rawText,
      instruction: q.subsection_description || '',
      options: q.options,
      correctAnswer: q.correct_answer,
      questionNumber: q.question_number
    };
  });
};

import { spanishPlacementQuestions } from './spanishPlacementQuestionBank';
import { germanPlacementQuestions } from './germanPlacementQuestionBank';
import { frenchPlacementQuestions } from './frenchPlacementQuestionBank';

export const defaultPlacementQuestionBank = {
  A1: createSamplePool('A1', 'Beginner'),
  A2: formatQuestions(elementaryData.questions),
  B1: formatQuestions(preIntData.questions),
  B2: formatQuestions(intData.questions),
  C1: formatQuestions(upperIntData.questions),
  C2: createSamplePool('C2', 'Mastery')
};

export const getQuestionsForSubject = (subject = 'english', level = 'A2') => {
  if (subject === 'spanish') return spanishPlacementQuestions;
  if (subject === 'german') return germanPlacementQuestions;
  if (subject === 'french') return frenchPlacementQuestions;
  return defaultPlacementQuestionBank[level] || defaultPlacementQuestionBank['A2'];
};

