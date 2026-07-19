import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

/**
 * Firebase Admin como singleton (solo servidor). Devuelve `null` si faltan
 * credenciales, para que /api/lead degrade con gracia en desarrollo en vez de
 * romper. Nunca se expone al cliente (ver firestore.rules).
 */

let cached: Firestore | null = null;

export function getDb(): Firestore | null {
  if (cached) return cached;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  // La private key viene con \n escapados en la env var.
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    return null; // no configurado
  }

  if (!getApps().length) {
    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
    });
  }

  cached = getFirestore();
  return cached;
}
