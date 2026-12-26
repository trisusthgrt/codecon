const express = require('express');
const app = express();
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const ACTIONS = require('./src/Actions');

const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('build'));
app.use((req, res, next) => {
    res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

const userSocketMap = {};
const roomDocuments = new Map();
const languages = new Set([
    'javascript', 'typescript', 'python', 'java', 'csharp', 'php',
    'c', 'cpp', 'go', 'rust', 'sql',
]);
function getAllConnectedClients(roomId) {
    // Map
    return Array.from(io.sockets.adapter.rooms.get(roomId) || []).map(
        (socketId) => {
            return {
                socketId,
                username: userSocketMap[socketId],
            };
        }
    );
}

io.on('connection', (socket) => {
    console.log('socket connected', socket.id);

    socket.on(ACTIONS.JOIN, ({ roomId, username, language, code }) => {
        userSocketMap[socket.id] = username;
        socket.join(roomId);
        if (!roomDocuments.has(roomId)) {
            const initialLanguage = languages.has(language) ? language : 'javascript';
            const drafts = new Map();
            if (typeof code === 'string') drafts.set(initialLanguage, code);
            roomDocuments.set(roomId, { language: initialLanguage, drafts });
        }
        const document = roomDocuments.get(roomId);
        const clients = getAllConnectedClients(roomId);
        const joined = { clients, username, socketId: socket.id };
        socket.to(roomId).emit(ACTIONS.JOINED, joined);
        socket.emit(ACTIONS.JOINED, {
            ...joined,
            document: {
                language: document.language,
                code: document.drafts.get(document.language),
            },
        });
    });

    socket.on(ACTIONS.CODE_CHANGE, ({ roomId, code, language, selectLanguage }) => {
        const document = roomDocuments.get(roomId);
        if (!document || !socket.rooms.has(roomId) || typeof code !== 'string') return;
        const draftLanguage = language ?? document.language;
        if (!languages.has(draftLanguage)) return;

        if (selectLanguage === true) {
            document.language = draftLanguage;
            if (!document.drafts.has(draftLanguage)) document.drafts.set(draftLanguage, code);
            io.to(roomId).emit(ACTIONS.CODE_CHANGE, {
                language: draftLanguage,
                code: document.drafts.get(draftLanguage),
            });
            return;
        }

        document.drafts.set(draftLanguage, code);
        if (draftLanguage === document.language) {
            socket.to(roomId).emit(ACTIONS.CODE_CHANGE, { language: draftLanguage, code });
        }
    });
    

    socket.on(ACTIONS.SYNC_CODE, ({ socketId, code }) => {
        io.to(socketId).emit(ACTIONS.CODE_CHANGE, { code });
    });

    socket.on('disconnecting', () => {
        const rooms = [...socket.rooms];
        rooms.forEach((roomId) => {
            socket.in(roomId).emit(ACTIONS.DISCONNECTED, {
                socketId: socket.id,
                username: userSocketMap[socket.id],
            });
            if (io.sockets.adapter.rooms.get(roomId)?.size === 1) roomDocuments.delete(roomId);
        });
        delete userSocketMap[socket.id];
    });
});

const PORT = process.env.PORT || 3002;
server.listen(PORT, () => console.log(`Listening on port ${PORT}`));
