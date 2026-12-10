// Authorization headers for /api/ai calls. The server requires a logged-in user
// (admin-only for key/model management), so every AI request must carry the token.
export function aiAuthHeaders(json = true): Record<string, string> {
  const headers: Record<string, string> = json ? { 'Content-Type': 'application/json' } : {};
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('edunex_token') : null;
  if (token && token !== 'offline-token') headers.Authorization = `Bearer ${token}`;
  return headers;
}
