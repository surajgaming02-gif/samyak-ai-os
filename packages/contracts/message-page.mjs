const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function parseMessagePage(params) {
  const keys = [...params.keys()];
  if (keys.some(k => !['limit','beforeTime','beforeId'].includes(k)) || new Set(keys).size !== keys.length) return null;
  const raw = params.get('limit') ?? '25';
  if (!/^[1-9][0-9]?$|^100$/.test(raw)) return null;
  const time = params.get('beforeTime'), id = params.get('beforeId');
  if ((time === null) !== (id === null)) return null;
  if (time !== null && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/.test(time) || !Number.isFinite(Date.parse(time)) || !uuid.test(id))) return null;
  return {limit:Number(raw), beforeTime:time, beforeId:id};
}
export function shapeMessagePage(rows, limit) {
  const messages = rows.slice(0,limit);
  const last = messages.at(-1);
  return {messages, next: rows.length > limit && last ? {beforeTime:last.createdAt,beforeId:last.id} : null};
}
