import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, tap } from 'rxjs';
import { User } from '../models/user.model';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiUrl = 'http://localhost:5000/api/auth';
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {
    const lsUser = localStorage.getItem('currentUser');
    if (lsUser) {
      this.currentUserSubject.next(JSON.parse(lsUser));
    }
  }

  register(user: { username: string; email: string; password: string }) {
    return this.http
      .post<User>(`${this.apiUrl}/register`, user)
      .pipe(
        tap((user) => {
          if (user.token) {
            localStorage.setItem('currentUser', JSON.stringify(user));
            this.currentUserSubject.next(user);
          }
        })
      );
  }

  login(credentials: { email: string; password: string }) {
    return this.http
      .post<User>(`${this.apiUrl}/login`, credentials)
      .pipe(
        tap((user) => {
          if (user.token) {
            localStorage.setItem('currentUser', JSON.stringify(user));
            this.currentUserSubject.next(user);
          }
        })
      );
  }


  logout() {
    localStorage.removeItem('currentUser');
    this.currentUserSubject.next(null);
  }

  getToken(): string | null {
    const user = this.currentUserSubject.value;
    return user ? user.token || null : null;
  }

  get currentUser() {
    return this.currentUserSubject.value;
  }
}