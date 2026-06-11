import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCeDV75-RnhRczNShdQ5bdaAsGwiqvw49w",
  authDomain: "virtual-tour-c2ea2.firebaseapp.com",
  projectId: "virtual-tour-c2ea2",
  storageBucket: "virtual-tour-c2ea2.firebasestorage.app",
  messagingSenderId: "263613129183",
  appId: "1:263613129183:web:c32a267c3bb9d785ae646a",
  measurementId: "G-JV2H166EPH"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
export const db = getFirestore(app);