export const dynamic = 'force-dynamic';
export async function GET() {
  const has = (k) => !!process.env[k];
  return Response.json({
    KV_REST_API_URL: has('KV_REST_API_URL'),
    KV_REST_API_TOKEN: has('KV_REST_API_TOKEN'),
    SESSION_SECRET: has('SESSION_SECRET'),
    STAFF_PASSWORD: has('STAFF_PASSWORD'),
    ADMIN_PASSWORD: has('ADMIN_PASSWORD'),
  });
}