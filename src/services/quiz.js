import apiClient from './apiClient';

function normalizeQuestions(questions = []) {
  return questions.map((question, index) => ({
    id: question.id ?? index + 1,
    question: question.question ?? question.question_text ?? question.text ?? '',
    text: question.text ?? question.question ?? question.question_text ?? '',
    explanation: question.explanation ?? '',
    options: (question.options ?? []).map((option) => ({
      id: option.id,
      text: option.text ?? option.option_text ?? '',
      option_text: option.option_text ?? option.text ?? '',
      is_correct: option.is_correct
    }))
  }));
}

function normalizeQuiz(data, fallbackTitle) {
  const quiz = data?.data ?? data ?? {};
  return {
    ...quiz,
    id: quiz.id ?? quiz.courseId ?? quiz.lessonId,
    title: quiz.title ?? fallbackTitle,
    timeLimit: quiz.timeLimit ?? 0,
    passing_score: quiz.passing_score ?? 70,
    questions: normalizeQuestions(quiz.questions ?? [])
  };
}

function toAnswerArray(answers = {}) {
  if (Array.isArray(answers)) return answers;

  return Object.entries(answers).map(([questionId, selected]) => ({
    question_id: Number(questionId),
    option_id: typeof selected === 'object' ? selected.id : Number(selected),
    answer: selected
  }));
}

export async function getCourseQuiz(courseId) {
  const res = await apiClient.get(`/api/quiz/${courseId}`);
  return normalizeQuiz(res.data, 'Course Assessment');
}

export async function getLessonQuiz(courseId, lessonId, lessonTitle = 'Lesson') {
  const res = await apiClient.get(`/api/quiz/lesson/${lessonId}`);
  return normalizeQuiz(res.data, `${lessonTitle} Quiz`);
}

export async function getFinalCourseTest(courseId, courseTitle = 'Course') {
  const res = await apiClient.get(`/api/test/final/${courseId}`);
  return normalizeQuiz(res.data, `${courseTitle} Final Test`);
}

export async function submitQuiz(userId, quizId, answers) {
  const res = await apiClient.post(`/api/quizzes/${quizId}/submit`, { answers: toAnswerArray(answers) });
  return res.data?.data ?? res.data;
}

export async function submitLessonQuiz(userId, courseId, lessonId, answers) {
  const res = await apiClient.post('/api/quiz/lesson/submit', {
    lessonId: Number(lessonId),
    answers: toAnswerArray(answers)
  });
  const data = res.data?.data ?? res.data;
  return {
    ...data,
    percentage: data.totalQuestions ? Math.round((data.score / data.totalQuestions) * 100) : data.percentage
  };
}

export async function submitFinalTest(userId, courseId, quizId, answers) {
  const res = await apiClient.post('/api/test/final/submit', {
    courseId: Number(courseId),
    answers: toAnswerArray(answers)
  });
  return res.data?.data ?? res.data;
}

export async function getFinalTestStatus(userId, courseId) {
  try {
    const res = await apiClient.get(`/api/quiz/result/${courseId}`);
    return res.data?.data ?? res.data;
  } catch {
    return null;
  }
}

export function getStoredFinalTestResult() {
  return null;
}

export function getStoredLessonQuizAttempt() {
  return null;
}
