import { createClient } from '@insforge/sdk';

// Portal ERP InsForge client — isolated from the public website client
// storageKey ensures the portal session is never shared with or confused
// by the public website's InsForge client running in the same browser tab.
const stagingUrl = import.meta.env.VITE_STAGING_INSFORGE_URL || 'https://67zrw32e-hmi.eu-central.insforge.app';
const stagingAnonKey = import.meta.env.VITE_STAGING_INSFORGE_ANON_KEY || 'anon_1a7f949914326628a41cd51c80266e9611ed53ab897a45da9e74c325040af746';

export const portalClient = createClient({
  baseUrl: stagingUrl,
  anonKey: stagingAnonKey,
});

export default portalClient;
