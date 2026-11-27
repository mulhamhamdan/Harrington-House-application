import { createClient } from './supabaseClient.js';

export const insforge = createClient({
  storageKey: 'harrington-public-session',
});

export { createClient };
export default insforge;
