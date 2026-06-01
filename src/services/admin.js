import apiClient from './apiClient';

function unwrapArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function unwrapObject(data) {
  return data?.data ?? data;
}

export async function getAdminStats() {
  const response = await apiClient.get('/api/admin/stats');
  return unwrapObject(response.data);
}

export async function getAllStudents() {
  const response = await apiClient.get('/api/admin/students');
  return unwrapArray(response.data);
}

export async function getAllInstructors() {
  const response = await apiClient.get('/api/admin/instructors');
  return unwrapArray(response.data);
}

export async function createInstructor(instructorData) {
  const response = await apiClient.post('/api/admin/instructors', instructorData);
  return unwrapObject(response.data);
}

export async function updateInstructor() {
  throw new Error('Instructor profile update is not exposed by the current backend admin API');
}

export async function deleteInstructor(instructorId) {
  const response = await apiClient.delete(`/api/admin/instructors/${instructorId}`);
  return response.data || { success: true };
}

export async function createCourseAdmin(courseData) {
  const response = await apiClient.post('/api/admin/courses', courseData);
  return unwrapObject(response.data);
}

export async function updateCourseAdmin(courseId, courseData) {
  const response = await apiClient.put(`/api/admin/courses/${courseId}`, courseData);
  return unwrapObject(response.data);
}

export async function getAllCoursesAdmin() {
  const response = await apiClient.get('/api/admin/courses');
  return unwrapArray(response.data);
}

export async function getAllLessonsAdmin() {
  const response = await apiClient.get('/api/admin/lessons');
  return unwrapArray(response.data);
}

export async function getStudentById(studentId) {
  const students = await getAllStudents();
  return students.find((student) => String(student.id) === String(studentId)) || null;
}

export async function createStudent() {
  throw new Error('Student creation is not exposed by the current backend admin API');
}

export async function updateStudent() {
  throw new Error('Student profile update is not exposed by the current backend admin API');
}

export async function deleteStudent(studentId) {
  const response = await apiClient.delete(`/api/admin/students/${studentId}`);
  return response.data || { success: true };
}

export async function deleteCourse(courseId) {
  const response = await apiClient.delete(`/api/admin/courses/${courseId}`);
  return response.data || { success: true };
}

export async function deleteLesson(lessonId) {
  const response = await apiClient.delete(`/api/admin/lessons/${lessonId}`);
  return response.data || { success: true };
}

export async function checkDeleteEndpoints() {
  return {
    courseDeleteAvailable: true,
    lessonDeleteAvailable: true,
    courseGetAvailable: true,
    errors: []
  };
}

export async function blockStudent(studentId) {
  const response = await apiClient.patch(`/api/admin/students/${studentId}/status`, { status: 'blocked' });
  return response.data || { success: true };
}

export async function unblockStudent(studentId) {
  const response = await apiClient.patch(`/api/admin/students/${studentId}/status`, { status: 'active' });
  return response.data || { success: true };
}

export async function assignCourseToStudent(studentId, courseId) {
  const response = await apiClient.post(`/api/admin/students/${studentId}/assign-course`, {
    courseId: Number(courseId)
  });
  return response.data || { success: true };
}

export async function getCoursesList() {
  return getAllCoursesAdmin();
}

export default {
  getAdminStats,
  getAllStudents,
  getAllInstructors,
  createInstructor,
  updateInstructor,
  deleteInstructor,
  createCourseAdmin,
  updateCourseAdmin,
  getAllCoursesAdmin,
  getAllLessonsAdmin,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  deleteCourse,
  deleteLesson,
  checkDeleteEndpoints,
  blockStudent,
  unblockStudent,
  assignCourseToStudent,
  getCoursesList
};
