const path = require('node:path');
const express = require('express');

function createApp({ frontendBuildDir = path.join(__dirname, '../build') } = {}) {
    const app = express();
    const buildDir = path.resolve(frontendBuildDir);
    app.disable('x-powered-by');

    app.get('/healthz', (_req, res) => res.json({ status: 'ok' }));
    app.use(express.static(buildDir));
    app.get(['/', '/editor/:roomId'], (_req, res, next) => {
        res.sendFile(path.join(buildDir, 'index.html'), (error) => {
            if (error?.code === 'ENOENT') return next();
            if (error) return next(error);
        });
    });

    return app;
}

module.exports = { createApp };
