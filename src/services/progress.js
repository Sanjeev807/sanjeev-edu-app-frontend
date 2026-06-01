import apiClient from './apiClient';

export async function getCourseProgress(userId, courseId) {
  const res = await apiClient.get(`/api/progress/${courseId}/details`);
  const data = res.data?.data ?? {};
  const lectures = data.lectures ?? [];

  return lectures
    .filter((lecture) => lecture.completed || lecture.is_completed)
    .map((lecture) => Number(lecture.lesson_id || lecture.lecture_id || lecture.id));
}

export async function markLessonComplete(userId, courseId, lessonId) {
  await apiClient.post('/api/progress/complete', {
    courseId: Number(courseId),
    lectureId: Number(lessonId)
  });
}

export function isLessonCompleteLocal() {
  return false;
}

export function calcProgressPercent(completedIds, totalLessons) {
  if (!totalLessons) return 0;
  return Math.round((completedIds.length / totalLessons) * 100);
}
