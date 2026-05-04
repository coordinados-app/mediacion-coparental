import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

const firebaseConfig = {
    apiKey: "AIzaSyAoqDTgf5BUuLTf1oz81Z-d5dxFzOH2-ps",
    authDomain: "mediacion-coparental.firebaseapp.com",
    projectId: "mediacion-coparental",
    storageBucket: "mediacion-coparental.firebasestorage.app",
    messagingSenderId: "484737560059",
    appId: "1:484737560059:web:72545da78027a26fceef5e"
};

export const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app, "southamerica-east1");