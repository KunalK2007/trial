import { adminAuth } from './src/lib/firebaseAdmin';

const users = [
  { email: 'admin@collab.com', password: 'password123' },
  { email: 'coordinator@university.edu', password: 'password123' },
  { email: 'partner@techcorp.com', password: 'password123' },
  { email: 'mentor@techcorp.com', password: 'password123' },
  { email: 'student@university.edu', password: 'password123' }
];

async function seedFirebase() {
  console.log('Seeding Firebase Auth Users...');
  for (const u of users) {
    try {
      await adminAuth.getUserByEmail(u.email);
      console.log(`User ${u.email} already exists in Firebase.`);
      // Optionally update password if needed
      // await adminAuth.updateUser(user.uid, { password: u.password });
    } catch (error: any) {
      if (error.code === 'auth/user-not-found') {
        const newUser = await adminAuth.createUser({
          email: u.email,
          password: u.password,
          emailVerified: true
        });
        console.log(`Created user ${u.email} with UID ${newUser.uid}`);
      } else {
        console.error(`Error with ${u.email}:`, error);
      }
    }
  }
  console.log('Firebase seeding complete!');
}

seedFirebase().then(() => process.exit(0)).catch(console.error);
