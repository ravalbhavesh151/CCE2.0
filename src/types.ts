export type ExamStage = 'PRELIMS' | 'GROUP_A' | 'GROUP_B';

export type NavView =
  | 'dashboard'
  | 'syllabus'
  | 'topic'
  | 'mocks'
  | 'writing'
  | 'current-affairs'
  | 'planner'
  | 'knowledge-base';

export interface OfficialSource {
  id: string;
  name: string;
  labelGu: string;
  url: string;
  priority: 1 | 2 | 3 | 4 | 5;
  descriptionGu: string;
}

export interface TextbookMapping {
  ncertClass: string;
  ncertBook: string;
  ncertChapter: string;
  gcertStd: string;
  gcertBook: string;
  gcertChapter: string;
  pageNumber: string;
  sourceUrl: string;
  sourceVersion: string;
  verificationStatus: 'સત્તાવાર સ્ત્રોત લિંક' | 'ચકાસણી હેઠળ';
  supplementarySource?: string;
}

export interface SyllabusTopic {
  id: string;
  sectionId: string;
  sectionTitle: string;
  paperLabel: string;
  title: string;
  subtopics: string[];
  officialWeightage?: string;
  isSupportingPractice?: boolean;
  youtubeQuery: string;
  youtubeUrl: string;
  directVideoUrl?: string;
  textbook: TextbookMapping;
  learningObjectives: string[];
  prerequisites: string[];
}

export interface SyllabusSection {
  id: string;
  code: string;
  stage: ExamStage;
  paper: string;
  title: string;
  englishTitle: string;
  marksLabel?: string;
  durationLabel?: string;
  description: string;
  topics: SyllabusTopic[];
}

export interface MindMapNode {
  id: string;
  label: string;
  summary: string;
  children?: MindMapNode[];
}

export interface FeynmanLesson {
  summary: string;
  steps: Array<{
    stepNumber: number;
    title: string;
    content: string;
    keyTakeaway: string;
  }>;
  comparisonHeaders: string[];
  comparisonRows: Array<{
    aspect: string;
    pointA: string;
    pointB: string;
  }>;
  timeline: Array<{ period: string; event: string }>;
  glossary: Array<{ term: string; meaning: string }>;
}

export interface OnePageNote {
  headline: string;
  definitions: Array<{ term: string; def: string }>;
  keyPoints: string[];
  importantDates: Array<{ date: string; event: string }>;
  keyPersonalities: Array<{ name: string; role: string }>;
  formulasOrFrameworks: string[];
  examFacts: string[];
}

export interface McqQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty?: string;
  sourceNote?: string;
  subject?: string;
}

export interface ExaminerNotes {
  top10Facts: string[];
  confusedConcepts: Array<{ pair: string; difference: string }>;
  expectedQuestions: Array<{ question: string; marks: string; approach: string }>;
  importantDates: Array<{ date: string; detail: string }>;
  terminology: Array<{ term: string; explanation: string }>;
  commonMistakes: string[];
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  prepDays: number;
  dailyHours: number;
  targetExam: 'BOTH' | 'GROUP_A' | 'GROUP_B';
}

export interface TopicProgressRecord {
  topicId: string;
  sectionId: string;
  lessonsRead: number;
  mcqsAttempted: number;
  mcqsCorrect: number;
  accuracyPercent: number;
  comprehensionScore: number;
  revisionCount: number;
  studyMinutes: number;
  updatedAtIso?: string;
}

export interface BookmarkRecord {
  id: string;
  topicId: string;
  title: string;
  sectionTitle: string;
}

export interface NoteRecord {
  id: string;
  topicId: string;
  title: string;
  content: string;
  sourceType: 'PERSONAL' | 'AI_ONE_PAGE' | 'AI_FEYNMAN' | 'AI_EXAMINER';
  updatedAtIso?: string;
}

export interface MockExamResult {
  id: string;
  examStage: 'PRELIMS' | 'GROUP_A_P1' | 'GROUP_A_P2' | 'GROUP_A_P3' | 'GROUP_B';
  title: string;
  totalMarks: number;
  obtainedMarks: number;
  totalQuestions: number;
  attemptedQuestions: number;
  durationMinutes: number;
  negativeMarking: number;
  createdAtIso: string;
}

export interface DescriptiveRecord {
  id: string;
  paperType: 'GUJARATI_P1' | 'ENGLISH_P2' | 'GS_P3' | 'ETHICS_CASE';
  formatName: string;
  prompt: string;
  answerText: string;
  wordCount: number;
  maxMarks: number;
  estimatedScore: number;
  feedbackSummary: string;
  createdAtIso: string;
}

export interface StudyTask {
  id: string;
  topicId: string;
  title: string;
  dayNumber: number;
  plannedMinutes: number;
  status: 'PENDING' | 'COMPLETED' | 'RESCHEDULED';
}

export interface WritingFormat {
  id: string;
  paperType: 'GUJARATI_P1' | 'ENGLISH_P2' | 'GS_P3' | 'ETHICS_CASE';
  title: string;
  englishLabel: string;
  marks: number;
  wordLimit: string;
  defaultPrompt: string;
  formatGuide: string;
}
