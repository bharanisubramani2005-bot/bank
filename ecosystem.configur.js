// ecosystem.config.js
// PM2 configuration for Precision Editorial Finance Dashboard Backend
// Usage: pm2 start ecosystem.config.js

module.exports = {
    apps: [
        {
            // ── Identity ───────────────────────────────────────
            name: 'precision-editorial',
            script: 'server.js',
            cwd: './',          // run from the project root

            // ── Runtime ───────────────────────────────────────
            node_args: '',            // add --max-old-space-size=512 if needed
            exec_mode: 'fork',        // use 'cluster' + instances:'max' for multi-core
            instances: 1,

            // ── Auto-restart behavior ─────────────────────────
            watch: false,    // set true during development to auto-reload on file change
            ignore_watch: ['node_modules', 'finance.db', 'logs', '*.log'],
            max_restarts: 10,       // give up after 10 crashes in a row
            min_uptime: '5s',     // app must stay up 5s to count as a successful start
            restart_delay: 3000,     // wait 3s before restarting after a crash
            autorestart: true,

            // ── Memory guard ──────────────────────────────────
            max_memory_restart: '256M', // restart if memory exceeds 256 MB

            // ── Environment variables ─────────────────────────
            env: {
                NODE_ENV: 'development',
                PORT: 3000,
            },
            env_production: {
                NODE_ENV: 'production',
                PORT: 3000,
            },

            // ── Logging ───────────────────────────────────────
            log_date_format: 'YYYY-MM-DD HH:mm:ss',
            out_file: './logs/out.log',    // stdout
            error_file: './logs/error.log',  // stderr
            merge_logs: true,                // combine stdout + stderr into one stream
            log_type: 'json',              // structured JSON logs (easier to parse)

            // ── Graceful shutdown ──────────────────────────────
            kill_timeout: 5000,     // give process 5s to finish in-flight requests before SIGKILL
            listen_timeout: 8000,     // wait up to 8s for the app to be ready
            shutdown_with_message: true,
        },
    ],
};