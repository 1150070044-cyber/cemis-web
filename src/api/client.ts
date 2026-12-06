import axios from 'axios';
import { toast } from '../components/Common/Toast';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
export const API_ORIGIN = API_BASE_URL.replace(/\/api$/, '');

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercept request to attach JWT token
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('cemis_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Intercept response for unauthorized handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('cemis_token');
      // Tự động reload để hiển thị modal đăng nhập nếu token hết hạn hoặc tài khoản bị khóa
      if (!window.location.pathname.includes('/login')) {
        // window.location.reload();
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Tải và mở tệp minh chứng an toàn qua endpoint xác thực (Bearer Token), không dùng static link trực tiếp
 */
export const viewProofFile = async (fileId: number, fileName?: string) => {
  try {
    const response = await apiClient.get(`/DuLieuHoatDong/file/${fileId}`, {
      responseType: 'blob',
    });
    const contentType = (response.headers['content-type'] as string) || 'application/octet-stream';
    const blob = new Blob([response.data], { type: contentType });
    const blobUrl = window.URL.createObjectURL(blob);
    const opened = window.open(blobUrl, '_blank');
    if (opened) opened.opener = null;
    if (!opened) {
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName || `minh-chung-${fileId}`;
      link.click();
    }
    window.setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60_000);
  } catch (err: any) {
    toast.error(err.response?.data?.message || 'Không thể xem file minh chứng. Bạn không có quyền truy cập file của cơ sở này.');
  }
};
