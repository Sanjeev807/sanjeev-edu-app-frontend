import apiClient from './apiClient';
import { getCourseQuiz, submitQuiz } from './quiz';

export { getCourseQuiz };

export const getQuizById = async (quizId) => {
  const response = await apiClient.get(`/api/quizzes/${quizId}`);
  return response.data?.data ?? response.data;
};

export const submitQuizAnswers = async (quizId, userId, answers) => {
  return submitQuiz(userId, quizId, answers);
};

export const getQuizResult = async (courseId) => {
  const response = await apiClient.get(`/api/quiz/result/${courseId}`);
  return response.data?.data ?? response.data;
};

export const getUserQuizHistory = async () => {
  throw new Error('Quiz history is not exposed by the current backend API');
};

export const getUserQuizResult = async (courseId) => {
  return getQuizResult(courseId);
};

export default {
  getCourseQuiz,
  getQuizById,
  submitQuizAnswers,
  getQuizResult,
  getUserQuizHistory,
  getUserQuizResult
};
