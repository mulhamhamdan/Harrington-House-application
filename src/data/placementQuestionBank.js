import elementaryData from '../../public/elementary_entry_test_questions.json';
import preIntData from '../../public/nef_preintermediate_entry_test.json';
import intData from '../../public/intermedate_entry_test_Questions.json';

// Helper to generate sample fallback pools for levels pending JSON input (A1, C1, C2)
const createSamplePool = (level, levelName) => {
  const samples = [];
  for (let i = 1; i <= 50; i++) {
    samples.push({
      id: `${level.toLowerCase()}_q${i}`,
      questionText: `[Level ${level} Assessment - Question ${i}/50] Select the grammatically correct option:`,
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

// Format Elementary (A2) Questions (50 Total: 25 Grammar + 25 Vocabulary)
const formattedA2Questions = elementaryData.questions.map((q) => {
  let displayQuestionText = q.question_text;
  if (q.subsection_description && !q.question_text.includes(q.subsection_description)) {
    displayQuestionText = `(${q.section}: ${q.subsection_description}) ${q.question_text}`;
  }
  return {
    id: q.id,
    questionText: displayQuestionText,
    options: q.options,
    correctAnswer: q.correct_answer,
    section: q.section,
    questionNumber: q.question_number
  };
});

// Format Pre-Intermediate (B1) Questions (50 Total: 25 Grammar + 25 Vocabulary)
const formattedB1Questions = preIntData.questions.map((q) => {
  let displayQuestionText = q.question_text;
  if (q.subsection_description && !q.question_text.includes(q.subsection_description)) {
    displayQuestionText = `(${q.section}) ${q.question_text}`;
  }
  return {
    id: q.id,
    questionText: displayQuestionText,
    options: q.options,
    correctAnswer: q.correct_answer,
    section: q.section,
    questionNumber: q.question_number
  };
});

// Format Intermediate (B2) Questions (50 Total: 25 Grammar + 25 Vocabulary)
const formattedB2Questions = intData.questions.map((q) => {
  let displayQuestionText = q.question_text;
  if (q.subsection_description && !q.question_text.includes(q.subsection_description)) {
    displayQuestionText = `(${q.section}) ${q.question_text}`;
  }
  return {
    id: q.id,
    questionText: displayQuestionText,
    options: q.options,
    correctAnswer: q.correct_answer,
    section: q.section,
    questionNumber: q.question_number
  };
});

export const defaultPlacementQuestionBank = {
  A1: createSamplePool('A1', 'Beginner'),
  A2: formattedA2Questions, // 50 Questions from elementary_entry_test_questions.json
  B1: formattedB1Questions, // 50 Questions from nef_preintermediate_entry_test.json
  B2: formattedB2Questions, // 50 Questions from intermedate_entry_test_Questions.json
  C1: createSamplePool('C1', 'Advanced'),
  C2: createSamplePool('C2', 'Mastery')
};
