import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import { app } from './firebase';

export type NotificationStatus =
  | 'default'
  | 'enabled'
  | 'denied'
  | 'unsupported';

export type PushTokenResult = 'unsupported' | 'denied' | string;

export function isIosNotStandalone(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  const ua = navigator.userAgent;
  const isIosDevice =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  if (!isIosDevice) {
    return false;
  }

  const standaloneMedia = window.matchMedia('(display-mode: standalone)').matches;
  const standaloneNav =
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  return !(standaloneMedia || standaloneNav);
}

export function getNotificationStatus(): NotificationStatus {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    !('serviceWorker' in navigator)
  ) {
    return 'unsupported';
  }

  if (Notification.permission === 'granted') {
    return 'enabled';
  }
  if (Notification.permission === 'denied') {
    return 'denied';
  }
  return 'default';
}

export async function requestPushToken(): Promise<PushTokenResult> {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    !('serviceWorker' in navigator)
  ) {
    return 'unsupported';
  }

  const supported = await isSupported();
  if (!supported) {
    return 'unsupported';
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return 'denied';
  }

  const registration = await navigator.serviceWorker.ready;
  const messaging = getMessaging(app);
  const token = await getToken(messaging, {
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  });

  if (!token) {
    return 'denied';
  }

  return token;
}
