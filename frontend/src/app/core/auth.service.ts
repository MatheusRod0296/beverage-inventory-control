import { Injectable, computed, inject, signal } from '@angular/core';
import type { Session } from '@supabase/supabase-js';
import { SUPABASE_CLIENT } from './supabase';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly client = inject(SUPABASE_CLIENT);

  private readonly sessionSignal = signal<Session | null>(null);
  private readonly initializedSignal = signal(false);
  private initPromise: Promise<void> | null = null;

  readonly session = this.sessionSignal.asReadonly();
  readonly user = computed(() => this.sessionSignal()?.user ?? null);
  readonly initialized = this.initializedSignal.asReadonly();

  constructor() {
    this.client.auth.onAuthStateChange((_event, session) => {
      this.sessionSignal.set(session);
      this.initializedSignal.set(true);
    });
  }

  waitForInit(): Promise<void> {
    this.initPromise ??= this.restoreSession();
    return this.initPromise;
  }

  async signIn(email: string, password: string): Promise<void> {
    const { data, error } = await this.client.auth.signInWithPassword({ email, password });
    if (error) {
      throw error;
    }
    this.sessionSignal.set(data.session);
  }

  async signOut(): Promise<void> {
    const { error } = await this.client.auth.signOut();
    if (error) {
      throw error;
    }
    this.sessionSignal.set(null);
  }

  private async restoreSession(): Promise<void> {
    try {
      const { data } = await this.client.auth.getSession();
      this.sessionSignal.set(data.session ?? null);
    } catch {
      this.sessionSignal.set(null);
    } finally {
      this.initializedSignal.set(true);
    }
  }
}

