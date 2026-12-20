try { process.loadEnvFile('.env'); } catch { /* env vars may come from the shell instead */ }
const { app } = await import('./app.js');
const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`API on http://localhost:${port}`));
