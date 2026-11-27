import { createClient } from './supabaseClient.js';

// Portal ERP client — isolated session for portal staff/students
export const portalClient = createClient({
  storageKey: 'harrington-portal-session',
});

export { createClient };
export default portalClient;
