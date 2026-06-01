import apiClient from './apiClient';
import { resolveNumericUserId } from '../utils/tokenStorage';

function unwrapArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getEnrollmentCourseId(enrollment) {
  const rawCourseId = enrollment?.course_id ?? enrollment?.courseId ?? enrollment?.course?.id ?? enrollment?.id;

  if (rawCourseId === null || rawCourseId === undefined || rawCourseId === '') {
    return null;
  }

  return String(rawCourseId);
}

export function getEnrolledCourseIdSet(enrollments = []) {
  return new Set(enrollments.map(getEnrollmentCourseId).filter(Boolean));
}

export async function getAllEnrollments() {
  const response = await apiClient.get('/api/enrollments');
  return unwrapArray(response.data);
}

export async function enrollUserInCourse(userId, courseId) {
  const userIdNum = resolveNumericUserId(userId);
  const courseIdNum = Number.parseInt(courseId, 10);

  if (userIdNum === null || Number.isNaN(courseIdNum)) {
    throw new Error('Valid user ID and course ID are required for enrollment');
  }

  const response = await apiClient.post('/api/enrollments', {
    user_id: userIdNum,
    course_id: courseIdNum
  });

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('enrollmentChanged', {
      detail: { userId: userIdNum, courseId: courseIdNum, enrollment: response.data, source: 'backend' }
    }));
  }

  return {
    success: true,
    message: response.data?.message || 'Enrollment successful',
    enrollment: response.data?.enrollment ?? response.data
  };
}

export async function getUserEnrollments(userId) {
  const userIdNum = resolveNumericUserId(userId);
  if (userIdNum === null) throw new Error('User ID is required to fetch enrollments');

  const response = await apiClient.get(`/api/enrollments/users/${userIdNum}`);
  return unwrapArray(response.data);
}

export async function getCourseEnrollmentCount(courseId) {
  const response = await apiClient.get(`/api/enrollments/courses/${courseId}`);
  return unwrapArray(response.data).length;
}

export async function getMultipleCourseEnrollmentCounts(courseIds) {
  const allEnrollments = await getAllEnrollments();
  return courseIds.reduce((counts, courseId) => {
    counts[courseId] = allEnrollments.filter((enrollment) => Number(enrollment.course_id) === Number(courseId)).length;
    return counts;
  }, {});
}

export async function canUserAccessLesson(userId, lessonId, courseId) {
  const userEnrollments = await getUserEnrollments(userId);
  return userEnrollments.some((enrollment) => Number(enrollment.course_id) === Number(courseId) && enrollment.is_active !== false);
}

export default {
  getAllEnrollments,
  enrollUserInCourse,
  getUserEnrollments,
  getCourseEnrollmentCount,
  getMultipleCourseEnrollmentCounts,
  canUserAccessLesson
};
