import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDbuE1zxQSgG23DoBtGmxCw0WcpCacNZYk",
  authDomain: "synergybridge-c5b9a.firebaseapp.com",
  projectId: "synergybridge-c5b9a",
  storageBucket: "synergybridge-c5b9a.firebasestorage.app",
  messagingSenderId: "418971566803",
  appId: "1:418971566803:web:1ad61f208fb21d84a58a26"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
