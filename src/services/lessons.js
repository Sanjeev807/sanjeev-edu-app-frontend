import apiClient from './apiClient';
import { getApiErrorMessage } from './apiError';

function unwrapArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.lessons)) return data.lessons;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

export async function getAllLessons() {
  try {
    const response = await apiClient.get('/api/lessons');
    return unwrapArray(response.data);
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to fetch lessons'));
  }
}

export async function getCourseCurriculum(courseId) {
  try {
    const response = await apiClient.get(`/api/courses/${courseId}/curriculum`, { skipAuth: true });
    return response.data;
  } catch (error) {
    if (error.response?.status === 404) throw new Error('Course curriculum not found');
    throw new Error(getApiErrorMessage(error, 'Failed to fetch course curriculum'));
  }
}

export async function getLessonsByCourseId(courseId) {
  try {
    const response = await apiClient.get(`/api/courses/${courseId}/lessons`, { skipAuth: true });
    return unwrapArray(response.data);
  } catch (error) {
    if (error.response?.status === 404) throw new Error('Course or lessons not found');
    throw new Error(getApiErrorMessage(error, 'Failed to fetch lessons'));
  }
}

export async function getLessonById(lessonId) {
  try {
    const response = await apiClient.get(`/api/lessons/${lessonId}`, { skipAuth: true });
    return response.data?.data ?? response.data;
  } catch (error) {
    if (error.response?.status === 404) throw new Error('Lesson not found');
    throw new Error(getApiErrorMessage(error, 'Failed to fetch lesson'));
  }
}

export async function createLesson(lessonData) {
  try {
    const response = await apiClient.post('/api/lessons', lessonData);
    return response.data;
  } catch (error) {
    if (error.response?.status === 403) throw new Error('You are not authorized to create lessons');
    throw new Error(getApiErrorMessage(error, 'Failed to create lesson'));
  }
}

export async function updateLesson(lessonId, lessonData) {
  try {
    const response = await apiClient.put(`/api/lessons/${lessonId}`, lessonData);
    return response.data;
  } catch (error) {
    if (error.response?.status === 404) throw new Error('Lesson not found');
    if (error.response?.status === 403) throw new Error('You are not authorized to update this lesson');
    throw new Error(getApiErrorMessage(error, 'Failed to update lesson'));
  }
}

export async function deleteLesson(lessonId) {
  try {
    await apiClient.delete(`/api/lessons/${lessonId}`);
  } catch (error) {
    if (error.response?.status === 404) throw new Error('Lesson not found');
    if (error.response?.status === 403) throw new Error('You are not authorized to delete this lesson');
    throw new Error(getApiErrorMessage(error, 'Failed to delete lesson'));
  }
}

export default {
  getAllLessons,
  getCourseCurriculum,
  getLessonsByCourseId,
  getLessonById,
  createLesson,
  updateLesson,
  deleteLesson
};
