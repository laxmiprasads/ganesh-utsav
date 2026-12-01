import { HttpClient } from '@angular/common/http';
import { Injectable, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';

interface LoginResponse {
  token: string;
  tokenType: string;
  username: string;
  role: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = environment.apiUrl;
  private readonly tokenKey = 'ganesh_utsav_token';
  private readonly userKey = 'ganesh_utsav_user';
  private readonly tokenState = signal<string | null>(this.readValidToken());

  readonly isAuthenticated = computed(() => {
    const token = this.tokenState();
    return !!token && !this.isTokenExpired(token);
  });

  constructor(private http: HttpClient, private router: Router) {}

  private readValidToken(): string | null {
    const token = localStorage.getItem(this.tokenKey);
    if (!token || this.isTokenExpired(token)) {
      localStorage.removeItem(this.tokenKey);
      localStorage.removeItem(this.userKey);
      return null;
    }
    return token;
  }

  private isTokenExpired(token: string): boolean {
    try {
      const payloadPart = token.split('.')[1];
      if (!payloadPart) return true;
      const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(base64)) as { exp?: number };
      return typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now();
    } catch {
      return true;
    }
  }

  login(username: string, password: string) {
    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/login`, { username, password }).pipe(
      tap(response => {
        localStorage.setItem(this.tokenKey, response.token);
        localStorage.setItem(this.userKey, response.username);
        this.tokenState.set(response.token);
      })
    );
  }

  register(username: string, password: string) {
    return this.http.post<{ message: string }>(`${this.apiUrl}/auth/register`, { username, password });
  }

  token() {
    const token = this.tokenState();
    if (token && this.isTokenExpired(token)) {
      this.logout();
      return null;
    }
    return token;
  }

  username() {
    return localStorage.getItem(this.userKey) ?? 'committee';
  }

  logout() {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    this.tokenState.set(null);
    this.router.navigateByUrl('/committee/login');
  }
}
