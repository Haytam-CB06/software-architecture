import { Request } from 'express';
import { callService } from './upstream';

/** Records an admin action in insights. Never blocks or fails the admin's own request. */
export function recordAudit(
  req: Request,
  action: string,
  target: string,
  details: Record<string, unknown> = {}
): void {
  callService('insights', {
    method: 'post',
    url: '/api/insights/audit-logs',
    data: { action, target, details },
    headers: { Authorization: req.headers.authorization || '' },
  })
    .then((response) => {
      if (response.status >= 400) console.warn(`audit entry rejected (${response.status}): ${action}`);
    })
    .catch((error: Error) => console.warn(`audit entry lost: ${action}: ${error.message}`));
}
