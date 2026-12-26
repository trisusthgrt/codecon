const http = require('node:http');
const { Server } = require('socket.io');
const { createApp } = require('./src/app');
const { registerRoomHandlers } = require('./src/rooms/roomSocketHandlers');

function createServer(options) {
    const server = http.createServer(createApp(options));
    const io = new Server(server);
    registerRoomHandlers(io);
    return { server, io };
}

if (require.main === module) {
    const port = Number(process.env.PORT ?? 3002);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('PORT must be an integer between 1 and 65535.');
    }

    const { server, io } = createServer({
        frontendBuildDir: process.env.FRONTEND_BUILD_DIR || undefined,
    });
    const shutdown = () => io.close();
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
    server.listen(port, () => console.log(`Listening on port ${port}`));
}

module.exports = { createServer };
