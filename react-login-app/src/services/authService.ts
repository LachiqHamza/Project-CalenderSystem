// services/authService.ts
export type UserRole = 'SUPERVISEUR' | 'ENQUETEUR' | 'ADMIN' | 'UNKNOWN';

export interface LoginResponse {
  token: string;
  role: string;
  agentId?: number;
}

export interface LoginResult {
  success: boolean;
  role?: UserRole;
  token?: string;
  username?: string;
  agentId?: number;
  error?: string;
}

export interface UserInfo {
  username: string;
  role: UserRole;
  agentId?: number;
}

class AuthService {
  private token: string | null = null;
  private role: UserRole | null = null;
  private username: string | null = null;
  private agentId: number | null = null;
  private readonly API_URL = 'http://localhost:8070/auth';

  constructor() {
    this.initializeFromStorage();
  }

  private initializeFromStorage(): void {
    this.token = localStorage.getItem('jwtToken');
    this.role = localStorage.getItem('userRole') as UserRole;
    this.username = localStorage.getItem('username');
    
    const storedAgentId = localStorage.getItem('agentId');
    this.agentId = storedAgentId ? parseInt(storedAgentId) : null;
  }

  private normalizeRole(role: string): UserRole {
    switch (role.toUpperCase()) {
      case 'ADMIN': return 'ADMIN';
      case 'SUPERVISEUR': return 'SUPERVISEUR';
      case 'ENQUETEUR': return 'ENQUETEUR';
      default: return 'UNKNOWN';
    }
  }

  async getUsernames(): Promise<string[]> {
    try {
      const response = await fetch(`${this.API_URL}/usernames`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: string[] = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching usernames:', error);
      throw new Error('Unable to fetch usernames');
    }
  }

  async login(username: string, password: string): Promise<LoginResult> {
    try {
      const response = await fetch(`${this.API_URL}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error('Login failed - Invalid credentials');
      }

      const data: LoginResponse = await response.json();

      if (!data.token || !data.role) {
        throw new Error('Invalid response from server');
      }

      const normalizedRole = this.normalizeRole(data.role);

      this.storeAuthData(data.token, normalizedRole, username, data.agentId);

      return {
        success: true,
        role: normalizedRole,
        token: data.token,
        username,
        agentId: data.agentId
      };
    } catch (error) {
      console.error('Login error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Login failed'
      };
    }
  }

  private storeAuthData(token: string, role: UserRole, username: string, agentId?: number): void {
    this.token = token;
    this.role = role;
    this.username = username;
    this.agentId = agentId || null;

    localStorage.setItem('jwtToken', token);
    localStorage.setItem('userRole', role);
    localStorage.setItem('username', username);
    
    if (this.agentId !== null) {
      localStorage.setItem('agentId', this.agentId.toString());
    }
  }

  getAuthHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    return headers;
  }

  async fetchAgentId(): Promise<number | null> {
    if (!this.username || !this.token) return null;

    try {
      const response = await fetch(`http://localhost:8070/api/agents/by-username/${this.username}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
        });

      if (response.ok) {
        const agentData = await response.json();
        if (agentData && agentData.id) {
          this.setAgentId(agentData.id);
          return agentData.id;
        }
      }
      return null;
    } catch (error) {
      console.error('Error fetching agent ID:', error);
      return null;
    }
  }

  setAgentId(agentId: number): void {
    this.agentId = agentId;
    localStorage.setItem('agentId', agentId.toString());
  }

  getCurrentUser(): UserInfo | null {
    if (!this.username || !this.role) return null;
    
    return {
      username: this.username,
      role: this.role,
      agentId: this.agentId || undefined
    };
  }

  getAgentId(): number | null {
    return this.agentId;
  }

  getUserId(): number | null {
    return this.agentId;
  }

  logout(): void {
    this.token = null;
    this.role = null;
    this.username = null;
    this.agentId = null;

    localStorage.removeItem('jwtToken');
    localStorage.removeItem('userRole');
    localStorage.removeItem('username');
    localStorage.removeItem('agentId');
  }

  isAuthenticated(): boolean {
    return !!this.token;
  }

  getToken(): string | null {
    return this.token;
  }

  getRole(): UserRole | null {
    return this.role;
  }

  getUsername(): string | null {
    return this.username;
  }

  hasRole(role: UserRole): boolean {
    return this.role === role;
  }

  async validateToken(): Promise<boolean> {
    if (!this.token) return false;
    try {
      const response = await fetch(`${this.API_URL}/validate`, {
        headers: this.getAuthHeaders(),
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}

export const authService = new AuthService();
export default authService;