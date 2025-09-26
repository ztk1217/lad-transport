module.exports = {
  apps: [{
    name: 'lad-transport',
    script: './dist/server.js',
    instances: 1,
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development'
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    // Logs configuration
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    
    // Advanced options
    watch: false, // Don't watch in production
    max_memory_restart: '1G', // Restart if memory exceeds 1GB
    node_args: '--max-old-space-size=1024', // Set Node.js memory limit
    
    // Auto-restart configuration
    autorestart: true,
    max_restarts: 10,
    min_uptime: '10s',
    restart_delay: 4000,
    
    // Environment variables
    merge_logs: true,
    combine_logs: true,
    
    // Kill timeout
    kill_timeout: 5000,
    
    // Monitoring
    pmx: true,
    
    // Post deploy commands
    post_update: ["npm install", "npm run build"]
  }],

  // Deployment configuration (opcional)
  deploy: {
    production: {
      user: 'deploy',
      host: ['your-vps-ip'],
      ref: 'origin/main',
      repo: 'git@github.com:your-username/lad-transport.git',
      path: '/home/deploy/lad-transport',
      'post-deploy': 'npm ci && npm run build && pm2 reload ecosystem.config.js --env production',
      'pre-setup': 'apt update && apt install git -y'
    }
  }
};