import { insforge } from './src/lib/insforge.js';

async function test() {
  console.log('Invoking function...');
  const { data, error } = await insforge.functions.invoke('send-email', {
    body: { formType: 'Test Registration', data: { name: 'Test', email: 'test@example.com' } }
  });
  console.log('Result:', { data, error });
}

test();
