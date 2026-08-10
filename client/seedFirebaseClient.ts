import { initializeApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDbuE1zxQSgG23DoBtGmxCw0WcpCacNZYk",
  authDomain: "synergybridge-c5b9a.firebaseapp.com",
  projectId: "synergybridge-c5b9a",
  storageBucket: "synergybridge-c5b9a.firebasestorage.app",
  messagingSenderId: "418971566803",
  appId: "1:418971566803:web:1ad61f208fb21d84a58a26"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const users = [
  { email: 'admin@collab.com', password: 'password123' },
  { email: 'coordinator@university.edu', password: 'password123' },
  { email: 'partner@techcorp.com', password: 'password123' },
  { email: 'mentor@techcorp.com', password: 'password123' },
  { email: 'student@university.edu', password: 'password123' }
];

async function seed() {
  console.log('Seeding Firebase Client Auth...');
  for (const u of users) {
    try {
      await createUserWithEmailAndPassword(auth, u.email, u.password);
      console.log(`Successfully created Firebase login for: ${u.email}`);
    } catch (err: any) {
      if (err.code === 'auth/email-already-in-use') {
        console.log(`User ${u.email} already exists in Firebase.`);
      } else {
        console.error(`Failed to create ${u.email}:`, err.message);
      }
    }
  }
  console.log('Done!');
  process.exit(0);
}

seed();
