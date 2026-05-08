const BASE_URL = 'https://general-runtime.voiceflow.com';

const apiKey = process.env.VOICEFLOW_API_KEY;
const versionID = process.env.VOICEFLOW_VERSION_ID || 'production';

function headers() {
  return {
    Authorization: apiKey,
    versionID,
    'Content-Type': 'application/json',
  };
}

export async function interact(userId, action) {
  const res = await fetch(`${BASE_URL}/state/user/${userId}/interact`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ action }),
  });
  if (!res.ok) {
    throw new Error(`Voiceflow API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export async function launch(userId) {
  return interact(userId, { type: 'launch' });
}

export async function reset(userId) {
  const res = await fetch(`${BASE_URL}/state/user/${userId}`, {
    method: 'DELETE',
    headers: headers(),
  });
  if (!res.ok) {
    throw new Error(`Voiceflow reset error: ${res.status} ${res.statusText}`);
  }
}

export function extractText(traces) {
  return traces
    .filter((t) => t.type === 'text' || t.type === 'speak')
    .map((t) => t.payload?.message ?? '')
    .join('\n')
    .trim();
}

export function extractChoices(traces) {
  for (const t of traces) {
    if (t.type === 'choice') {
      return t.payload?.buttons?.map((b) => b.name) ?? [];
    }
  }
  return [];
}
