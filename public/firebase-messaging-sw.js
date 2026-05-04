importScripts("https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyAoqDTgf5BUuLTf1oz81Z-d5dxFzOH2-ps",
  authDomain: "mediacion-coparental.firebaseapp.com",
  projectId: "mediacion-coparental",
  storageBucket: "mediacion-coparental.firebasestorage.app",
  messagingSenderId: "484737560059",
  appId: "1:484737560059:web:72545da78027a26fceef5e",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const { title, body } = payload.notification ?? {};
  self.registration.showNotification(title ?? "COOPAR", {
    body: body ?? "Tenés un nuevo mensaje.",
    icon: "/favicon.svg",
  });
});
