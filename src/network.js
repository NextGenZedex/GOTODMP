window.MyMP = window.MyMP || {};

(function (MP) {
    var http = require('http');
    var crypto = require('crypto');

    MP.server = null;
    MP.clients = [];
    MP.socket = null;
    MP.myId = localStorage.getItem('gotodmp_my_id') || ('player_' + Math.random().toString(36).substr(2, 9)); try { localStorage.setItem('gotodmp_my_id', MP.myId); } catch (e) {}
    MP.players = {};
    MP.topGames = MP.topGames || [];
    MP.lastIp = null;
    MP.reconnectTimer = null;

    function encodeFrame(str) {
        var payload = new Buffer(str, 'utf8');
        var len = payload.length;
        var header;
        if (len <= 125) {
            header = new Buffer(2); header[0] = 0x81; header[1] = len;
        } else if (len <= 65535) {
            header = new Buffer(4); header[0] = 0x81; header[1] = 126; header.writeUInt16BE(len, 2);
        } else {
            header = new Buffer(10); header[0] = 0x81; header[1] = 127; header.writeUInt32BE(0, 2); header.writeUInt32BE(len, 6);
        }
        return Buffer.concat([header, payload]);
    }

    function decodeFrame(buf) {
        if (buf.length < 2) return null;
        if ((buf[0] & 0x0f) === 8) return { close: true };
        var masked = (buf[1] & 0x80) !== 0;
        var len = buf[1] & 0x7f;
        var offset = 2;
        if (len === 126) { if (buf.length < 4) return null; len = buf.readUInt16BE(2); offset = 4; }
        else if (len === 127) { if (buf.length < 10) return null; len = buf.readUInt32BE(6); offset = 10; }
        var maskKey = null;
        if (masked) { if (buf.length < offset + 4) return null; maskKey = buf.slice(offset, offset + 4); offset += 4; }
        if (buf.length < offset + len) return null;
        var out = new Buffer(len);
        for (var i = 0; i < len; i++) out[i] = masked ? (buf[offset + i] ^ maskKey[i % 4]) : buf[offset + i];
        return { text: out.toString('utf8'), bytesUsed: offset + len };
    }
    MP.startHost = function (port) {
        if (MP.server) return MP.notify('Сеть', 'Сервер уже запущен!');
        var srvPlayers = {};
        var srvGames = (MP.topGames && MP.topGames.length > 0) ? MP.topGames.slice() : [];
                var fsNet = require('fs');
        var mCachePath = 'mods/GOTODMP/market_cache.json';
        var srvHardware = [];
        var srvEngines = []; var srvStores = [];
        try {
            if (fsNet.existsSync(mCachePath)) {
                var mc = JSON.parse(fsNet.readFileSync(mCachePath, 'utf8'));
                if (mc && Array.isArray(mc.hw)) srvHardware = mc.hw;
                if (mc && Array.isArray(mc.eng)) srvEngines = mc.eng;
            }
        } catch (e) {}
        function saveMarketCache() {
            try { fsNet.writeFileSync(mCachePath, JSON.stringify({ hw: srvHardware, eng: srvEngines }), 'utf8'); } catch (e) {}
        }
        var bankPool = 0;
        MP.clients = [];

        var cleanupTimer = setInterval(function () {
            var now = Date.now();
            var changed = false;
            for (var pid in srvPlayers) {
                if (srvPlayers[pid].lastSeen && (now - srvPlayers[pid].lastSeen) > 12000) {
                    delete srvPlayers[pid];
                    changed = true;
                }
            }
            if (changed) broadcast({ type: 'players_update', players: srvPlayers, topGames: srvGames, bank: bankPool });
        }, 5000);

        MP.server = http.createServer(function (req, res) { res.writeHead(200); res.end('GOTODMP'); });

        MP.server.on('error', function (err) {
            clearInterval(cleanupTimer);
            MP.server = null;
            if (err.code === 'EADDRINUSE') {
                MP.updateStatus('Порт ' + port + ' занят! Пробую ' + (port + 1), '#ff9800');
                MP.startHost(port + 1);
            } else {
                alert('Ошибка сервера: ' + err.message);
            }
        });

        MP.server.on('upgrade', function (req, sock) {
            var accept = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
            sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');

            var cObj = { sock: sock, id: null, buf: new Buffer(0), lastCash: null, lastWeek: null };
            MP.clients.push(cObj);

            sock.on('data', function (chunk) {
                cObj.buf = Buffer.concat([cObj.buf, chunk]);
                while (true) {
                    var parsed = decodeFrame(cObj.buf);
                    if (!parsed) break;
                    if (parsed.close) { sock.end(); break; }
                    cObj.buf = cObj.buf.slice(parsed.bytesUsed);
                    try {
                        var msg = JSON.parse(parsed.text);
                        cObj.id = msg.senderId;

                        if (msg.type === 'sync_state') {
                            var sameTimeline = (cObj.lastWeek !== null && msg.data.week >= cObj.lastWeek && (msg.data.week - cObj.lastWeek) <= 4);
                            if (sameTimeline && cObj.lastCash !== null && (msg.data.cash - cObj.lastCash) > 25000000) {
                                broadcast({ type: 'cheat_alert', targetId: cObj.id, name: msg.data.name, safeCash: cObj.lastCash });
                            } else {
                                cObj.lastCash = msg.data.cash;
                            }
                            cObj.lastWeek = msg.data.week;
                            msg.data.lastSeen = Date.now();
                            srvPlayers[cObj.id] = msg.data;
                            broadcast({ type: 'players_update', players: srvPlayers, topGames: srvGames, bank: bankPool });
                        } else if (msg.type === 'global_event' && msg.event === 'unified_start') {
                            bankPool = 0;
                            broadcast({ type: 'players_update', players: srvPlayers, topGames: srvGames, bank: bankPool });
                            broadcast(msg);
                        } else if (msg.type === 'bank_op') {
                            bankPool = Math.max(0, bankPool + msg.delta);
                            broadcast({ type: 'players_update', players: srvPlayers, topGames: srvGames, bank: bankPool });
                            broadcast({ type: 'chat', senderName: 'Фонд', text: msg.senderName + (msg.delta > 0 ? ' внёс $' + msg.delta : ' взял страховку $' + Math.abs(msg.delta)) });
                        } else if (msg.type === 'request_world_sync') {
                            broadcast({ type: 'v6_engines_update', list: srvEngines }); broadcast({ type: 'hw_update', list: srvHardware }); if (MP.autoSyncWorld && MP.broadcastSaveSnapshot) {
                                setTimeout(function () { MP.broadcastSaveSnapshot(true); }, 800);
                            }
                        } else if (msg.type === 'save_chunk') {
                            broadcast(msg);
                                                                        } else if (msg.type === 'v71_store_open') {
                            srvStores = srvStores.filter(function (s) { return s.id !== msg.store.id; });
                            srvStores.unshift(msg.store);
                            broadcast({ type: 'v71_stores_update', list: srvStores, newStore: msg.store }); } else if (msg.type === 'v6_engine_publish') {
                            srvEngines = srvEngines.filter(function (x) { return x.id !== msg.engine.id; });
                            srvEngines.unshift(msg.engine);
                            if (srvEngines.length > 20) srvEngines.length = 20;
                            saveMarketCache(); broadcast({ type: 'v6_engines_update', list: srvEngines, newEng: msg.engine }); } else if (msg.type === 'hw_release') {
                            // Серверная проверка параметров устройства от читерства
                            if (msg.item) {
                                msg.item.power = Math.max(1, Math.min(150, parseInt(msg.item.power, 10) || 1));
                                if (msg.item.score) msg.item.score = Math.max(1.0, Math.min(10.0, parseFloat(msg.item.score))).toFixed(1);
                                srvHardware.unshift(msg.item);
                            }
                            if (srvHardware.length > 25) srvHardware.length = 25;
                            saveMarketCache(); broadcast({ type: 'hw_update', list: srvHardware, newItem: msg.item }); } else if (msg.type === 'game_released') {
                            srvGames.push(msg.gameInfo); if (MP.yearlyGames) MP.yearlyGames.push(msg.gameInfo);
                            srvGames.sort(function (a, b) { return b.score - a.score; });
                            if (srvGames.length > 100) srvGames.length = 100;
                            MP.recentGenres = MP.recentGenres || [];
                            MP.recentGenres.push(msg.gameInfo.genre);
                            if (MP.recentGenres.length > 6) MP.recentGenres.shift();
                            broadcast({ type: 'game_released', gameInfo: msg.gameInfo, topGames: srvGames, recentGenres: MP.recentGenres });
                        } else {
                            broadcast(msg);
                        }
                    } catch (e) {}
                }
            });

            sock.on('close', function () {
                MP.clients = MP.clients.filter(function (c) { return c !== cObj; });
                if (cObj.id && srvPlayers[cObj.id]) {
                    var leftName = srvPlayers[cObj.id].name || 'Игрок';
                    delete srvPlayers[cObj.id];
                    broadcast({ type: 'players_update', players: srvPlayers, topGames: srvGames, bank: bankPool });
                    broadcast({ type: 'player_left_pause', name: leftName });
                }
            });
            sock.on('error', function () {});
        });

        function broadcast(data) {
            var frame = encodeFrame(JSON.stringify(data));
            MP.clients.forEach(function (c) { try { c.sock.write(frame); } catch (e) {} });
        }

        MP.server.listen(port, '0.0.0.0', function () {
            MP.updateStatus('Хост (порт ' + port + ')', '#4caf50');
            MP.connect('localhost', port);
        });
    };
    MP.connect = function (ipInput, defaultPort) {
        if (MP.reconnectTimer) { clearTimeout(MP.reconnectTimer); MP.reconnectTimer = null; }
        if (MP.socket) { try { MP.socket.onclose = null; MP.socket.close(); } catch (e) {} }

        var parts = ipInput.split(':');
        var ip = parts[0] || 'localhost';
        var port = parts[1] ? parseInt(parts[1], 10) : (defaultPort || 8080);
        MP.lastIp = ip + ':' + port;

        MP.socket = new window.WebSocket('ws://' + ip + ':' + port);

        MP.socket.onopen = function () {
            MP.updateStatus('В мире (' + ip + ':' + port + ')', '#4caf50');
            MP.addChat('Мир', 'Вы вошли в мир ' + ip + ':' + port);
            MP.sendSync();
            if (!MP.server) {
                MP.send({ type: 'request_world_sync' });
            }
        };
        MP.socket.onclose = function () {
            MP.updateStatus('Переподключение...', '#ff9800');
            MP.reconnectTimer = setTimeout(function () { MP.connect(MP.lastIp, port); }, 3000);
        };
        MP.socket.onerror = function () {};
        MP.socket.onmessage = function (ev) {
            var msg = JSON.parse(ev.data);
            if (msg.type === 'players_update') {
                MP.players = msg.players || {};
                if (msg.topGames) MP.topGames = msg.topGames;
                if (typeof msg.bank === 'number') MP.bankPool = msg.bank;
                if (MP.renderPlayers) MP.renderPlayers();
                if (!MP.server && typeof GameManager !== 'undefined' && GameManager.company) {
                    var myW = GameManager.company.currentWeek || 1;
                    for (var pid in MP.players) {
                        var pl = MP.players[pid];
                        if (pl.isHost && pl.week && (myW - pl.week) > 6) {
                            // Клиент убежал вперёд Хоста более чем на 6 недель — ставим мягкую паузу ожидания
                            var isP = (typeof GameManager.isPaused === 'function') ? GameManager.isPaused() : Boolean(GameManager.paused);
                            if (!isP && typeof GameManager.togglePause === 'function') {
                                GameManager.togglePause();
                                MP.notify('Синхронизация времени', 'Вы опередили Хоста — пауза до выравнивания недели.');
                            }
                        }
                    }
                }
                if (MP.renderTop) MP.renderTop();
            } else if (msg.type === 'chat') {
                MP.addChat(msg.senderName, msg.text);
            } else if (msg.type === 'request_world_sync') {
                            broadcast({ type: 'v6_engines_update', list: srvEngines }); broadcast({ type: 'hw_update', list: srvHardware }); if (MP.autoSyncWorld && MP.broadcastSaveSnapshot) {
                                setTimeout(function () { MP.broadcastSaveSnapshot(true); }, 800);
                            }
                        } else if (msg.type === 'save_chunk') {
                if (MP.handleSaveChunk) MP.handleSaveChunk(msg);
                                    } else if (msg.type === 'v71_stores_update') {
                MP.digitalStores = msg.list || [];
                if (MP.renderMarket) MP.renderMarket();
                if (msg.newStore && msg.newStore.ownerId !== MP.myId) {
                    MP.notify('Новый цифровой магазин!', msg.newStore.company + ' открыла «' + msg.newStore.name + '» (комиссия ' + msg.newStore.cutPct + '%)');
                } } else if (msg.type === 'v6_engines_update') {
                MP.marketEngines = msg.list || [];
                if (MP.renderMarket) MP.renderMarket();
                if (msg.newEng && msg.newEng.ownerId !== MP.myId) {
                    MP.notify('Новый движок на бирже!', msg.newEng.company + ' опубликовала движок «' + msg.newEng.name + '»');
                } } else if (msg.type === 'hw_update') {
                MP.marketHardware = msg.list || [];
                if (MP.renderHardware) MP.renderHardware();
                if (msg.newItem && msg.newItem.ownerId !== MP.myId) {
                    MP.notify('Новое железо на рынке!', msg.newItem.company + ' выпустила ' + msg.newItem.type + ' «' + msg.newItem.name + '»');
                }
            } else if (msg.type === 'game_released') {
                if (msg.topGames) MP.topGames = msg.topGames;
                if (msg.recentGenres) MP.recentGenres = msg.recentGenres;
                if (MP.renderMarket) MP.renderMarket();
                if (MP.renderTop) MP.renderTop();
                if (MP.onPartnerRelease) MP.onPartnerRelease(msg.gameInfo);
            } else if (msg.type === 'cheat_alert') {
                MP.addChat('Античит', 'Подозрительный скачок капитала у ' + msg.name + '!');
                if (msg.targetId === MP.myId && GameManager.company) {
                    GameManager.company.cash = msg.safeCash;
                    MP.notify('Античит!', 'Обнаружена накрутка! Возвращено ' + MP.fmtMoney(msg.safeCash));
                }
            } else if (msg.type === 'player_left_pause') {
                if (MP.autoPauseOnLeave && typeof GameManager !== 'undefined') {
                    var isP = (typeof GameManager.isPaused === 'function') ? GameManager.isPaused() : Boolean(GameManager.paused);
                    if (!isP && typeof GameManager.togglePause === 'function') GameManager.togglePause();
                    MP.notify('Авто-пауза!', msg.name + ' вышел из сети — игра поставлена на паузу');
                }
                MP.addChat('Сеть', msg.name + ' покинул сессию');
            } else if (msg.type === 'v8_expo_trade') { if (MP.handleExpoTradeMsg) MP.handleExpoTradeMsg(msg); } else if (msg.type === 'v7_world_event') { if (MP.handleWorldEventMsg) MP.handleWorldEventMsg(msg); } else if (msg.type === 'v3_event') { if (MP.handleV3Event) MP.handleV3Event(msg); } else if (msg.type === 'global_event') {
                if (MP.handleGlobalEvent) MP.handleGlobalEvent(msg);
            } else if (msg.type === 'direct_action' && msg.targetId === MP.myId) {
                if (MP.handleAction) MP.handleAction(msg);
            }
        };
    };

    MP.send = function (obj) {
        if (MP.socket && MP.socket.readyState === window.WebSocket.OPEN) {
            obj.senderId = MP.myId;
            obj.senderName = (GameManager && GameManager.company) ? GameManager.company.name : 'Игрок';
            MP.socket.send(JSON.stringify(obj));
        }
    };

    MP.sendSync = function () {
        if (!GameManager || !GameManager.company) return;
        var c = GameManager.company;
        var w = c.currentWeek || 1;
        var devInfo = null;
        if (c.currentGame) {
            var prog = Math.min(100, Math.floor((c.currentGame.progress || 0) * 100));
            devInfo = {
                title: c.currentGame.title,
                genre: c.currentGame.genre ? c.currentGame.genre.name : '',
                progress: prog,
                bugs: c.currentGame.bugs || 0
            };
        }
        MP.send({
            type: 'sync_state',
            data: {
                id: MP.myId, isHost: Boolean(MP.server), name: c.name, cash: c.cash, fans: c.fans, rp: c.researchPoints,
                week: w,
                fw: (MP.state ? MP.state.firewall : 0),
                consoleName: (MP.getMyConsole ? MP.getMyConsole() : null),
                dev: devInfo,
                date: 'Год ' + (Math.floor(w / 48) + 1) + ', Мес ' + (Math.floor((w % 48) / 4) + 1)
            }
        });
    };
})(window.MyMP);