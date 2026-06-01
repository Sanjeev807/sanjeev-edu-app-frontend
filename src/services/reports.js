import apiClient from './apiClient';

export const getCourseAnalytics = async () => {
  const response = await apiClient.get('/api/admin/reports/courses');
  return response.data?.data ?? response.data;
};

export const getUserEngagementAnalytics = async () => {
  const response = await apiClient.get('/api/admin/reports/users');
  return response.data?.data ?? response.data;
};

export const getRevenueAnalytics = async () => {
  const response = await apiClient.get('/api/admin/reports/revenue');
  return response.data?.data ?? response.data;
};

export const getEnrollmentTrends = async () => {
  const response = await apiClient.get('/api/admin/reports/enrollments');
  return response.data?.data ?? response.data;
};

export const getSystemMetrics = async () => {
  throw new Error('System metrics are not exposed by the current backend admin API');
};

export default {
  getCourseAnalytics,
  getUserEngagementAnalytics,
  getRevenueAnalytics,
  getEnrollmentTrends,
  getSystemMetrics
};
