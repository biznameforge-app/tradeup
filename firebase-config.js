// קובץ החיבור הרשמי של TradeUp לכספת הענן של גוגל!
const firebaseConfig = {
    apiKey: "AIzaSyAs_TradeUp_Fake_Key_For_Now",
    authDomain: "https://firebaseapp.com",
    databaseURL: "https://firebaseio.com",
    projectId: "tradeup-agency",
    storageBucket: "https://appspot.com",
    messagingSenderId: "1234567890",
    appId: "1:1234567890:web:abcdef123456"
};

// התנעת המערכת בענן
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const database = firebase.database();
