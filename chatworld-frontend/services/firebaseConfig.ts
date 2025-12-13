// firebaseConfig.ts
import { initializeApp } from 'firebase/app';
import { getStorage } from 'firebase/storage';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database'; // Ajout pour Realtime Database

const firebaseConfig = {
   apiKey: "AIzaSyCBRDcA4Tdzj2TPrHFLRDaAHH0eLLsfzXw",
  authDomain: "mediasocial-44a69.firebaseapp.com",
  databaseURL: "https://mediasocial-44a69-default-rtdb.firebaseio.com/", // URL Realtime Database (région US par défaut)
  projectId: "mediasocial-44a69",
  storageBucket: "mediasocial-44a69.firebasestorage.app",
  messagingSenderId: "716901610503",
  appId: "1:716901610503:web:724fac87ec0657825226a2",
  measurementId: "G-DGSW2CQCF3"

};

const app = initializeApp(firebaseConfig);
const storage = getStorage(app);
const db = getFirestore(app);
const database = getDatabase(app); // Instance Realtime Database

export { storage, db, database, app }; // Export de l'app et database