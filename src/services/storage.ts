import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import type {
  BookmarkRecord,
  DescriptiveRecord,
  MockExamResult,
  NoteRecord,
  StudyTask,
  TopicProgressRecord,
  UserProfile,
} from '../types.ts';

function sanitizeDocId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120) || 'item-1';
}

export async function loadOrCreateUserProfile(
  uid: string,
  displayName: string,
  email: string
): Promise<UserProfile> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid,
        displayName: String(data.displayName || displayName),
        email: String(data.email || email),
        prepDays: Number(data.prepDays || 90),
        dailyHours: Number(data.dailyHours || 4),
        targetExam: (data.targetExam as UserProfile['targetExam']) || 'BOTH',
      };
    }
    const profile: UserProfile = {
      uid,
      displayName: displayName.slice(0, 120) || 'વિદ્યાર્થી',
      email: email.slice(0, 200),
      prepDays: 90,
      dailyHours: 4,
      targetExam: 'BOTH',
    };
    await setDoc(ref, {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profile;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateUserProfileConfig(
  uid: string,
  updates: Pick<UserProfile, 'prepDays' | 'dailyHours' | 'targetExam' | 'displayName'>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: updates.displayName.slice(0, 120),
      prepDays: Math.min(730, Math.max(7, Math.round(updates.prepDays))),
      dailyHours: Math.min(16, Math.max(0.5, Number(updates.dailyHours))),
      targetExam: updates.targetExam,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchAllUserData(uid: string) {
  const bookmarks: BookmarkRecord[] = [];
  const notes: NoteRecord[] = [];
  const progressMap: Record<string, TopicProgressRecord> = {};
  const mockExams: MockExamResult[] = [];
  const descriptiveAnswers: DescriptiveRecord[] = [];
  const studyTasks: StudyTask[] = [];

  try {
    const [bmSnap, noteSnap, progSnap, mockSnap, descSnap, planSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'bookmarks'), where('userId', '==', uid), limit(100))),
      getDocs(query(collection(db, 'users', uid, 'notes'), where('userId', '==', uid), limit(100))),
      getDocs(query(collection(db, 'users', uid, 'topicProgress'), where('userId', '==', uid), limit(250))),
      getDocs(query(collection(db, 'users', uid, 'mockExams'), where('userId', '==', uid), limit(50))),
      getDocs(query(collection(db, 'users', uid, 'descriptiveAnswers'), where('userId', '==', uid), limit(50))),
      getDocs(query(collection(db, 'users', uid, 'studyPlans'), where('userId', '==', uid), limit(100))),
    ]);

    bmSnap.forEach((d) => {
      const data = d.data();
      bookmarks.push({
        id: d.id,
        topicId: String(data.topicId),
        title: String(data.title),
        sectionTitle: String(data.sectionTitle),
      });
    });

    noteSnap.forEach((d) => {
      const data = d.data();
      notes.push({
        id: d.id,
        topicId: String(data.topicId),
        title: String(data.title),
        content: String(data.content),
        sourceType: data.sourceType,
      });
    });

    progSnap.forEach((d) => {
      const data = d.data();
      progressMap[d.id] = {
        topicId: String(data.topicId),
        sectionId: String(data.sectionId),
        lessonsRead: Number(data.lessonsRead || 0),
        mcqsAttempted: Number(data.mcqsAttempted || 0),
        mcqsCorrect: Number(data.mcqsCorrect || 0),
        accuracyPercent: Number(data.accuracyPercent || 0),
        comprehensionScore: Number(data.comprehensionScore || 0),
        revisionCount: Number(data.revisionCount || 0),
        studyMinutes: Number(data.studyMinutes || 0),
      };
    });

    mockSnap.forEach((d) => {
      const data = d.data();
      mockExams.push({
        id: d.id,
        examStage: data.examStage,
        title: String(data.title),
        totalMarks: Number(data.totalMarks),
        obtainedMarks: Number(data.obtainedMarks),
        totalQuestions: Number(data.totalQuestions),
        attemptedQuestions: Number(data.attemptedQuestions),
        durationMinutes: Number(data.durationMinutes),
        negativeMarking: Number(data.negativeMarking),
        createdAtIso: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      });
    });

    descSnap.forEach((d) => {
      const data = d.data();
      descriptiveAnswers.push({
        id: d.id,
        paperType: data.paperType,
        formatName: String(data.formatName),
        prompt: String(data.prompt),
        answerText: String(data.answerText),
        wordCount: Number(data.wordCount),
        maxMarks: Number(data.maxMarks),
        estimatedScore: Number(data.estimatedScore),
        feedbackSummary: String(data.feedbackSummary),
        createdAtIso: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      });
    });

    planSnap.forEach((d) => {
      const data = d.data();
      studyTasks.push({
        id: d.id,
        topicId: String(data.topicId),
        title: String(data.title),
        dayNumber: Number(data.dayNumber),
        plannedMinutes: Number(data.plannedMinutes),
        status: data.status,
      });
    });

    return { bookmarks, notes, progressMap, mockExams, descriptiveAnswers, studyTasks };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}`);
  }
}

export async function saveBookmark(uid: string, topicId: string, title: string, sectionTitle: string) {
  const id = sanitizeDocId(topicId);
  const path = `users/${uid}/bookmarks/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'bookmarks', id), {
      userId: uid,
      topicId: id,
      title: title.slice(0, 300),
      sectionTitle: sectionTitle.slice(0, 200),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeBookmark(uid: string, topicId: string) {
  const id = sanitizeDocId(topicId);
  const path = `users/${uid}/bookmarks/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'bookmarks', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveStudyNote(
  uid: string,
  noteId: string,
  topicId: string,
  title: string,
  content: string,
  sourceType: NoteRecord['sourceType']
) {
  const safeId = sanitizeDocId(noteId);
  const safeTopic = sanitizeDocId(topicId);
  const path = `users/${uid}/notes/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'notes', safeId), {
      userId: uid,
      topicId: safeTopic,
      title: title.slice(0, 300),
      content: content.slice(0, 25000),
      sourceType,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function upsertTopicProgress(uid: string, record: TopicProgressRecord) {
  const safeTopic = sanitizeDocId(record.topicId);
  const safeSection = sanitizeDocId(record.sectionId);
  const path = `users/${uid}/topicProgress/${safeTopic}`;
  const attempted = Math.max(0, Math.min(10000, Math.round(record.mcqsAttempted)));
  const correct = Math.max(0, Math.min(attempted, Math.round(record.mcqsCorrect)));
  const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : Math.max(0, Math.min(100, Math.round(record.accuracyPercent)));

  try {
    const ref = doc(db, 'users', uid, 'topicProgress', safeTopic);
    const payload = {
      userId: uid,
      topicId: safeTopic,
      sectionId: safeSection,
      lessonsRead: Math.min(100, Math.max(0, Math.round(record.lessonsRead))),
      mcqsAttempted: attempted,
      mcqsCorrect: correct,
      accuracyPercent: accuracy,
      comprehensionScore: Math.min(100, Math.max(0, Math.round(record.comprehensionScore))),
      revisionCount: Math.min(1000, Math.max(0, Math.round(record.revisionCount))),
      studyMinutes: Math.min(50000, Math.max(0, Math.round(record.studyMinutes))),
      updatedAt: serverTimestamp(),
    };
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        lessonsRead: payload.lessonsRead,
        mcqsAttempted: payload.mcqsAttempted,
        mcqsCorrect: payload.mcqsCorrect,
        accuracyPercent: payload.accuracyPercent,
        comprehensionScore: payload.comprehensionScore,
        revisionCount: payload.revisionCount,
        studyMinutes: payload.studyMinutes,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, payload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveMcqAttempt(
  uid: string,
  topicId: string,
  sectionId: string,
  totalQuestions: number,
  correctCount: number
) {
  const id = sanitizeDocId(`mcq-${topicId}-${Date.now()}`);
  const path = `users/${uid}/mcqAttempts/${id}`;
  const total = Math.max(1, Math.min(200, Math.round(totalQuestions)));
  const correct = Math.max(0, Math.min(total, Math.round(correctCount)));
  try {
    await setDoc(doc(db, 'users', uid, 'mcqAttempts', id), {
      userId: uid,
      topicId: sanitizeDocId(topicId),
      sectionId: sanitizeDocId(sectionId),
      totalQuestions: total,
      correctCount: correct,
      accuracyPercent: Math.round((correct / total) * 100),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveMockExamRecord(uid: string, record: Omit<MockExamResult, 'createdAtIso'>) {
  const id = sanitizeDocId(record.id || `mock-${Date.now()}`);
  const path = `users/${uid}/mockExams/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'mockExams', id), {
      userId: uid,
      examStage: record.examStage,
      title: record.title.slice(0, 200),
      totalMarks: record.totalMarks,
      obtainedMarks: Math.min(record.totalMarks, Math.max(-200, record.obtainedMarks)),
      totalQuestions: Math.max(1, Math.round(record.totalQuestions)),
      attemptedQuestions: Math.max(0, Math.min(Math.round(record.totalQuestions), Math.round(record.attemptedQuestions))),
      durationMinutes: Math.max(1, Math.min(360, Math.round(record.durationMinutes))),
      negativeMarking: Math.max(0, Math.min(1, record.negativeMarking)),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveDescriptiveAnswerRecord(
  uid: string,
  record: Omit<DescriptiveRecord, 'createdAtIso'>
) {
  const id = sanitizeDocId(record.id || `desc-${Date.now()}`);
  const path = `users/${uid}/descriptiveAnswers/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'descriptiveAnswers', id), {
      userId: uid,
      paperType: record.paperType,
      formatName: record.formatName.slice(0, 120),
      prompt: record.prompt.slice(0, 2000),
      answerText: record.answerText.slice(0, 15000),
      wordCount: Math.max(1, Math.min(5000, Math.round(record.wordCount))),
      maxMarks: Math.max(1, Math.min(100, record.maxMarks)),
      estimatedScore: Math.max(0, Math.min(record.maxMarks, record.estimatedScore)),
      feedbackSummary: record.feedbackSummary.slice(0, 5000) || 'મૂલ્યાંકન પૂર્ણ.',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveStudyTask(uid: string, task: StudyTask) {
  const id = sanitizeDocId(task.id);
  const path = `users/${uid}/studyPlans/${id}`;
  try {
    const ref = doc(db, 'users', uid, 'studyPlans', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        title: task.title.slice(0, 250),
        dayNumber: Math.max(1, Math.min(730, Math.round(task.dayNumber))),
        plannedMinutes: Math.max(15, Math.min(720, Math.round(task.plannedMinutes))),
        status: task.status,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId: uid,
        topicId: sanitizeDocId(task.topicId),
        title: task.title.slice(0, 250),
        dayNumber: Math.max(1, Math.min(730, Math.round(task.dayNumber))),
        plannedMinutes: Math.max(15, Math.min(720, Math.round(task.plannedMinutes))),
        status: task.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteStudyTask(uid: string, taskId: string) {
  const id = sanitizeDocId(taskId);
  try {
    await deleteDoc(doc(db, 'users', uid, 'studyPlans', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/studyPlans/${id}`);
  }
}
