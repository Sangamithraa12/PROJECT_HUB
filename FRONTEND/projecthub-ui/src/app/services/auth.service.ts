import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, map, timeout, catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private apiUrl = `${environment.apiUrl}/Auth`;







  private currentUserSubject: BehaviorSubject<any>;
  public currentUser: Observable<any>;

  constructor(private http: HttpClient, private router: Router) {
    const savedUser = localStorage.getItem('currentUser');
    console.log('>>> [AUTH SERVICE] Initializing from localStorage:', savedUser ? 'User found' : 'No user found');
    
    let initialUser = {};
    if (savedUser) {
      try {
        initialUser = JSON.parse(savedUser);
        console.log('>>> [AUTH SERVICE] Parsed user has token:', !!(initialUser as any).token);
      } catch (e) {
        console.error('>>> [AUTH SERVICE] Error parsing saved user:', e);
      }
    }
    
    this.currentUserSubject = new BehaviorSubject<any>(initialUser);
    this.currentUser = this.currentUserSubject.asObservable();
  }

  public get currentUserValue(): any {
    return this.currentUserSubject.value;
  }

  login(data: any) {
    console.log('>>> [AUTH SERVICE] Starting login request for:', data.email);
    console.log('>>> [AUTH SERVICE] Target URL:', this.apiUrl + '/login');
    
    return this.http.post<any>(this.apiUrl + '/login', data)
      .pipe(
        timeout(30000), 
        map(user => {
          console.log('>>> [AUTH SERVICE] Success! Received user:', user);
          localStorage.setItem('currentUser', JSON.stringify(user));
          this.currentUserSubject.next(user);
          return user;
        }),
        catchError(err => {
          console.error('>>> [AUTH SERVICE] Login Error Details:', {
            status: err.status,
            statusText: err.statusText,
            name: err.name,
            message: err.message,
            url: err.url,
            error: err.error
          });
          if (err.status === 0) {
             return throwError(() => 'Cannot connect to server. Please check if the API is running at ' + this.apiUrl);
          }
          if (err.name === 'TimeoutError') {
            return throwError(() => 'Request timed out. Please check if the API is running.');
          }
          return throwError(() => err);
        })
      );
  }




  logout() {

    localStorage.removeItem('currentUser');
    this.currentUserSubject.next({});
    this.router.navigate(['/']);
  }

  isLoggedIn(): boolean {
    const user = this.currentUserValue;
    return !!(user && user.token);
  }

  getUserRole(): string {
    const user = this.currentUserValue;

    const role = user?.user?.role || user?.role || '';
    if (!role) return '';

    const normalized = role.toLowerCase();
    if (normalized.includes('admin')) return 'Admin';
    if (normalized.includes('manager')) return 'Manager';
    if (normalized.includes('employee')) return 'Employee';
    return role;
  }

  getUserId(): number {
    const user = this.currentUserValue;
    return user?.user?.id || user?.id || 0;
  }
}

