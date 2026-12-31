// Firebase SDK

const firebaseConfig = {

    apiKey: "AIzaSyAlBjmY7YitgMxhcuxkaYojfIoYIc-N0N4",

    authDomain: "tradeup-db868.firebaseapp.com",

    projectId: "tradeup-db868",

    storageBucket: "tradeup-db868.firebasestorage.app",

    messagingSenderId: "814529141114",

    appId: "1:814529141114:web:aa98da5359aaa74ecb5ec3"

};

// Initialize Firebase

if (!firebase.apps.length) {

    firebase.initializeApp(firebaseConfig);

}

// Firebase services

const auth = firebase.auth();

const db = firebase.firestore();
const storage = firebase.storage();