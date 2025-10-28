import axios, { AxiosResponse, InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://api.condoc.ai';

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
  gwUser?: string;
  gwPass?: string;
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
      timeout: 30000, // Set reasonable default timeout for async responses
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

  async getCreditHistory(workspaceId: string, page: number = 1, limit: number = 10): Promise<any> {
    const response = await this.client.get(`/workspaces/${workspaceId}/credits/history`, {
      params: { page, limit }
    });
    return response.data;
  }

  async getWorkspaceProjects(workspaceId: string): Promise<any[]> {
    const response = await this.client.get(`/workspaces/${workspaceId}/projects`);
    return response.data;
  }

  async uploadDocument(projectId: string, file: File, meta?: any, onProgress?: (progress: number) => void): Promise<any> {
    // For large files (>50MB), use chunked upload to avoid Cloudflare timeouts
    const CHUNK_SIZE = 50 * 1024 * 1024; // 50MB chunks
    const MAX_RETRIES = 3;

    if (file.size > CHUNK_SIZE) {
      return this.uploadDocumentChunked(projectId, file, meta, onProgress);
    }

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

    // Retry mechanism for failed uploads
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const response = await this.client.post(`/projects/${projectId}/documents/upload`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data; charset=utf-8'
          },
          // For immediate async response, use shorter timeout
          timeout: 60000, // 1 minute should be enough for upload + immediate response
          onUploadProgress: onProgress ? (progressEvent) => {
            const progress = Math.round((progressEvent.loaded * 100) / (progressEvent.total || file.size));
            onProgress(progress);
          } : undefined
        });
        return response.data;
      } catch (error: any) {
        console.error(`Upload attempt ${attempt} failed:`, error);

        if (attempt === MAX_RETRIES) {
          throw error;
        }

        // Wait before retry (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }
  }

  private async uploadDocumentChunked(projectId: string, file: File, meta?: any, onProgress?: (progress: number) => void): Promise<any> {
    const CHUNK_SIZE = 50 * 1024 * 1024; // 50MB chunks
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    const uploadId = `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    console.log(`Starting chunked upload: ${totalChunks} chunks for file ${file.name}`);

    // Create a new File object with properly encoded name
    const encodedFileName = encodeURIComponent(file.name);
    let uploadedBytes = 0;

    try {
      // Upload chunks sequentially to avoid overwhelming the server
      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        const start = chunkIndex * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        const chunkFormData = new FormData();
        chunkFormData.append('chunk', chunk);
        chunkFormData.append('chunkIndex', chunkIndex.toString());
        chunkFormData.append('totalChunks', totalChunks.toString());
        chunkFormData.append('uploadId', uploadId);
        chunkFormData.append('originalName', encodedFileName);
        chunkFormData.append('fileSize', file.size.toString());
        chunkFormData.append('fileType', file.type);

        if (chunkIndex === 0 && meta) {
          chunkFormData.append('meta', JSON.stringify(meta));
        }

        await this.client.post(`/projects/${projectId}/documents/upload-chunk`, chunkFormData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          },
          timeout: 120000 // 2 minutes per chunk
        });

        uploadedBytes += chunk.size;
        if (onProgress) {
          onProgress(Math.round((uploadedBytes * 100) / file.size));
        }

        console.log(`Uploaded chunk ${chunkIndex + 1}/${totalChunks}`);
      }

      // Finalize the chunked upload
      const response = await this.client.post(`/projects/${projectId}/documents/finalize-upload`, {
        uploadId,
        originalName: encodedFileName,
        fileSize: file.size,
        fileType: file.type,
        totalChunks,
        meta
      }, {
        timeout: 60000 // 1 minute for finalization
      });

      return response.data;
    } catch (error) {
      // Clean up failed upload
      try {
        await this.client.delete(`/projects/${projectId}/documents/cleanup-upload/${uploadId}`);
      } catch (cleanupError) {
        console.error('Failed to cleanup upload:', cleanupError);
      }
      throw error;
    }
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
      // For immediate async response - OCR job creation should return quickly
      // The actual OCR processing will happen asynchronously via n8n
      timeout: 60000 // 1 minute for job creation
    });
    return response.data;
  }

  async getOcrJobStatus(jobId: string): Promise<any> {
    const response = await this.client.get(`/ocr-jobs/${jobId}`);
    return response.data;
  }

  // Polling mechanism for long-running OCR jobs
  async pollOcrJobStatus(jobId: string, onProgress?: (status: string, data?: any) => void, maxWaitTime: number = 3600000): Promise<any> {
    const POLL_INTERVAL = 3000; // Poll every 3 seconds
    const startTime = Date.now();

    return new Promise(async (resolve, reject) => {
      const poll = async () => {
        try {
          if (Date.now() - startTime > maxWaitTime) {
            reject(new Error('OCR job polling timeout exceeded'));
            return;
          }

          const jobStatus = await this.getOcrJobStatus(jobId);

          if (onProgress) {
            onProgress(jobStatus.status, jobStatus);
          }

          if (jobStatus.status === 'completed') {
            resolve(jobStatus);
          } else if (jobStatus.status === 'failed' || jobStatus.status === 'error') {
            reject(new Error(jobStatus.error || jobStatus.message || 'OCR job failed'));
          } else if (jobStatus.status === 'processing' || jobStatus.status === 'pending') {
            // Still processing, continue polling
            setTimeout(poll, POLL_INTERVAL);
          } else {
            // Unknown status, log and continue polling for now
            console.warn('Unknown OCR job status:', jobStatus.status);
            setTimeout(poll, POLL_INTERVAL);
          }
        } catch (error: any) {
          // If it's a 404 or job not found, might still be initializing
          if (error.response?.status === 404) {
            console.log('OCR job not found yet, retrying...');
            setTimeout(poll, POLL_INTERVAL);
          } else {
            reject(error);
          }
        }
      };

      // Start polling immediately
      poll();
    });
  }

  async getProjectDetails(projectId: string): Promise<any> {
    const response = await this.client.get(`/projects/${projectId}`);
    return response.data;
  }

  async getProjectDocuments(projectId: string): Promise<any[]> {
    // Add timestamp as query parameter to prevent caching
    const timestamp = Date.now();
    const response = await this.client.get(`/projects/${projectId}/documents?_t=${timestamp}`);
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

  async deductCredits(workspaceId: string, amount: number, note?: string, description?: string): Promise<any> {
    const response = await this.client.post(`/workspaces/${workspaceId}/credits/deduct`, {
      amount,
      note,
      description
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
      // Keep analyze timeout at 1 minute - reasonable for file analysis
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

  async updateDocumentABBStatus(projectId: string, documentId: string, abbTrackingId: string): Promise<any> {
    const response = await this.client.patch(`/projects/${projectId}/documents/${documentId}/abb-status`, {
      abbTrackingId
    });
    return response.data;
  }

  async bulkDeleteDocuments(projectId: string, documentIds: string[]): Promise<any> {
    const response = await this.client.post(`/projects/${projectId}/documents/bulk-delete`, {
      documentIds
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
    abbNo: string;
    invoiceType: string;
    abbDate: string;
    abbToken: string; // jobId for payload token field
    externalToken: string; // For Authorization header
  }): Promise<any> {
    try {
      console.log('Adding ABB tracking via ConDoc backend...', params);

      // Call ConDoc backend instead of ABB directly to avoid CORS
      // JWT token will be automatically added to Authorization header by axios interceptor
      // externalToken will be used for ibox-seller Authorization header
      // abbToken (jobId) will be used in payload token field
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

  // High-level async OCR workflow
  async processDocumentAsync(
    projectId: string,
    file: File,
    meta?: any,
    onUploadProgress?: (progress: number) => void,
    onOcrProgress?: (status: string, data?: any) => void
  ): Promise<any> {
    try {
      // Step 1: Upload document and get immediate response with job info
      const uploadResult = await this.uploadDocument(projectId, file, meta, onUploadProgress);

      // If backend returns jobId directly, use it for polling
      if (uploadResult.jobId) {
        return this.pollOcrJobStatus(uploadResult.jobId, onOcrProgress);
      }

      // If backend returns documentId, create OCR job and poll
      if (uploadResult.documentId) {
        const ocrJob = await this.createOcrJob(projectId, uploadResult.documentId, file);
        return this.pollOcrJobStatus(ocrJob.jobId, onOcrProgress);
      }

      throw new Error('Invalid upload response - no jobId or documentId returned');
    } catch (error: any) {
      console.error('Document processing failed:', error);
      throw error;
    }
  }

  // Simplified method for components that just want the final result
  async uploadAndProcessDocument(
    projectId: string,
    file: File,
    onProgress?: (phase: 'upload' | 'ocr', progress: number | string, data?: any) => void
  ): Promise<any> {
    return this.processDocumentAsync(
      projectId,
      file,
      undefined, // no meta
      onProgress ? (progress) => onProgress('upload', progress) : undefined,
      onProgress ? (status, data) => onProgress('ocr', status, data) : undefined
    );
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
