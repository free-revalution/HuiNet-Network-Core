/**
 * Tasks + Fabric Brief HTTP routes.
 */

import type * as http from 'http';
import type { HubHttpHost } from './types';

export async function tryFabricRoutes(
  hub: HubHttpHost,
  req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL,
  p: string
): Promise<boolean> {
  if (p === '/api/tasks' && req.method === 'GET') {
    const to = url.searchParams.get('to') || undefined;
    const from = url.searchParams.get('from') || undefined;
    const status = url.searchParams.get('status') || undefined;
    hub.json(res, 200, {
      tasks: hub.tasks.list({
        to,
        from,
        status: status as never,
        limit: 50,
      }),
      summary: hub.tasks.summary(),
    });
    return true;
  }

  if (p === '/api/tasks' && req.method === 'POST') {
    const body = JSON.parse(await hub.readBody(req)) as {
      from?: string;
      to?: string;
      title?: string;
      description?: string;
      notify?: boolean;
    };
    if (!body.to || !body.title) {
      hub.json(res, 400, { error: 'to and title required' });
      return true;
    }
    const from = body.from || 'ui';
    let messageId: string | undefined;
    if (body.notify !== false) {
      const msg = hub.bus.publish({
        from,
        to: body.to,
        type: 'task_request',
        payload: {
          title: body.title,
          description: body.description,
        },
      });
      messageId = msg.id;
    }
    const task = hub.tasks.create({
      from,
      to: body.to,
      title: body.title,
      description: body.description,
      messageId,
    });
    hub.json(res, 200, task);
    return true;
  }

  const taskMatch = p.match(/^\/api\/tasks\/([^/]+)$/);
  if (taskMatch && req.method === 'GET') {
    const task = hub.tasks.get(decodeURIComponent(taskMatch[1]));
    if (!task) {
      hub.json(res, 404, { error: 'not found' });
      return true;
    }
    hub.json(res, 200, task);
    return true;
  }

  if (taskMatch && req.method === 'POST') {
    const id = decodeURIComponent(taskMatch[1]);
    const body = JSON.parse(await hub.readBody(req)) as {
      status?: string;
      result?: unknown;
      error?: string;
    };
    let task;
    if (body.status === 'completed') {
      task = hub.tasks.complete(id, body.result);
    } else if (body.status === 'failed') {
      task = hub.tasks.fail(id, String(body.error || 'failed'));
    } else if (body.status) {
      task = hub.tasks.update(id, {
        status: body.status as never,
        result: body.result,
        error: body.error,
      });
    } else {
      task = hub.tasks.update(id, {
        result: body.result,
        error: body.error,
      });
    }
    if (body.status === 'completed' || body.status === 'failed') {
      hub.bus.publish({
        from: task.to,
        to: task.from,
        type: 'task_result',
        payload: {
          taskId: task.id,
          status: task.status,
          result: task.result,
          error: task.error,
        },
      });
    }
    hub.json(res, 200, task);
    return true;
  }

  if (p === '/api/brief' && req.method === 'GET') {
    const project = url.searchParams.get('project') || undefined;
    hub.json(res, 200, hub.brief.get({ project }));
    return true;
  }

  if (p === '/api/brief/pin' && req.method === 'POST') {
    const body = JSON.parse(await hub.readBody(req)) as {
      memoryId?: string;
      pinnedBy?: string;
      note?: string;
    };
    if (!body.memoryId) {
      hub.json(res, 400, { error: 'memoryId required' });
      return true;
    }
    hub.json(
      res,
      200,
      hub.brief.pin(body.memoryId, body.pinnedBy || 'ui', body.note)
    );
    return true;
  }

  if (p === '/api/brief/unpin' && req.method === 'POST') {
    const body = JSON.parse(await hub.readBody(req)) as {
      memoryId?: string;
    };
    if (!body.memoryId) {
      hub.json(res, 400, { error: 'memoryId required' });
      return true;
    }
    hub.json(res, 200, hub.brief.unpin(body.memoryId));
    return true;
  }

  if (p === '/api/brief/clear' && req.method === 'POST') {
    hub.json(res, 200, hub.brief.clear());
    return true;
  }

  return false;
}
