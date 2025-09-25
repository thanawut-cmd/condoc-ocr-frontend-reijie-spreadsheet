import axios, { AxiosResponse, InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://188.166.211.113:3001';

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

interface GoogleUser {
  id: string;
  email: string;
  name: string;
  picture: string;
  sellerId?: string;
}

interface AuthResponse {
  user: GoogleUser;
  tokens: AuthTokens;
}

class ApiService {
  private client;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 0, // No global timeout - let individual requests set their own timeout
      withCredentials: true,
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        const token = this.getAccessToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle token refresh
    this.client.interceptors.response.use(
      (response: AxiosResponse) => response,
      async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const refreshToken = this.getRefreshToken();
            if (refreshToken) {
              const response = await this.refreshAccessToken(refreshToken);
              this.setTokens(response.tokens);
              
              // Retry the original request with new token
              originalRequest.headers.Authorization = `Bearer ${response.tokens.accessToken}`;
              return this.client(originalRequest);
            }
          } catch (refreshError) {
            // Refresh failed, redirect to login
            this.clearTokens();
            window.location.href = '/login';
            return Promise.reject(refreshError);
          }
        }

        return Promise.reject(error);
      }
    );
  }

  // Auth methods
  getGoogleAuthUrl(): string {
    return `${API_BASE_URL}/auth/google`;
  }

  getMicrosoftAuthUrl(): string {
    return `${API_BASE_URL}/auth/microsoft`;
  }

  async loginWithEmail(email: string, password: string): Promise<AuthResponse> {
    const response = await axios.post(`${API_BASE_URL}/auth/login`, {
      email,
      password
    });
    return response.data;
  }

  async loginWithExternalToken(token: string): Promise<AuthResponse> {
    const response = await axios.post(`${API_BASE_URL}/auth/external-token`, {
      token
    });
    return response.data;
  }

  async refreshAccessToken(refreshToken: string): Promise<AuthResponse> {
    const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
      refreshToken
    });
    return response.data;
  }

  async getUserProfile(): Promise<GoogleUser> {
    const response = await this.client.get('/auth/me');
    return response.data.user;
  }

  async logout(): Promise<void> {
    try {
      await this.client.post('/auth/logout');
    } finally {
      this.clearTokens();
    }
  }

  async getUserWorkspaces(): Promise<any[]> {
    const response = await this.client.get('/workspaces');
    return response.data;
  }

  async getWorkspaceCredits(workspaceId: string): Promise<number> {
    const response = await this.client.get(`/workspaces/${workspaceId}/credits/balance`);
    return response.data.balance;
  }

  async getWorkspaceProjects(workspaceId: string): Promise<any[]> {
    const response = await this.client.get(`/workspaces/${workspaceId}/projects`);
    return response.data;
  }

  async uploadDocument(projectId: string, file: File, meta?: any): Promise<any> {
    const formData = new FormData();
    
    // Create a new File object with properly encoded name to handle Thai characters
    const encodedFile = new File([file], encodeURIComponent(file.name), {
      type: file.type,
      lastModified: file.lastModified
    });
    
    formData.append('file', encodedFile);
    if (meta) {
      formData.append('meta', JSON.stringify(meta));
    }

    const response = await this.client.post(`/projects/${projectId}/documents/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data; charset=utf-8'
      },
      // Increase timeout for file uploads to 60 minutes
      // Large files may take time to upload
      timeout: 3600000
    });
    return response.data;
  }

  async createOcrJob(projectId: string, documentId: string, file: File, mode: 'per_document' | 'per_page' = 'per_document'): Promise<any> {
    const formData = new FormData();
    
    // Add file to form data
    formData.append('file', file);
    formData.append('documentId', documentId);
    formData.append('mode', mode);
    
    const response = await this.client.post(`/projects/${projectId}/ocr-jobs`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      // Increase timeout for OCR operations to 65 minutes (3900 seconds)
      // OCR processing can take time, especially for large files or multi-page PDFs
      // Backend timeout is 60 minutes, so we set frontend to 65 minutes to avoid race condition
      timeout: 3900000
    });
    return response.data;
  }

  async getOcrJobStatus(jobId: string): Promise<any> {
    const response = await this.client.get(`/ocr-jobs/${jobId}`);
    return response.data;
  }

  async getProjectDetails(projectId: string): Promise<any> {
    const response = await this.client.get(`/projects/${projectId}`);
    return response.data;
  }

  async getProjectDocuments(projectId: string): Promise<any[]> {
    const response = await this.client.get(`/projects/${projectId}/documents`, {
      headers: {
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      params: {
        _t: Date.now() // Cache buster to prevent Cloudflare caching
      }
    });
    return response.data;
  }

  async softDeleteDocument(projectId: string, documentId: string): Promise<any> {
    const response = await this.client.delete(`/projects/${projectId}/documents/${documentId}`);
    return response.data;
  }

  async restoreDocument(projectId: string, documentId: string): Promise<any> {
    const response = await this.client.patch(`/projects/${projectId}/documents/${documentId}/restore`);
    return response.data;
  }

  async getDeletedDocuments(projectId: string): Promise<any[]> {
    const response = await this.client.get(`/projects/${projectId}/documents/deleted`);
    return response.data;
  }

  async deductCredits(workspaceId: string, amount: number, note?: string): Promise<any> {
    const response = await this.client.post(`/workspaces/${workspaceId}/credits/deduct`, {
      amount,
      note
    });
    return response.data;
  }

  async getProjectOcrJobs(projectId: string): Promise<any[]> {
    const response = await this.client.get(`/projects/${projectId}/ocr-jobs`);
    return response.data;
  }

  async getDocumentOcrResults(documentId: string): Promise<any> {
    const response = await this.client.get(`/documents/${documentId}/ocr-results`);
    return response.data;
  }

  async analyzeFile(projectId: string, file: File): Promise<any> {
    const formData = new FormData();
    
    // Create a new File object with properly encoded name to handle Thai characters
    const encodedFile = new File([file], encodeURIComponent(file.name), {
      type: file.type,
      lastModified: file.lastModified
    });
    
    formData.append('file', encodedFile);

    const response = await this.client.post(`/projects/${projectId}/documents/analyze`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data; charset=utf-8'
      },
      // Increase timeout for file analysis to 1 minute
      // PDF analysis may take time for large files
      timeout: 60000
    });
    return response.data;
  }

  async updateDocumentOcrResults(documentId: string, extractedData: any): Promise<any> {
    const response = await this.client.post(`/documents/${documentId}/ocr-results`, {
      extractedData
    });
    return response.data;
  }

  async updateDocumentName(projectId: string, documentId: string, name: string): Promise<any> {
    const response = await this.client.patch(`/projects/${projectId}/documents/${documentId}/name`, {
      name
    });
    return response.data;
  }

  async checkABBStatus(params: {
    token: string;
    serverKey: string;
    profileName: string;
    documentNumber: string;
    documentIssueDate: string;
  }): Promise<any> {
    try {
      console.log('Checking ABB document status via ConDoc backend...', params);
      
      // Call ConDoc backend instead of ABB directly to avoid CORS
      const response = await this.client.post('/abb/check-status', {
        token: params.token,
        serverKey: params.serverKey,
        profileName: params.profileName,
        documentNumber: params.documentNumber,
        documentIssueDate: params.documentIssueDate
      });
      
      console.log('ABB Status Check Response:', response.data);
      return response.data;
    } catch (error) {
      console.error('ABB Status Check error:', error);
      throw error;
    }
  }

  async addABBTracking(params: {
    abbTrackingId: string;
    addNo: string;
    invoiceType: string;
    abbDate: string;
  }): Promise<any> {
    try {
      console.log('Adding ABB tracking via ConDoc backend...', params);
      
      // Call ConDoc backend instead of ABB directly to avoid CORS
      const response = await this.client.post('/abb/add-tracking', params);
      
      console.log('ABB Tracking Response:', response.data);
      return response.data;
    } catch (error) {
      console.error('ABB Tracking error:', error);
      throw error;
    }
  }

  async getABBToken(): Promise<{token: string; taxId: string}> {
    try {
      // Get gwUser and gwPass from localStorage (stored during external token login)
      const gwUser = localStorage.getItem('gwUser');
      const gwPass = localStorage.getItem('gwPass');
      
      if (!gwUser || !gwPass) {
        throw new Error('gwUser หรือ gwPass ไม่พบ กรุณา login ใหม่');
      }
      
      console.log('Getting ABB token via ConDoc backend...', { username: gwUser });
      
      // Call ConDoc backend instead of ABB directly to avoid CORS
      const response = await this.client.post('/auth/abb-token', {
        username: gwUser,
        password: gwPass
      });
      
      console.log('ABB API Response:', response.data);
      
      if (response.data.status !== 'success') {
        throw new Error(`ABB Authentication failed: ${response.data.message || 'Unknown error'}`);
      }
      
      if (!response.data.data || !response.data.data.token) {
        throw new Error('ABB API response missing token data');
      }
      
      return response.data.data; // { token, taxId }
    } catch (error) {
      console.error('ABB Authentication error:', error);
      
      if (error.response) {
        console.error('ABB API Error Response:', {
          status: error.response.status,
          statusText: error.response.statusText,
          data: error.response.data
        });
        throw new Error(`ABB API Error (${error.response.status}): ${error.response.data?.message || error.response.statusText}`);
      } else if (error.request) {
        console.error('Network error connecting to ABB API:', error.request);
        throw new Error('ไม่สามารถเชื่อมต่อกับ ABB API ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต');
      } else {
        throw new Error(`ABB Authentication failed: ${error.message}`);
      }
    }
  }

  // Token management
  setTokens(tokens: AuthTokens): void {
    localStorage.setItem('accessToken', tokens.accessToken);
    localStorage.setItem('refreshToken', tokens.refreshToken);
  }

  getAccessToken(): string | null {
    return localStorage.getItem('accessToken');
  }

  getRefreshToken(): string | null {
    return localStorage.getItem('refreshToken');
  }

  clearTokens(): void {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }

  isAuthenticated(): boolean {
    return !!this.getAccessToken();
  }

  // Generic API methods
  async get(endpoint: string): Promise<any> {
    const response = await this.client.get(endpoint);
    return response.data;
  }

  async post(endpoint: string, data: any): Promise<any> {
    const response = await this.client.post(endpoint, data);
    return response.data;
  }

  async put(endpoint: string, data: any): Promise<any> {
    const response = await this.client.put(endpoint, data);
    return response.data;
  }

  async delete(endpoint: string): Promise<any> {
    const response = await this.client.delete(endpoint);
    return response.data;
  }
}

export const apiService = new ApiService();
export type { GoogleUser, AuthTokens, AuthResponse };