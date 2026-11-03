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
  { min_score: 0,  max_score: 7,  cefr_level: 'A1',    description: 'Débutant, révision des bases nécessaire' },
  { min_score: 8,  max_score: 11, cefr_level: 'A2',    description: 'Élémentaire, lacunes et révision structurée recommandée' },
  { min_score: 12, max_score: 14, cefr_level: 'B1',    description: 'Seuil fonctionnel, consolidation recommandée' },
  { min_score: 15, max_score: 17, cefr_level: 'B2',    description: 'Indépendant, bonne maîtrise opérationnelle' },
  { min_score: 18, max_score: 20, cefr_level: 'C1-C2', description: 'Solide, apte à la rédaction professionnelle' }
];
