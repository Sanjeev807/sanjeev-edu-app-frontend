import apiClient from './apiClient';

function unwrapArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export async function fetchLectures(courseId) {
  const res = await apiClient.get(`/api/learning/courses/${courseId}/lectures`);
  return unwrapArray(res.data).sort((a, b) => (a.order_index || a.order_number || 0) - (b.order_index || b.order_number || 0));
}

export async function createLecture(courseId, payload) {
  const res = await apiClient.post('/api/lessons', {
    ...payload,
    course_id: Number(courseId),
    content: payload.content || payload.description || ''
  });
  return res.data?.data ?? res.data;
}

export async function uploadLectureVideo(courseId, lectureId, fileOrUrl, onProgress) {
  if (typeof fileOrUrl !== 'string') {
    throw new Error('Binary video upload is not exposed by the current backend API; provide an existing video URL');
  }

  const res = await apiClient.post(`/api/videos/lessons/${lectureId}/assets`, {
    source_url: fileOrUrl,
    playback_url: fileOrUrl,
    provider: 'external'
  });
  onProgress?.(100);
  return res.data?.data ?? res.data;
}

export async function createLectureWithVideo(courseId, payload, videoFileOrUrl, onProgress) {
  const lecture = await createLecture(courseId, payload);
  if (!videoFileOrUrl) return lecture;

  const video = await uploadLectureVideo(courseId, lecture.id, videoFileOrUrl, onProgress);
  return { ...lecture, video_url: video.playback_url || video.source_url || lecture.video_url };
}

export async function updateLecture(courseId, lectureId, payload) {
  const res = await apiClient.put(`/api/lessons/${lectureId}`, {
    ...payload,
    course_id: Number(courseId),
    content: payload.content || payload.description
  });
  return res.data?.data ?? res.data;
}

export async function deleteLecture(courseId, lectureId) {
  await apiClient.delete(`/api/lessons/${lectureId}`);
}

export async function reorderLectures(courseId, orderMap) {
  await apiClient.post('/api/admin/lessons/reorder', {
    course_id: Number(courseId),
    lessons_order: orderMap.map((item) => item.id)
  });
}

export async function markLectureCompleteApi(userId, courseId, lectureId, watchedTime = null) {
  if (watchedTime !== null) {
    await apiClient.post('/api/progress/watch', {
      courseId: Number(courseId),
      lectureId: Number(lectureId),
      watchedTime: Math.floor(Number(watchedTime) || 0)
    });
    return;
  }

  await apiClient.post('/api/progress/complete', {
    courseId: Number(courseId),
    lectureId: Number(lectureId)
  });
}

export async function saveVideoTimestamp() {
  throw new Error('Use /api/progress/watch with course and lecture IDs to persist watch time');
}

export async function getVideoTimestamp(lectureId, userId) {
  const res = await apiClient.get(`/api/video-progress/${lectureId}/${userId}`);
  return res.data?.data?.watched_time || 0;
}

export function markLectureComplete() {}

export function isLectureComplete() {
  return false;
}

export function getCompletedLectureIds(userId, courseId, lectures) {
  return lectures.filter((lecture) => lecture.is_completed).map((lecture) => lecture.id);
}
