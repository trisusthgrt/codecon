const axios = require('axios');
const express = require('express');

module.exports = function setupProxy(app) {
  if (process.env.REACT_APP_PISTON_URL !== '/api/v2') return;

  const pistonUrl = process.env.PISTON_URL || 'http://127.0.0.1:2000';

  app.post('/api/v2/execute', express.json(), async (req, res) => {
    const host = req.get('Host');
    const origin = req.get('Origin');
    const port = req.socket.localPort;
    const localHosts = [`localhost:${port}`, `127.0.0.1:${port}`, `[::1]:${port}`];

    if (!localHosts.includes(host) || (origin && origin !== `${req.protocol}://${host}`)) {
      return res.sendStatus(403);
    }

    try {
      const response = await axios.post(new URL('/api/v2/execute', pistonUrl).href, req.body, {
        proxy: false,
        timeout: 20000,
        validateStatus: () => true,
      });
      return res.status(response.status).send(response.data);
    } catch {
      return res.status(502).json({ message: 'Could not reach the local Piston code runner.' });
    }
  });
};
