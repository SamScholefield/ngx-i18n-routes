import { Injectable, signal } from '@angular/core';
import { Observable, of } from 'rxjs';

export interface AuthUser {
  id: string;
  name: string;
}

// Persist the stub user across page reloads so navigating to a deep link
// (or typing a 404 in the address bar) doesn't drop the session.
const STORAGE_KEY = 'ngx-i18n-routes:stub-user';

function readPersisted(): AuthUser | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    return null;
  }
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthState {
  private readonly _user = signal<AuthUser | null>(readPersisted());
  readonly user = this._user.asReadonly();

  checkAuth(): Observable<AuthUser | null> {
    return of(this._user());
  }

  signIn(name: string): void {
    const user: AuthUser = { id: 'stub', name };
    this._user.set(user);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  }

  signOut(): void {
    this._user.set(null);
    window.localStorage.removeItem(STORAGE_KEY);
  }
}
