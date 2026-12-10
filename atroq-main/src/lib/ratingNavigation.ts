// src/lib/ratingNavigation.ts
// EDUNEX Reytinq və Monitorinq Səhifələri Naviqasiya və Geri Qayıtma Sistemi (Tələb 5)

import { RatingNavigationState } from '../types/ratings';

const STORAGE_KEY = 'edunex_rating_nav_stack';
const CURRENT_KEY = 'edunex_rating_nav_current';

class RatingNavigationManager {
  private stack: RatingNavigationState[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        this.stack = JSON.parse(saved);
      }
    } catch {
      this.stack = [];
    }
  }

  private saveToStorage() {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(this.stack));
    } catch {}
  }

  /**
   * Yeni səhifəyə keçdikdə cari səhifənin vəziyyətini tarixçəyə əlavə edir
   */
  public push(currentState: RatingNavigationState) {
    if (!currentState.tab) return;
    // Təkrarlanan eyni səhifə vəziyyətlərini ardıcıl yığmırıq
    const last = this.stack[this.stack.length - 1];
    if (!last || last.tab !== currentState.tab || JSON.stringify(last) !== JSON.stringify(currentState)) {
      this.stack.push(currentState);
      if (this.stack.length > 30) {
        this.stack.shift();
      }
      this.saveToStorage();
    }
  }

  /**
   * "← Əvvəlki səhifə" düyməsi vurulduqda əvvəlki səhifənin vəziyyətini qaytarır (Tələb 5)
   */
  public pop(): RatingNavigationState | null {
    if (this.stack.length === 0) {
      this.loadFromStorage();
    }
    const popped = this.stack.pop() || null;
    this.saveToStorage();
    return popped;
  }

  /**
   * Tarixçədə əvvəlki səhifənin olub-olmadığını yoxlayır
   */
  public hasPrevious(): boolean {
    return this.stack.length > 0;
  }

  /**
   * Tarixçəni sıfırlayır
   */
  public clear() {
    this.stack = [];
    sessionStorage.removeItem(STORAGE_KEY);
  }

  /**
   * Cari aktiv vəziyyəti saxlayır
   */
  public setCurrent(state: RatingNavigationState) {
    try {
      sessionStorage.setItem(CURRENT_KEY, JSON.stringify(state));
    } catch {}
  }

  public getCurrent(): RatingNavigationState | null {
    try {
      const cur = sessionStorage.getItem(CURRENT_KEY);
      return cur ? JSON.parse(cur) : null;
    } catch {
      return null;
    }
  }
}

export const ratingNav = new RatingNavigationManager();
