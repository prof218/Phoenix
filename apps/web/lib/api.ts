const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export async function startSession(userId?: string) {
  const res = await fetch(`${API_URL}/api/session/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  });
  if (!res.ok) throw new Error('Failed to start session');
  return res.json();
}

export async function getSession(id: string) {
  const res = await fetch(`${API_URL}/api/session/${id}`);
  if (!res.ok) throw new Error('Failed to get session');
  return res.json();
}

export async function submitAnswer(id: string, screenId: string, answer: any) {
  const res = await fetch(`${API_URL}/api/session/${id}/answer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ screenId, answer }),
  });
  if (!res.ok) throw new Error('Failed to submit answer');
  return res.json();
}
