export async function POST() {
  const res = Response.json({ ok: true });
  res.headers.append('Set-Cookie', 'sess=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
  return res;
}
