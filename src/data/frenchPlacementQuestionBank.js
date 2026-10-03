import frenchTestData from '../../public/french_placement_test.json';

// Format French questions for PlacementQuizEngine
// All 20 questions are multiple-choice - no filtering needed
export const frenchPlacementQuestions = frenchTestData.questions.map((q) => ({
  id: q.id,
  questionNumber: q.question_number,
  section: q.section || 'Grammaire',
  cleanText: q.question_text,
  questionText: q.question_text,
  instruction: q.section || '',
  options: q.options,
  correctAnswer: q.correct_answer,
  explanation: q.explanation || '',
  passage: null,
  passageTitle: null
}));

export const frenchScoringBands = frenchTestData.test_meta.scoring_bands || [
  { min_score: 0,  max_score: 5,  cefr_level: 'A1',    description: 'Révision des bases nécessaire' },
  { min_score: 6,  max_score: 10, cefr_level: 'A2',    description: 'Lacunes importantes, révision structurée recommandée' },
  { min_score: 11, max_score: 15, cefr_level: 'B1-B2', description: 'Fonctionnel, avec des points précis à travailler' },
  { min_score: 16, max_score: 20, cefr_level: 'C1-C2', description: 'Solide, apte à la rédaction professionnelle' }
];
