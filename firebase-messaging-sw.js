// Scripts for Firebase products are imported on demand
// This gives you faster page loads and reduces data usage.
importScripts('https://www.gstatic.com/firebasejs/9.22.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.2/firebase-messaging-compat.js');

// Your web app's Firebase configuration
// This needs to be here for the service worker to initialize correctly
const firebaseConfig = {
  apiKey: "AIzaSyBkpXQTYamQK-xUc9c1JFlaEim0rrcpUj8",
  authDomain: "taskflow-747ab.firebaseapp.com",
  projectId: "taskflow-747ab",
  storageBucket: "taskflow-747ab.firebasestorage.app",
  messagingSenderId: "793666381277",
  appId: "1:793666381277:web:edfd81ca7914aca47bc234",
  measurementId: "G-JHKDBS9TVG"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Retrieve an instance of Firebase Messaging so that it can handle background
// messages.
const messaging = firebase.messaging();

// If you want to force the service worker to activate immediately, you can add this.
self.addEventListener('install', (event) => {
  console.log('[firebase-messaging-sw.js] Installing service worker...');
  self.skipWaiting();
});

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/favicon.ico'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
