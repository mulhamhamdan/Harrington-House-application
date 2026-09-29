import spanishTestData from '../../public/spanish_placement_test.json';

// Extract passage text map
const passageMap = {};
if (spanishTestData.passages) {
  spanishTestData.passages.forEach(p => {
    passageMap[p.id] = p;
  });
}

// Format Spanish Questions for PlacementQuizEngine
// Exclude open_ended (writing task) — unscored, requires manual teacher review
export const spanishPlacementQuestions = spanishTestData.questions
  .filter(q => q.question_type !== 'open_ended' && q.options && q.correct_answer)
  .map((q) => {
  const passage = q.passage_id ? passageMap[q.passage_id] : null;

  return {
    id: q.id,
    questionNumber: q.question_number,
    section: q.section || 'Vocabulario y estructura',
    cleanText: q.question_text,
    questionText: q.question_text,
    instruction: q.section_en || q.section || '',
    options: q.options,
    correctAnswer: q.correct_answer,
    passage: passage ? passage.text : null,
    passageTitle: passage ? passage.title : null
  };
});

export const spanishScoringBands = spanishTestData.test_meta.scoring_bands || [
  { min_score: 0, max_score: 12, cefr_level: 'A1-A2', course_level: 'Beginner' },
  { min_score: 13, max_score: 24, cefr_level: 'B1-B2', course_level: 'Intermediate' },
  { min_score: 25, max_score: 35, cefr_level: 'C1-C2', course_level: 'Advanced/Proficient' }
];
