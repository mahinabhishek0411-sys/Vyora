import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const projectId = process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId;

if (!getApps().length && projectId && !projectId.startsWith('YOUR_')) {
  initializeApp({
    projectId: projectId,
  });
}

export const adminAuth = getApps().length ? getAuth() : null;

