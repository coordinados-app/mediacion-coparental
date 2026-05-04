import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { app, db } from "./firebase";
import { doc, updateDoc } from "firebase/firestore";

export async function inicializarNotificaciones(userId) {
  if (!("Notification" in window) || !("serviceWorker" in navigator)) return;

  const vapidKey = import.meta.env.VITE_FCM_VAPID_KEY;
  if (!vapidKey) return;

  try {
    const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
    const messaging = getMessaging(app);

    const permission = await Notification.requestPermission();
    if (permission !== "granted") return;

    const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: registration });
    if (token) {
      await updateDoc(doc(db, "usuarios", userId), { fcmToken: token });
    }

    // Notificaciones cuando la app está en primer plano
    onMessage(messaging, (payload) => {
      const { title, body } = payload.notification ?? {};
      new Notification(title ?? "COOPAR", {
        body: body ?? "Tenés un nuevo mensaje.",
        icon: "/favicon.svg",
      });
    });

  } catch (error) {
    console.error("Error inicializando notificaciones:", error);
  }
}
