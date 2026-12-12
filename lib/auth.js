import crypto from 'crypto';
import { cookies } from 'next/headers';

const hmac = (s) => crypto.createHmac('sha256', process.env.SESSION_SECRET || '').update(s).digest('hex');
const digest = (s) => crypto.createHash('sha256').update(String(s)).digest();
export const safeEq = (a, b) => crypto.timingSafeEqual(digest(a), digest(b));

export function roleForPassword(pw) {
  if (!pw) return null;
  if (process.env.ADMIN_PASSWORD && safeEq(pw, process.env.ADMIN_PASSWORD)) return 'admin';
  if (process.env.STAFF_PASSWORD && safeEq(pw, process.env.STAFF_PASSWORD)) return 'staff';
  return null;
}
export function makeSession(role) {
  const p = `${role}.${Date.now() + 12 * 3600 * 1000}`;
  return `${p}.${hmac(p)}`;
}
export async function getRole() {
  if (!process.env.SESSION_SECRET) return null;
  const v = (await cookies()).get('sess')?.value;
  if (!v) return null;
  const [role, exp, sig] = v.split('.');
  if (!sig || !safeEq(sig, hmac(`${role}.${exp}`)) || Date.now() > +exp) return null;
  return role === 'admin' || role === 'staff' ? role : null;
}
// min: 'staff' (staff or admin) or 'admin'
export async function need(min = 'staff') {
  const r = await getRole();
  return r && (min === 'staff' || r === 'admin') ? r : null;
}
export const deny = () => Response.json({ error: 'Not authorised' }, { status: 401 });
