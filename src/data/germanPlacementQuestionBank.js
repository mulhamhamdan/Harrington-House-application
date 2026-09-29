import germanTestData from '../../public/german_placement_test.json';

// Format German questions for PlacementQuizEngine
// All 50 questions are multiple-choice - no filtering needed
export const germanPlacementQuestions = germanTestData.questions.map((q) => ({
  id: q.id,
  questionNumber: q.question_number,
  section: q.section || 'Grammatik',
  cleanText: q.question_text,
  questionText: q.question_text,
  instruction: q.section_en || q.section || '',
  options: q.options,
  correctAnswer: q.correct_answer,
  passage: null,
  passageTitle: null
}));

export const germanScoringBands = germanTestData.test_meta.scoring_bands;
