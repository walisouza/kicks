const scheduleZone = 'America/Sao_Paulo';
const target = 'ACHADINHOS DO WALLIE';
const groupPattern = /^[0-9-]+@g\.us$/;
const dateFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: scheduleZone, dateStyle: 'short', timeStyle: 'short',
});

export function parseScheduleTime(value, now = Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(value + ':00-03:00');
  if (!(date.getTime() > now) || dateFormatter.format(date).replace(' ', 'T') !== value) return null;
  return date.toISOString();
}

function serializedId(value) {
  return typeof value?.id === 'string' ? value.id : value?.id?._serialized;
}

export function findGroup(groups, name) {
  const matches = groups.filter(group =>
    (group?.subject || group?.name)?.trim().toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR')
  ).map(serializedId).filter(id => groupPattern.test(id || ''));
  const ids = new Set(matches);
  return ids.size === 1 ? matches[0] : null;
}

export async function sendScheduledText(request, session, chatId, text, image = null) {
  if (!groupPattern.test(chatId)) return 'failed';
  try {
    let response = image && await request('/api/sendImage', {
      method: 'POST',
      body: JSON.stringify({ session, chatId, file: image, caption: text }),
    });
    if (response && [400, 404, 415, 422].includes(response.status)) {
      await response.body?.cancel();
      response = null;
    }
    response ||= await request('/api/sendText', {
      method: 'POST',
      body: JSON.stringify({ session, chatId, text, linkPreview: true }),
    });
    if (response.status >= 400 && response.status < 500 && response.status !== 408) return 'failed';
    if (!response.ok) return 'review';
    const body = await response.json();
    const id = serializedId(body);
    return typeof id === 'string' && id ? 'sent' : 'review';
  } catch {
    return 'review';
  }
}

export async function findScheduledMessage(request, session, chatId, link, since) {
  if (!groupPattern.test(chatId) || !Number.isFinite(since)) return null;
  const path = '/api/' + encodeURIComponent(session) + '/chats/' + encodeURIComponent(chatId) + '/messages';
  const query = '?limit=20&downloadMedia=false&filter.fromMe=true&filter.timestamp.gte=' + since;
  try {
    const response = await request(path + query);
    if (!response.ok) return null;
    const messages = await response.json();
    if (!Array.isArray(messages)) return null;
    const sent = messages.find(message => {
      const text = message.body || message.caption;
      return message.fromMe && message.ack >= 1 && Number.isFinite(message.timestamp) && message.timestamp >= since &&
        typeof text === 'string' && text.split(/\s+/).includes(link);
    });
    return sent ? new Date(sent.timestamp * 1000).toISOString() : null;
  } catch {
    return null;
  }
}

export function wahaConfig() {
  const { KICKS_WAHA_URL: origin, KICKS_WAHA_KEY: key } = process.env;
  return origin && key ? { origin, key, session: 'default', target } : null;
}

export function wahaRequest(config) {
  return (path, options = {}) => fetch(new URL(path, config.origin), {
    ...options,
    headers: { 'X-Api-Key': config.key, 'Content-Type': 'application/json', ...options.headers },
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });
}

export async function sessionStatus(request, session) {
  const response = await request('/api/sessions/' + encodeURIComponent(session));
  if (response.status === 404) return 'MISSING';
  if (!response.ok) throw new Error('Não foi possível consultar a sessão do WhatsApp.');
  return (await response.json()).status;
}

export async function resolveTarget(request, session, name) {
  const groups = [];
  for (let offset = 0; offset < 1000; offset += 100) {
    const response = await request('/api/' + encodeURIComponent(session) + '/groups?exclude=participants&limit=100&offset=' + offset);
    if (!response.ok) throw new Error('Não foi possível consultar os grupos do WhatsApp.');
    const page = await response.json();
    if (!Array.isArray(page)) throw new Error('O WhatsApp não devolveu a lista de grupos.');
    groups.push(...page);
    if (page.length < 100) return findGroup(groups, name);
  }
  return null;
}

export async function isSameGroup(request, session, chatId, name) {
  if (!groupPattern.test(chatId)) return false;
  const response = await request('/api/' + encodeURIComponent(session) + '/groups/' + encodeURIComponent(chatId) + '?exclude=participants');
  if (response.status === 404) return false;
  if (!response.ok) throw new Error('Não foi possível verificar o destino.');
  return findGroup([await response.json()], name) === chatId;
}
