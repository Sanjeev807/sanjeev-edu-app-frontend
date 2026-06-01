import apiClient from './apiClient';

function unwrapArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export async function createNote(lectureId, userId, content) {
  const response = await apiClient.post(`/api/notes/lectures/${lectureId}/notes`, { content });
  return response.data?.data ?? response.data;
}

export async function getLectureNotes(lectureId) {
  const response = await apiClient.get(`/api/notes/lectures/${lectureId}/notes`);
  return unwrapArray(response.data);
}

export async function updateNote(noteId, content) {
  const response = await apiClient.put(`/api/notes/notes/${noteId}`, { content });
  return response.data?.data ?? response.data;
}

export async function deleteNote(noteId) {
  const response = await apiClient.delete(`/api/notes/notes/${noteId}`);
  return response.data;
}

export async function getCourseNotes() {
  throw new Error('Course-level notes are not exposed by the current backend API');
}

export async function exportNotes() {
  throw new Error('Note export is not exposed by the current backend API');
}

export async function searchNotes() {
  throw new Error('Note search is not exposed by the current backend API');
}
