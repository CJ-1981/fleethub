import { spawn } from 'child_process';
import { execSync } from 'child_process';

const PORT = 3000;

async function killExisting() {
  try {
    const pid = execSync(`lsof -ti :${PORT}`).toString().trim();
    if (pid) {
      process.kill(Number(pid), 'SIGKILL');
      console.log(`[server-start] Killed existing process on port ${PORT}`);
    }
  } catch {
    // no process on port
  }
}

async function startServer() {
  await killExisting();

  // Ensure standalone build exists
  try {
    execSync('test -f .next/standalone/server.js', { stdio: 'pipe' });
  } catch {
    console.log('[server-start] No standalone build found. Run "npm run build" first.');
    process.exit(1);
  }

  // Copy fresh static assets and db
  execSync('cp -r .next/static .next/standalone/.next/static 2>/dev/null || true');
  execSync('cp -r public .next/standalone/public 2>/dev/null || true');
  execSync('cp -r db .next/standalone/db 2>/dev/null || true');

  const child = spawn('node', ['server.js'], {
    cwd: '.next/standalone',
    env: {
      ...process.env,
      HOSTNAME: '0.0.0.0',
      PORT: String(PORT),
      NODE_ENV: 'test',
    },
    stdio: 'pipe',
  });

  child.stdout?.on('data', (data) => {
    const msg = data.toString();
    if (msg.includes('Ready')) {
      console.log('[server-start] Server is ready');
    }
  });

  child.stderr?.on('data', (data) => {
    console.error(`[server-start] ${data.toString()}`);
  });

  // Cleanup on exit
  process.on('exit', () => { child.kill('SIGKILL'); });
  process.on('SIGINT', () => { child.kill('SIGKILL'); process.exit(0); });
  process.on('SIGTERM', () => { child.kill('SIGKILL'); process.exit(0); });
}

startServer();
