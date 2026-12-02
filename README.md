# TDCDS Cricket

Public website and tournament portal for the Trinco Premier T20 Cricket League.

Deploy on Vercel with Node 22 and apply the migrations in `supabase/migrations` to the intended Supabase project. Set the production variables listed in `.env.example` through Vercel. Use a restricted database login that inherits `tdcds_runtime` for the transaction pooler.

Run `node --experimental-global-webcrypto smoke-test.mjs` with Node 22 and Python 3 to test the tournament workflow locally.
