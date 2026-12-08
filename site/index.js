// Entry point for the Lambda Web Function (and for `npm start`).
// The built Astro server is a plain Node HTTP server; it reads HOST and PORT
// from the environment when it is imported.
process.env.HOST = process.env.HOST || '0.0.0.0';
process.env.PORT = process.env.PORT || '3000';

await import('./dist/server/entry.mjs');
