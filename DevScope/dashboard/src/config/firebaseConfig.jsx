import firebase from "firebase/compat/app";
import "firebase/compat/auth";
import "firebase/compat/firestore";
import "firebase/compat/storage";

const fire = firebase.initializeApp({
  apiKey: "AIzaSyCwvVDv8bX85zi4O4_nhhrQelNsqqekvl4",
  authDomain: "devmonitor-e5845.firebaseapp.com",
  projectId: "devmonitor-e5845",
  storageBucket: "devmonitor-e5845.firebasestorage.app",
  messagingSenderId: "898784506480",
  appId: "1:898784506480:web:992cfbcd3275492708bab5",
});

export const auth = fire.auth();
export const db = firebase.firestore();
export const storage = firebase.storage();
export default fire;
