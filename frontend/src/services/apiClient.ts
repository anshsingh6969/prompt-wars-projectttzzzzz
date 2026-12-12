import {
  AgentRoleStatus,
  AuditEvent,
  BookmarkRecord,
  ConversationMessage,
  EvidenceRecord,
  Investigation,
  ResearchMode,
  ResearchReport,
  ScienceConsoleStatus,
  SessionInfo,
  SourceRecord,
  UserPreferences,
  UserProfile,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function getCookie(name: string): string | null {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const csrf = getCookie('XSRF-TOKEN');
    if (csrf) {
      headers.set('X-XSRF-TOKEN', csrf);
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? await response.json().catch(() => null) : await response.text().catch(() => '');

  if (!response.ok) {
    const message =
      (payload && typeof payload === 'object' && ('message' in payload ? String(payload.message) : 'error' in payload ? String(payload.error) : null)) ||
      `Request failed (${response.status})`;
    const code = payload && typeof payload === 'object' && 'code' in payload ? String(payload.code) : undefined;
    throw new ApiError(message, response.status, code, payload);
  }

  return payload as T;
}

export const apiClient = {
  // Auth
  async register(data: { email: string; password: string; displayName: string; affiliation?: string }): Promise<UserProfile> {
    await request('/auth/csrf').catch(() => null);
    return request<UserProfile>('/auth/register', { method: 'POST', body: JSON.stringify(data) });
  },
  async login(data: { email: string; password: string }): Promise<UserProfile> {
    await request('/auth/csrf').catch(() => null);
    return request<UserProfile>('/auth/login', { method: 'POST', body: JSON.stringify(data) });
  },
  async logout(): Promise<void> {
    return request<void>('/auth/logout', { method: 'POST' });
  },
  async getCurrentUser(): Promise<UserProfile> {
    return request<UserProfile>('/users/me');
  },
  async updateProfile(data: { displayName?: string; affiliation?: string; preferences?: Partial<UserPreferences> }): Promise<UserProfile> {
    return request<UserProfile>('/users/me', { method: 'PATCH', body: JSON.stringify(data) });
  },
  async requestPasswordReset(email: string): Promise<{ message: string; verificationNote?: string }> {
    return request('/auth/password-reset/request', { method: 'POST', body: JSON.stringify({ email }) });
  },
  async verifyEmail(token: string): Promise<{ message: string }> {
    return request('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) });
  },

  // Investigations
  async listInvestigations(): Promise<Investigation[]> {
    return request<Investigation[]>('/investigations');
  },
  async createInvestigation(data: {
    question: string;
    objectives: string[];
    mode: ResearchMode;
    comparisonTargets?: string[];
  }): Promise<Investigation> {
    return request<Investigation>('/investigations', { method: 'POST', body: JSON.stringify(data) });
  },
  async getInvestigation(id: string): Promise<Investigation> {
    return request<Investigation>(`/investigations/${encodeURIComponent(id)}`);
  },
  async cancelInvestigation(id: string): Promise<Investigation> {
    return request<Investigation>(`/investigations/${encodeURIComponent(id)}/cancel`, { method: 'POST' });
  },
  async retryInvestigation(id: string): Promise<Investigation> {
    return request<Investigation>(`/investigations/${encodeURIComponent(id)}/retry`, { method: 'POST' });
  },
  async deleteInvestigation(id: string): Promise<void> {
    return request<void>(`/investigations/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  // Sources, Evidence, Reports
  async getInvestigationSources(id: string): Promise<SourceRecord[]> {
    return request<SourceRecord[]>(`/investigations/${encodeURIComponent(id)}/sources`);
  },
  async getInvestigationEvidence(id: string): Promise<EvidenceRecord[]> {
    return request<EvidenceRecord[]>(`/investigations/${encodeURIComponent(id)}/evidence`);
  },
  async getAllEvidence(params?: { classification?: string; q?: string }): Promise<EvidenceRecord[]> {
    const query = new URLSearchParams();
    if (params?.classification) query.set('classification', params.classification);
    if (params?.q) query.set('q', params.q);
    const qs = query.toString();
    return request<EvidenceRecord[]>(`/evidence${qs ? `?${qs}` : ''}`);
  },
  async getInvestigationReport(id: string): Promise<ResearchReport> {
    return request<ResearchReport>(`/investigations/${encodeURIComponent(id)}/report`);
  },
  async listReports(): Promise<ResearchReport[]> {
    return request<ResearchReport[]>('/reports');
  },
  getReportPdfUrl(investigationId: string): string {
    return `${API_BASE}/reports/${encodeURIComponent(investigationId)}/pdf`;
  },

  // Conversational Research
  async getConversation(investigationId: string): Promise<ConversationMessage[]> {
    return request<ConversationMessage[]>(`/investigations/${encodeURIComponent(investigationId)}/conversation`);
  },
  async askFollowUp(investigationId: string, question: string): Promise<ConversationMessage> {
    return request<ConversationMessage>(`/investigations/${encodeURIComponent(investigationId)}/conversation`, {
      method: 'POST',
      body: JSON.stringify({ question }),
    });
  },

  // Bookmarks / Knowledge Archive
  async listBookmarks(): Promise<BookmarkRecord[]> {
    return request<BookmarkRecord[]>('/bookmarks');
  },
  async saveBookmark(data: {
    investigationId: string;
    category: string;
    collectionName: string;
    notes: string;
  }): Promise<BookmarkRecord> {
    return request<BookmarkRecord>('/bookmarks', { method: 'POST', body: JSON.stringify(data) });
  },
  async deleteBookmark(id: string): Promise<void> {
    return request<void>(`/bookmarks/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  // Agents
  async getAgentStatuses(): Promise<AgentRoleStatus[]> {
    return request<AgentRoleStatus[]>('/admin/agents').catch(() => []);
  },

  // Security Center
  async getSessions(): Promise<SessionInfo[]> {
    return request<SessionInfo[]>('/security/sessions');
  },
  async revokeOtherSessions(): Promise<{ revokedCount: number }> {
    return request('/security/sessions/revoke-others', { method: 'POST' });
  },
  async getAuditEvents(): Promise<AuditEvent[]> {
    return request<AuditEvent[]>('/security/events');
  },
  async exportUserData(): Promise<unknown> {
    return request('/security/export');
  },
  async deleteAccount(confirmEmail: string): Promise<void> {
    return request<void>('/security/account', { method: 'DELETE', body: JSON.stringify({ confirmEmail }) });
  },

  // Science Console (Admin)
  async getScienceConsole(): Promise<ScienceConsoleStatus> {
    return request<ScienceConsoleStatus>('/admin/console');
  },

  // SSE subscription
  subscribeInvestigationEvents(
    investigationId: string,
    onEvent: (eventName: string, data: Record<string, unknown>) => void,
    onError?: () => void
  ): EventSource {
    const source = new EventSource(`${API_BASE}/investigations/${encodeURIComponent(investigationId)}/events`, {
      withCredentials: true,
    });
    const events = ['status', 'progress', 'source_collected', 'evidence_analyzed', 'completed', 'failed'];
    for (const evt of events) {
      source.addEventListener(evt, (e: MessageEvent) => {
        try {
          const parsed = JSON.parse(e.data);
          onEvent(evt, parsed);
        } catch {
          onEvent(evt, { raw: e.data });
        }
      });
    }
    source.onerror = () => {
      onError?.();
    };
    return source;
  },
};
