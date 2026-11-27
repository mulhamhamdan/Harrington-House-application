import { createClient as createSupabaseClient } from '@supabase/supabase-js';

// ─── Supabase Cold-Start Wake-Up ────────────────────────────────────────────
// Supabase free-tier projects pause after inactivity. This silent ping fires
// once per page load to warm the project up BEFORE the user clicks anything,
// preventing "TypeError: Failed to fetch" on the very first real operation.
let _wakeUpDone = false;
export function wakeUpSupabase(url, anonKey) {
  if (_wakeUpDone) return;
  _wakeUpDone = true;
  // Fire-and-forget: a lightweight HEAD request to PostgREST
  fetch(`${url}/rest/v1/course_groups?select=id&limit=1`, {
    method: 'GET',
    headers: { apikey: anonKey, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined,
  }).catch(() => {
    // Silent – this is just a warm-up ping; failures are intentionally ignored
  });
}

// Supabase project credentials for Harrington House
export const SUPABASE_URL = 
  import.meta.env.VITE_SUPABASE_URL || 
  import.meta.env.VITE_STAGING_INSFORGE_URL || 
  'https://xwnaufaoxjfbgdxaleok.supabase.co';

export const SUPABASE_ANON_KEY = 
  import.meta.env.VITE_SUPABASE_ANON_KEY || 
  import.meta.env.VITE_STAGING_INSFORGE_ANON_KEY || 
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh3bmF1ZmFveGpmYmdkeGFsZW9rIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU1MTk5MzcsImV4cCI6MjExMTA5NTkzN30.GW0KqpEUlent9JO4o6R5Csxy-Er4ixxUzqyua3kgKbg';

/**
 * Creates an InsForge-compatible adapter around a Supabase client instance.
 * Exposes the exact same interface: .database.from(...), .auth..., .storage...
 */
export function createSupabaseAdapter(supabase) {
  return {
    supabase,

    // Direct methods for both supabase.from(...) and insforge.database.from(...)
    from(tableName) {
      return supabase.from(tableName);
    },
    rpc(fnName, args) {
      return supabase.rpc(fnName, args);
    },

    // Database Layer (matches insforge.database.from(...) and insforge.database.rpc(...))
    database: {
      from(tableName) {
        return supabase.from(tableName);
      },
      rpc(fnName, args) {
        return supabase.rpc(fnName, args);
      },
    },

    // Authentication Layer
    auth: {
      async getCurrentUser() {
        try {
          const { data: { session }, error: sessionErr } = await supabase.auth.getSession();
          if (sessionErr || !session?.user) {
            return { data: null, error: sessionErr };
          }
          return {
            data: {
              user: session.user,
              accessToken: session.access_token,
              session,
            },
            error: null,
          };
        } catch (e) {
          return { data: null, error: e };
        }
      },

      async signInWithPassword({ email, password }) {
        try {
          const { data, error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) return { data: null, error };
          return {
            data: {
              user: data.user,
              session: data.session,
              accessToken: data.session?.access_token,
            },
            error: null,
          };
        } catch (e) {
          return { data: null, error: e };
        }
      },

      async signOut() {
        try {
          return await supabase.auth.signOut();
        } catch (e) {
          return { error: e };
        }
      },

      async sendResetPasswordEmail({ email }) {
        return await supabase.auth.resetPasswordForEmail(email);
      },

      async resetPasswordForEmail(email) {
        return await supabase.auth.resetPasswordForEmail(email);
      },

      async updateUser(attributes) {
        return await supabase.auth.updateUser(attributes);
      },

      onAuthStateChange(callback) {
        return supabase.auth.onAuthStateChange(callback);
      },
    },

    // Storage Layer (matches insforge.storage.from(bucket).upload(...))
    storage: {
      from(bucketId) {
        const bucketRef = supabase.storage.from(bucketId);
        return {
          ...bucketRef,
          async upload(path, file, options = { upsert: true }) {
            try {
              const { data, error } = await bucketRef.upload(path, file, options);
              if (error) return { data: null, error };

              const { data: pubData } = bucketRef.getPublicUrl(path);
              const publicUrl = pubData?.publicUrl || '';

              return {
                data: {
                  ...data,
                  key: path,
                  url: publicUrl,
                },
                error: null,
              };
            } catch (err) {
              return { data: null, error: err };
            }
          },

          getPublicUrl(path) {
            const res = bucketRef.getPublicUrl(path);
            return {
              data: {
                publicUrl: res.data?.publicUrl,
                url: res.data?.publicUrl,
              },
              error: null,
            };
          },

          download(path) {
            return bucketRef.download(path);
          },

          remove(paths) {
            return bucketRef.remove(paths);
          },

          list(path, options) {
            return bucketRef.list(path, options);
          },
        };
      },
    },

    // Functions Layer
    functions: {
      async invoke(fnName, options = {}) {
        return await supabase.functions.invoke(fnName, options);
      },
    },

    // Realtime Layer
    realtime: {
      subscribe(topic) {
        try {
          const ch = supabase.channel(topic);
          ch.subscribe();
          return ch;
        } catch (e) {
          console.warn('Realtime subscribe warning:', e);
          return null;
        }
      },
      on(eventName, callback) {
        // Safe stub for event listeners
      },
      publish(topic, eventName, payload) {
        try {
          const ch = supabase.channel(topic);
          ch.send({ type: 'broadcast', event: eventName, payload });
        } catch (e) {
          console.warn('Realtime publish warning:', e);
        }
      },
    },
  };
}

/**
 * Drop-in replacement for createClient({ baseUrl, anonKey, storageKey })
 */
export function createClient(config = {}) {
  const url = (config.baseUrl && !config.baseUrl.includes('insforge.app'))
    ? config.baseUrl
    : SUPABASE_URL;

  const key = (config.anonKey && !config.anonKey.startsWith('ik_') && !config.anonKey.startsWith('anon_'))
    ? config.anonKey
    : SUPABASE_ANON_KEY;

  const storageKey = config.storageKey || 'sb-auth-token';

  const supabase = createSupabaseClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      storageKey,
    },
  });

  return createSupabaseAdapter(supabase);
}
