import apiClient from './apiClient';

function extractArray(response) {
  const data = response?.data?.data ?? response?.data ?? response;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.comments)) return data.comments;
  return [];
}

export async function getCourseComments(courseId) {
  const res = await apiClient.get(`/api/courses/${courseId}/comments`);
  return extractArray(res);
}

export async function getLessonComments(courseId, lessonId) {
  const res = await apiClient.get(`/api/courses/${courseId}/lessons/${lessonId}/comments`);
  return extractArray(res);
}

export async function addComment(comment) {
  const courseId = comment.courseId || comment.course_id;
  const lessonId = comment.lessonId || comment.lesson_id;
  const path = lessonId
    ? `/api/courses/${courseId}/lessons/${lessonId}/comments`
    : `/api/courses/${courseId}/comments`;
  const res = await apiClient.post(path, comment);
  return res.data?.data ?? res.data;
}

export async function addReply(commentId, reply) {
  const res = await apiClient.post(`/api/comments/${commentId}/replies`, reply);
  return res.data?.data ?? res.data;
}

export async function likeComment() {
  throw new Error('Comment likes are not exposed by the current backend API');
}

export async function checkCommentsEndpoints(courseId) {
  try {
    await apiClient.get(`/api/courses/${courseId}/comments`);
    return { available: true, requiresAuth: false, notFound: false };
  } catch (err) {
    return {
      available: false,
      requiresAuth: err.response?.status === 401 || err.response?.status === 403,
      notFound: err.response?.status === 404
    };
  }
}

export default {
  getCourseComments,
  getLessonComments,
  addComment,
  addReply,
  likeComment,
  checkCommentsEndpoints
};
