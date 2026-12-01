/**
 * Shared context / memory HTTP routes.
 */

import type * as http from 'http';
import { importSessions } from '../../context';
import { linksOf } from '../../context/links';
import type { HubHttpHost } from './types';

export async function tryContextRoutes(
  hub: HubHttpHost,
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL,
  p: string
): Promise<boolean> {
  if (p === '/api/context' && req.method === 'GET') {
    const project = url.searchParams.get('project') || undefined;
    const q = url.searchParams.get('q');
    const entries = q
      ? hub.context.search(q, 20, { project })
      : hub.context.list({ project, limit: 100 });
    hub.json(res, 200, {
      memories: entries.map((m) => ({
        ...m,
        links: linksOf(m),
      })),
    });
    return true;
  }

  if (p === '/api/context' && req.method === 'POST') {
    const body = JSON.parse(await hub.readBody(req));
    const entry = hub.context.upsert(body);
    hub.json(res, 200, { ...entry, links: linksOf(entry) });
    return true;
  }

  const ctxRelated = p.match(/^\/api\/context\/([^/]+)\/related$/);
  if (ctxRelated && req.method === 'GET') {
    const id = decodeURIComponent(ctxRelated[1]);
    const seed = hub.context.get(id);
    if (!seed) {
      hub.json(res, 404, { error: 'not found' });
      return true;
    }
    const related = hub.context.related(id);
    hub.json(res, 200, {
      memory: { ...seed, links: linksOf(seed) },
      related: related.map((r) => ({
        ...r.memory,
        links: linksOf(r.memory),
        via: r.via,
        score: r.score,
      })),
    });
    return true;
  }

  const ctxDel = p.match(/^\/api\/context\/([^/]+)$/);
  if (ctxDel && req.method === 'DELETE') {
    const id = decodeURIComponent(ctxDel[1]);
    const ok = hub.context.delete(id);
    hub.json(res, ok ? 200 : 404, ok ? { deleted: id } : { error: 'not found' });
    return true;
  }

  if (p === '/api/context/import' && req.method === 'POST') {
    const body = JSON.parse(await hub.readBody(req));
    const result = await importSessions({
      from: body.from,
      project: body.project,
      limit: body.limit,
      store: hub.context,
    });
    hub.json(res, 200, result);
    return true;
  }

  if (p === '/api/context/migrate' && req.method === 'POST') {
    const body = JSON.parse(await hub.readBody(req));
    hub.json(res, 200, hub.context.migrate(body));
    return true;
  }

  return false;
}
