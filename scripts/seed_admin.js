import { createClient } from '@insforge/sdk';

const stagingUrl = 'https://67zrw32e-hmi.eu-central.insforge.app';
const stagingAnonKey = 'anon_1a7f949914326628a41cd51c80266e9611ed53ab897a45da9e74c325040af746';

const client = createClient({
  baseUrl: stagingUrl,
  anonKey: stagingAnonKey,
});

async function main() {
  const email = 'admin@harrington.org';
  const password = 'AdminPassword123!';
  const fullName = 'مدير النظام الرئيسي';

  console.log(`Creating test admin account: ${email}...`);

  // 1. Sign up user via InsForge Auth
  const { data: authData, error: authError } = await client.auth.signUp({
    email,
    password,
    name: fullName,
  });

  if (authError && !authError.message?.includes('already exists')) {
    console.error('Auth signup error:', authError);
  }

  // Retrieve user ID if logged in or signed up
  let userId = authData?.user?.id;

  if (!userId) {
    // Try signing in if user already exists
    const { data: loginData, error: loginErr } = await client.auth.signInWithPassword({ email, password });
    if (loginErr) {
      console.error('Login error:', loginErr);
      process.exit(1);
    }
    userId = loginData.user.id;
  }

  console.log(`Auth user ready! User ID: ${userId}`);

  // 2. Insert or update user_profiles row with 'admin' role
  const { data: profileData, error: profileErr } = await client.database
    .from('user_profiles')
    .upsert(
      [
        {
          auth_user_id: userId,
          email: email,
          full_name: fullName,
          role: 'admin',
          is_active: true,
        }
      ],
      { onConflict: 'auth_user_id' }
    );

  if (profileErr) {
    console.error('Profile creation error:', profileErr);
  } else {
    console.log('✅ Admin profile created/updated successfully in user_profiles!');
    console.log('\n--- CREDENTIALS ---');
    console.log(`Email:    ${email}`);
    console.log(`Password: ${password}`);
    console.log(`Role:     admin`);
    console.log('-------------------\n');
  }
}

main();
