const ROOM_EVENTS = require('./events');
const { createRoomStore } = require('./roomStore');

const ROOM_PREFIX = 'room:';
const isNonemptyString = (value) => typeof value === 'string' && value.trim().length > 0;

function registerRoomHandlers(io) {
    const store = createRoomStore();

    io.on('connection', (socket) => {
        socket.on(ROOM_EVENTS.JOIN, (payload) => {
            const { roomId, username, language, code } = payload ?? {};
            if (!isNonemptyString(roomId) || !isNonemptyString(username)) return;

            const channel = ROOM_PREFIX + roomId;
            socket.data.username = username;
            socket.join(channel);
            const document = store.join(channel, { language, code });
            const clients = [...io.sockets.adapter.rooms.get(channel)].map((socketId) => ({
                socketId,
                username: io.sockets.sockets.get(socketId).data.username,
            }));

            const joined = { clients, username, socketId: socket.id };
            socket.to(channel).emit(ROOM_EVENTS.JOINED, joined);
            socket.emit(ROOM_EVENTS.JOINED, { ...joined, document });
        });

        socket.on(ROOM_EVENTS.CODE_CHANGE, (payload) => {
            const { roomId, code, language, selectLanguage } = payload ?? {};
            if (!isNonemptyString(roomId)) return;
            const channel = ROOM_PREFIX + roomId;
            if (!socket.rooms.has(channel)) return;

            const update = store.update(channel, { code, language, selectLanguage });
            if (!update) return;
            const recipients = update.includeSender ? io.to(channel) : socket.to(channel);
            recipients.emit(ROOM_EVENTS.CODE_CHANGE, update.document);
        });

        socket.on(ROOM_EVENTS.SYNC_CODE, (payload) => {
            const { socketId, code } = payload ?? {};
            if (typeof socketId !== 'string' || typeof code !== 'string') return;
            const target = io.sockets.sockets.get(socketId);
            if (!target) return;
            const sharesRoom = [...socket.rooms].some((channel) =>
                channel.startsWith(ROOM_PREFIX) && target.rooms.has(channel)
            );
            if (sharesRoom) target.emit(ROOM_EVENTS.CODE_CHANGE, { code });
        });

        socket.on('disconnecting', () => {
            for (const channel of socket.rooms) {
                if (!channel.startsWith(ROOM_PREFIX)) continue;
                socket.to(channel).emit(ROOM_EVENTS.DISCONNECTED, {
                    socketId: socket.id,
                    username: socket.data.username,
                });
                if (io.sockets.adapter.rooms.get(channel)?.size === 1) store.remove(channel);
            }
        });
    });
}

module.exports = { registerRoomHandlers };
