import { AuthRequest } from '../middleware/auth';
import { callService } from './upstream';

export type Account = { name: string; isActive: boolean };

/**
 * Asks accounts who this login belongs to right now. The login token alone is not
 * enough: it stays valid for an hour, even after an admin switches the customer off.
 * Answers null when the account is gone or switched off.
 */
export async function findActiveAccount(req: AuthRequest): Promise<Account | null> {
  const response = await callService('accounts', {
    url: '/api/auth/me',
    headers: { Authorization: req.headers.authorization || '' },
  });
  if (response.status === 200) return response.data?.isActive === false ? null : response.data;
  if (response.status === 404) return null;
  throw new Error(`accounts answered ${response.status} for a valid login`);
}
