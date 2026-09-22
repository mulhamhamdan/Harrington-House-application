import fs from 'fs';
import path from 'path';
import { createClient } from '@insforge/sdk';

const insforgeUrl = process.env.VITE_INSFORGE_URL || 'https://67zrw32e.eu-central.insforge.app';
const insforgeKey = process.env.VITE_INSFORGE_API_KEY || 'ik_32eb4cc6e9e9870471e8a0f655468b7f';

const insforgeClient = createClient({ baseUrl: insforgeUrl, anonKey: insforgeKey });

const rawA2 = fs.readFileSync(path.resolve('./public/elementary_entry_test_questions.json'), 'utf-8');
const parsedA2 = JSON.parse(rawA2);

const rawB1 = fs.readFileSync(path.resolve('./public/nef_preintermediate_entry_test.json'), 'utf-8');
const parsedB1 = JSON.parse(rawB1);

const rawB2 = fs.readFileSync(path.resolve('./public/intermedate_entry_test_Questions.json'), 'utf-8');
const parsedB2 = JSON.parse(rawB2);

async function seed() {
  console.log(`Seeding Level A2 (${parsedA2.questions.length} Qs), B1 (${parsedB1.questions.length} Qs), and B2 (${parsedB2.questions.length} Qs)...`);

  // Clear existing A2, B1, B2 questions to avoid duplicates
  await insforgeClient.database.from('placement_questions').delete().in('level', ['A2', 'B1', 'B2']);

  const prepareRows = (questions, level) => {
    return questions.map(q => {
      let text = q.question_text;
      if (q.subsection_description && !q.question_text.includes(q.subsection_description)) {
        text = `(${q.section}) ${q.question_text}`;
      }

      return {
        level,
        question_text: text,
        option_a: q.options.A || '',
        option_b: q.options.B || '',
        option_c: q.options.C || '',
        option_d: q.options.D || null,
        correct_option: q.correct_answer
      };
    });
  };

  const rowsA2 = prepareRows(parsedA2.questions, 'A2');
  const rowsB1 = prepareRows(parsedB1.questions, 'B1');
  const rowsB2 = prepareRows(parsedB2.questions, 'B2');

  const { error: errA2 } = await insforgeClient.database.from('placement_questions').insert(rowsA2);
  const { error: errB1 } = await insforgeClient.database.from('placement_questions').insert(rowsB1);
  const { error: errB2 } = await insforgeClient.database.from('placement_questions').insert(rowsB2);

  if (errA2 || errB1 || errB2) {
    console.error('Error seeding questions:', errA2 || errB1 || errB2);
  } else {
    console.log('Successfully seeded 150 questions (50 A2 + 50 B1 + 50 B2) into InsForge DB!');
  }
}

seed();
