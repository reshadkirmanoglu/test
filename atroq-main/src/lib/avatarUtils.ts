// src/lib/avatarUtils.ts
// Generates crisp portrait SVG avatars by default and supports custom uploaded photos in localStorage.
import type { User, UserRole } from '../types';

const TEACHER_AVATAR_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
    <rect width="96" height="96" rx="24" fill="#DBEAFE"/>
    <circle cx="48" cy="36" r="18" fill="#FDE68A"/>
    <path d="M29 36c0-13 8-22 19-22s19 9 19 22c-3-7-10-10-19-10s-16 3-19 10z" fill="#1E293B"/>
    <circle cx="42" cy="37" r="2.2" fill="#0F172A"/>
    <circle cx="54" cy="37" r="2.2" fill="#0F172A"/>
    <path d="M43 44c2.5 2.5 7.5 2.5 10 0" stroke="#0F172A" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M20 88c2-16 13-24 28-24s26 8 28 24" fill="#155EEF"/>
    <path d="M41 64l7 9 7-9" fill="#FFFFFF"/>
  </svg>`
)}`;

const STUDENT_AVATAR_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
    <rect width="96" height="96" rx="24" fill="#DCFCE7"/>
    <circle cx="48" cy="37" r="17" fill="#FED7AA"/>
    <path d="M30 34c2-12 10-18 19-18 10 0 17 6 18 18-5-5-11-7-18-7-8 0-14 2-19 7z" fill="#334155"/>
    <circle cx="42" cy="38" r="2.2" fill="#0F172A"/>
    <circle cx="54" cy="38" r="2.2" fill="#0F172A"/>
    <path d="M43 45c2.5 2.2 7.5 2.2 10 0" stroke="#0F172A" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M20 88c2-15 13-23 28-23s26 8 28 23" fill="#059669"/>
  </svg>`
)}`;

const ADMIN_AVATAR_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
    <rect width="96" height="96" rx="24" fill="#E2E8F0"/>
    <circle cx="48" cy="36" r="17" fill="#FDE68A"/>
    <path d="M31 32c2-10 9-16 17-16s15 6 17 16c-5-4-11-6-17-6s-12 2-17 6z" fill="#0F172A"/>
    <circle cx="42" cy="37" r="2.2" fill="#0F172A"/>
    <circle cx="54" cy="37" r="2.2" fill="#0F172A"/>
    <path d="M44 44h8" stroke="#0F172A" stroke-width="2" stroke-linecap="round"/>
    <path d="M20 88c2-16 13-24 28-24s26 8 28 24" fill="#334155"/>
  </svg>`
)}`;

export function getDefaultAvatarForRole(role?: UserRole | string): string {
  if (role === 'student') return STUDENT_AVATAR_SVG;
  if (role === 'admin') return ADMIN_AVATAR_SVG;
  return TEACHER_AVATAR_SVG;
}

export function getUserAvatar(user?: Partial<User> | null): string {
  if (!user) return TEACHER_AVATAR_SVG;
  try {
    if (user.id) {
      const custom = localStorage.getItem(`edunex_avatar_${user.id}`);
      if (custom) return custom;
    }
    if (user.role) {
      const byRole = localStorage.getItem(`edunex_avatar_role_${user.role}`);
      if (byRole) return byRole;
    }
  } catch {}
  return getDefaultAvatarForRole(user.role);
}

export function saveUserAvatar(user: Partial<User>, dataUrl: string): void {
  try {
    if (user.id) localStorage.setItem(`edunex_avatar_${user.id}`, dataUrl);
    if (user.role) localStorage.setItem(`edunex_avatar_role_${user.role}`, dataUrl);
    window.dispatchEvent(new CustomEvent('edunex-avatar-updated'));
  } catch {}
}
