import apiClient from './apiClient';
import { resolveNumericUserId } from '../utils/tokenStorage';

export async function saveVideoProgress(lectureId, userId, currentTime, duration) {
  const userIdNum = resolveNumericUserId(userId);
  if (userIdNum === null) throw new Error('Valid user ID is required to save video progress');

  const response = await apiClient.post('/api/video-progress', {
    lecture_id: Number(lectureId),
    user_id: userIdNum,
    current_time: currentTime,
    duration,
    progress_percentage: duration ? Math.round((currentTime / duration) * 100) : 0
  });
  return response.data?.data ?? response.data;
}

export async function getVideoProgress(lectureId, userId) {
  const userIdNum = resolveNumericUserId(userId);
  if (userIdNum === null) return { watched_time: 0, total_duration: 0, completed: false };

  const response = await apiClient.get(`/api/video-progress/${lectureId}/${userIdNum}`);
  return response.data?.data ?? response.data;
}

export async function markLectureCompleted(lectureId, userId, courseId) {
  if (!courseId) {
    throw new Error('Course ID is required to mark lecture completion');
  }

  const response = await apiClient.post('/api/progress/complete', {
    courseId: Number(courseId),
    lectureId: Number(lectureId)
  });
  return response.data;
}

export async function getCourseProgress(courseId) {
  const response = await apiClient.get(`/api/progress/${courseId}`);
  return response.data?.data ?? response.data;
}

export async function getCourseVideoProgress(courseId) {
  const response = await apiClient.get(`/api/progress/${courseId}/details`);
  return response.data?.data?.lectures ?? [];
}

export async function getResumePoint() {
  return null;
}

export async function batchUpdateProgress() {
  throw new Error('Batch video progress is not exposed by the current backend API');
}
