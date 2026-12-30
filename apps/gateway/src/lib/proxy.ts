import { AxiosResponse, Method } from 'axios';
import { Request, RequestHandler, Response } from 'express';
import { ServiceName } from '../config';
import { recordAudit } from './audit';
import { callService } from './upstream';

type AuditEntry = { action: string; target: string; details?: Record<string, unknown> };

export type ForwardOptions = {
  service: ServiceName;
  /** Path on the service. Defaults to the path the client asked for. */
  path?: string | ((req: Request) => string);
  method?: Method;
  /** Extra query values added by the gateway. */
  params?: Record<string, unknown>;
  /** Written to the audit log when the service answers with success. */
  audit?: (req: Request, response: AxiosResponse) => AuditEntry;
};

const FORWARDED_HEADERS = ['authorization', 'x-voter-key'];

/** The path the client asked for, without a trailing slash (services treat that as another URL). */
const originalPath = (req: Request): string => (req.baseUrl + req.path).replace(/\/+$/, '');

/** Copies status, body and the pagination header from a service to the client. */
export function sendUpstream(res: Response, upstream: AxiosResponse): void {
  const total = upstream.headers?.['x-total-count'];
  if (total != null) res.setHeader('X-Total-Count', String(total));
  res.status(upstream.status);
  if (upstream.status === 204 || upstream.data === '' || upstream.data == null) res.end();
  else res.json(upstream.data);
}

/** Builds a route handler that passes the request on to one service. */
export function forward(options: ForwardOptions): RequestHandler {
  return async (req, res, next) => {
    try {
      const { path } = options;
      const headers: Record<string, string> = {};
      for (const name of FORWARDED_HEADERS) {
        const value = req.headers[name];
        if (typeof value === 'string') headers[name] = value;
      }
      const upstream = await callService(options.service, {
        method: options.method ?? (req.method as Method),
        url: typeof path === 'function' ? path(req) : path ?? originalPath(req),
        params: { ...req.query, ...options.params },
        data: ['GET', 'HEAD', 'DELETE'].includes(req.method) ? undefined : req.body,
        headers,
      });
      if (options.audit && upstream.status >= 200 && upstream.status < 300) {
        const entry = options.audit(req, upstream);
        recordAudit(req, entry.action, entry.target, entry.details);
      }
      sendUpstream(res, upstream);
    } catch (error) {
      next(error);
    }
  };
}
