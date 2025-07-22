const { spawn } = require('child_process');
const { createServer } = require('http');

// Start the express server
console.log('Starting LAD TRANSPORTE server...');
const server = spawn('npm', ['run', 'dev'], {
  stdio: 'pipe',
  env: { ...process.env, NODE_ENV: 'development' }
});

server.stdout.on('data', (data) => {
  process.stdout.write(data);
  
  // Check if server is ready
  if (data.toString().includes('serving on port 5000')) {
    console.log('Server ready, launching Electron...');
    
    // Start Electron
    const electron = spawn('electron', ['electron/main.js'], {
      stdio: 'inherit',
      env: { ...process.env, ELECTRON: '1' }
    });

    electron.on('close', () => {
      console.log('Electron closed, shutting down server...');
      server.kill();
      process.exit(0);
    });
  }
});

server.stderr.on('data', (data) => {
  process.stderr.write(data);
});

server.on('close', (code) => {
  console.log(`Server exited with code ${code}`);
  process.exit(code);
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('Shutting down...');
  server.kill();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('Shutting down...');
  server.kill();
  process.exit(0);
});