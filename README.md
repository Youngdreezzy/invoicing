# Adolak Invoicing

Invoice and Proforma generator. Next.js on Vercel, Upstash Redis, PDFs built server-side with pdf-lib.

## Deploy
1. Create a free Redis database at upstash.com. Copy its REST URL and REST token.
2. Push this folder to a private GitHub repo and import it in Vercel.
3. Add these environment variables in Vercel (Project > Settings > Environment Variables):
   - UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN
   - STAFF_PASSWORD (create, edit, download documents)
   - ADMIN_PASSWORD (staff rights plus Admin settings)
   - SESSION_SECRET (any long random string, 32+ characters)
4. Deploy. Open the site, sign in with the admin password and review Admin > Settings.

## Local
Copy `.env.example` to `.env.local`, fill it in, then `npm install && npm run dev`.

## Notes
- Proforma numbers start at 7000, invoices at 8000, each with its own atomic counter.
- Admin can set the next number for either type. A number already used is never reissued.
- Tax: tick "Apply VAT / SVC" on a document, then tick VAT and SVC per line.
- Keep the repo private. Bank details and the signature are stored in your Upstash database.
