import apiClient from './apiClient';
import { getApiErrorMessage } from './apiError';

function unwrapArray(responseData) {
  if (Array.isArray(responseData)) return responseData;
  if (Array.isArray(responseData?.data)) return responseData.data;
  if (Array.isArray(responseData?.courses)) return responseData.courses;
  if (Array.isArray(responseData?.results)) return responseData.results;
  return [];
}

function unwrapObject(responseData) {
  return responseData?.data ?? responseData;
}

export async function getAllCourses(filters = {}) {
  const { publicRequest = false, ...courseFilters } = filters;
  const queryParams = new URLSearchParams();

  if (courseFilters.category) queryParams.append('category', courseFilters.category);
  if (courseFilters.level) queryParams.append('level', courseFilters.level);
  if (courseFilters.search) queryParams.append('search', courseFilters.search);
  if (courseFilters.featured !== undefined) queryParams.append('featured', courseFilters.featured);
  if (courseFilters.sortBy) queryParams.append('sortBy', courseFilters.sortBy);
  if (courseFilters.sortOrder) queryParams.append('sortOrder', courseFilters.sortOrder);
  if (courseFilters.page) queryParams.append('page', courseFilters.page);
  if (courseFilters.limit) queryParams.append('limit', courseFilters.limit);

  const queryString = queryParams.toString();
  const url = queryString ? `/api/courses?${queryString}` : '/api/courses';

  try {
    const response = await apiClient.get(url, { skipAuth: publicRequest });
    let courses = unwrapArray(response.data).map(formatCourseData);

    if (courseFilters.limit) {
      courses = courses.slice(0, Number(courseFilters.limit));
    }

    return courses;
  } catch (error) {
    if (publicRequest) return [];
    throw new Error(getApiErrorMessage(error, 'Failed to fetch courses'));
  }
}

export async function getCourseById(courseId) {
  try {
    const response = await apiClient.get(`/api/courses/${courseId}`, { skipAuth: true });
    return formatCourseData(unwrapObject(response.data));
  } catch (error) {
    if (error.response?.status === 404) {
      throw new Error('Course not found');
    }

    throw new Error(getApiErrorMessage(error, 'Failed to fetch course details'));
  }
}

export async function createCourse(courseData) {
  try {
    const response = await apiClient.post('/api/courses', courseData);
    return response.data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'Failed to create course'));
  }
}

export async function createCourseWithFile(courseData, thumbnailFile, onProgress) {
  if (thumbnailFile) {
    throw new Error('Course thumbnail file upload is not exposed by the current backend API');
  }

  onProgress?.(100);
  return createCourse(courseData);
}

export async function updateCourse(courseId, courseData) {
  try {
    const response = await apiClient.put(`/api/courses/${courseId}`, courseData);
    return response.data;
  } catch (error) {
    if (error.response?.status === 404) throw new Error('Course not found');
    if (error.response?.status === 403) throw new Error('You are not authorized to update this course');
    throw new Error(getApiErrorMessage(error, 'Failed to update course'));
  }
}

export async function deleteCourse(courseId) {
  try {
    await apiClient.delete(`/api/courses/${courseId}`);
  } catch (error) {
    if (error.response?.status === 404) throw new Error('Course not found');
    if (error.response?.status === 403) throw new Error('You are not authorized to delete this course');
    throw new Error(getApiErrorMessage(error, 'Failed to delete course'));
  }
}

export async function getFeaturedCourses(limit = 6) {
  return getAllCourses({ featured: true, limit, sortBy: 'rating', sortOrder: 'desc', publicRequest: true });
}

export async function getPopularCourses(limit = 10) {
  return getAllCourses({ limit, sortBy: 'enrolled_count', sortOrder: 'desc', publicRequest: true });
}

export async function getCoursesByCategory(category, limit = 12) {
  return getAllCourses({ category, limit, sortBy: 'rating', sortOrder: 'desc', publicRequest: true });
}

export async function searchCourses(query, filters = {}) {
  return getAllCourses({ search: query, ...filters, publicRequest: true });
}

export async function getCoursesByInstructor(instructorId) {
  try {
    const response = await apiClient.get(`/api/public/instructors/${instructorId}`, { skipAuth: true });
    const data = unwrapObject(response.data);
    return data?.courses ?? [];
  } catch (error) {
    if (error.response?.status === 404) throw new Error('Instructor not found');
    throw new Error(getApiErrorMessage(error, 'Failed to fetch instructor courses'));
  }
}

export async function getCourseStats(courseId) {
  throw new Error(`Course statistics are not exposed by the current backend API for course ${courseId}`);
}

export async function getCourseCategories(options = {}) {
  const courses = await getAllCourses(options);
  const categories = [...new Set(courses.map((course) => course.category).filter(Boolean))].sort();
  return categories.map((name) => ({ name }));
}

export function formatCourseData(course = {}) {
  const instructorName = course.instructor_name || course.instructor?.name || course.instructor || 'Unknown Instructor';

  return {
    ...course,
    price: 0,
    isFree: course.isFree === true || course.is_free === true,
    rating: parseFloat(course.rating) || 0,
    enrolled: parseInt(course.enrolled_count || course.enrolled || 0, 10),
    enrolled_count: parseInt(course.enrolled_count || course.enrolled || 0, 10),
    instructor_name: instructorName,
    instructor: {
      id: course.instructor_id || course.instructor?.id,
      name: instructorName,
      avatar: course.instructor?.avatar || null
    },
    createdAt: course.created_at ? new Date(course.created_at) : null,
    updatedAt: course.updated_at ? new Date(course.updated_at) : null,
    formattedPrice: 'Free',
    formattedRating: parseFloat(course.rating || 0).toFixed(1)
  };
}

export function formatCoursesData(courses) {
  return courses.map(formatCourseData);
}

export default {
  getAllCourses,
  getCourseById,
  createCourse,
  createCourseWithFile,
  updateCourse,
  deleteCourse,
  getFeaturedCourses,
  getPopularCourses,
  getCoursesByCategory,
  searchCourses,
  getCoursesByInstructor,
  getCourseStats,
  getCourseCategories,
  formatCourseData,
  formatCoursesData
};
