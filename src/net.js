window.GOTODMP = window.GOTODMP || {};

(function (App) {
    var http = require('http');
    var crypto = require('crypto');
    var fs = require('fs');
    var zlib = require('zlib');

    var Net = App.Net;
    Net.server = null;
    Net.clients = [];
    Net.socket = null;
    Net.lastIp = null;
    Net.reconnectTimer = null;
    Net.autoPauseOnLeave = true;

    var pendingAcks = {};
    var processedMsgIds = {};

    function encodeFrame(str) {
        var payload = new Buffer(str, 'utf8');
        var len = payload.length;
        var header;
        if (len <= 125) { header = new Buffer(2); header[0] = 0x81; header[1] = len; }
        else if (len <= 65535) { header = new Buffer(4); header[0] = 0x81; header[1] = 126; header.writeUInt16BE(len, 2); }
        else { header = new Buffer(10); header[0] = 0x81; header[1] = 127; header.writeUInt32BE(0, 2); header.writeUInt32BE(len, 6); }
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

    Net.startHost = function (port) {
        if (Net.server) return App.toast(App.t('toastInfo'), 'Сервер уже запущен!', 'info');
        var worldFile = 'mods/GOTODMP/world_state.json';
        var srvState = {
            players: {}, topGames: [], engines: [], stores: [], hardware: [],
            bankPool: 0, stockMults: {}, sharesLedger: {}, balances: {}, worldYear: 1979
        };
        try {
            if (fs.existsSync(worldFile)) {
                var loaded = JSON.parse(fs.readFileSync(worldFile, 'utf8'));
                if (loaded) {
                    srvState.topGames = loaded.topGames || [];
                    srvState.engines = loaded.engines || [];
                    srvState.stores = loaded.stores || [];
                    srvState.hardware = loaded.hardware || [];
                    srvState.bankPool = loaded.bankPool || 0;
                    srvState.stockMults = loaded.stockMults || {};
                    srvState.sharesLedger = loaded.sharesLedger || {};
                }
            }
        } catch (e) {}

        function saveSrvWorld() {
            var snap = {
                topGames: srvState.topGames, engines: srvState.engines, stores: srvState.stores,
                hardware: srvState.hardware, bankPool: srvState.bankPool, stockMults: srvState.stockMults,
                sharesLedger: srvState.sharesLedger
            };
            fs.writeFile(worldFile, JSON.stringify(snap), 'utf8', function () {});
        }

        function broadcast(data) {
            var frame = encodeFrame(JSON.stringify(data));
            Net.clients.forEach(function (c) { try { c.sock.write(frame); } catch (e) {} });
        }

        function computeWorldYear() {
            var sum = 0, cnt = 0;
            for (var pid in srvState.players) {
                var w = srvState.players[pid].week || 1;
                sum += 1979 + Math.floor((w - 1) / 48);
                cnt++;
            }
            srvState.worldYear = cnt > 0 ? Math.floor(sum / cnt) : 1979;
        }

        function syncAllState() {
            computeWorldYear();
            broadcast({
                type: 'world_sync', players: srvState.players, topGames: srvState.topGames,
                engines: srvState.engines, stores: srvState.stores, hardware: srvState.hardware,
                bankPool: srvState.bankPool, stockMults: srvState.stockMults,
                sharesLedger: srvState.sharesLedger, balances: srvState.balances, worldYear: srvState.worldYear, worldEvent: srvState.worldEvent
            });
        }

        function getSoldSum(targetId) {
            var book = srvState.sharesLedger[targetId] || {};
            var s = 0;
            for (var k in book) s += (book[k] || 0);
            return s;
        }
        Net.clients = [];
                var lastAwardYear = 1979;
        var eventsPool = [
            { id: 'rpg_boom', title: '🔥 Бум RPG-игр (+30% к хайпу)' },
            { id: 'chip_shortage', title: '⚠️ Дефицит чипов (выпуск железа ×2)' },
            { id: 'rnd_grant', title: '💡 Госгрант на R&D (скидка на исследования)' }
        ];
        var cleanupTimer = setInterval(function () {
            var now = Date.now(), changed = false;
            for (var pid in srvState.players) {
                if (srvState.players[pid].lastSeen && (now - srvState.players[pid].lastSeen) > 15000) {
                    delete srvState.players[pid]; changed = true;
                }
            }
            if (srvState.worldYear > lastAwardYear && srvState.topGames.length > 0) {
                lastAwardYear = srvState.worldYear;
                var best = srvState.topGames[0];
                if (best && best.ownerId) {
                    srvState.stockMults[best.ownerId] = Math.min(4.0, Number(((srvState.stockMults[best.ownerId] || 1.0) * 1.15).toFixed(2)));
                    broadcast({ type: 'direct_action', targetId: best.ownerId, senderName: 'GDT Awards', action: 'award_win', cat: 'Игра года (' + best.title + ')' });
                    broadcast({ type: 'chat', senderName: '🏆 GDT Awards', text: 'Премия ' + lastAwardYear + ' г.: «' + best.title + '» (' + best.company + ') признана Игрой года!' });
                }
                if (lastAwardYear % 3 === 0) {
                    srvState.worldEvent = eventsPool[Math.floor(Math.random() * eventsPool.length)];
                    broadcast({ type: 'chat', senderName: '🌍 Мировой тренд', text: srvState.worldEvent.title });
                }
                changed = true;
            }
            if (changed) syncAllState();
        }, 5000);

        Net.server = http.createServer(function (req, res) { res.writeHead(200); res.end('GOTODMP v9.1'); });
        Net.server.on('error', function (err) {
            clearInterval(cleanupTimer); Net.server = null;
            if (err.code === 'EADDRINUSE') Net.startHost(port + 1);
            else App.toast(App.t('toastErr'), err.message, 'err');
        });
        Net.server.on('upgrade', function (req, sock) {
            var accept = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
            sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');

            var cObj = { sock: sock, id: null, buf: new Buffer(0), lastCash: null, lastWeek: null, lastReleaseTs: 0 };
            Net.clients.push(cObj);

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
                            var curSrvBal = srvState.balances[cObj.id];
                            if (typeof curSrvBal !== 'number') {
                                srvState.balances[cObj.id] = msg.data.cash;
                            } else {
                                var delta = msg.data.cash - curSrvBal;
                                var sameEra = (cObj.lastWeek !== null && msg.data.week >= cObj.lastWeek && (msg.data.week - cObj.lastWeek) <= 6);
                                if (sameEra && delta > 50000000) {
                                    broadcast({ type: 'cheat_alert', targetId: cObj.id, name: msg.data.name, safeCash: curSrvBal });
                                    msg.data.cash = curSrvBal;
                                } else {
                                    srvState.balances[cObj.id] = msg.data.cash;
                                }
                            }
                            cObj.lastCash = srvState.balances[cObj.id];
                            cObj.lastWeek = msg.data.week;
                            msg.data.lastSeen = Date.now();
                            srvState.players[cObj.id] = msg.data;
                            syncAllState();
                        } else if (msg.type === 'ledger_tx') {
                            var amt = parseInt(msg.delta, 10) || 0;
                            if (typeof srvState.balances[cObj.id] === 'number') {
                                srvState.balances[cObj.id] = Math.max(0, srvState.balances[cObj.id] + amt);
                            }
                            saveSrvWorld(); syncAllState();
                        } else if (msg.type === 'share_tx') {
                            var tid = msg.targetId;
                            if (!srvState.sharesLedger[tid]) srvState.sharesLedger[tid] = {};
                            if (msg.op === 'buy') {
                                var pct = Math.min(80, Math.max(0, parseInt(msg.deltaPct, 10) || 0));
                                if (getSoldSum(tid) + pct <= 80) {
                                    srvState.sharesLedger[tid][cObj.id] = (srvState.sharesLedger[tid][cObj.id] || 0) + pct;
                                    broadcast({ type: 'direct_action', targetId: tid, senderId: cObj.id, senderName: msg.senderName, action: 'share_sold_notice', amount: msg.price, pct: pct });
                                }
                            } else if (msg.op === 'sell') {
                                var spct = Math.max(0, parseInt(msg.deltaPct, 10) || 0);
                                var cur = srvState.sharesLedger[tid][cObj.id] || 0;
                                srvState.sharesLedger[tid][cObj.id] = Math.max(0, cur - spct);
                            } else if (msg.op === 'trade_grant') {
                                var tpct = Math.min(80, Math.max(0, parseInt(msg.deltaPct, 10) || 0));
                                if (getSoldSum(tid) + tpct <= 80) {
                                    srvState.sharesLedger[tid][msg.buyerId] = (srvState.sharesLedger[tid][msg.buyerId] || 0) + tpct;
                                    broadcast({ type: 'direct_action', targetId: msg.buyerId, senderId: cObj.id, senderName: msg.senderName, action: 'trade_accepted', giveCash: msg.giveCash, wantCash: msg.wantCash });
                                }
                            }
                            saveSrvWorld(); syncAllState();
                        } else if (msg.type === 'bank_op') {
                            srvState.bankPool = Math.max(0, srvState.bankPool + (parseInt(msg.delta, 10) || 0));
                            saveSrvWorld(); syncAllState();
                            broadcast({ type: 'chat', senderName: 'Фонд', text: msg.senderName + (msg.delta > 0 ? ' внёс ' + App.fmtMoney(msg.delta) : ' снял ' + App.fmtMoney(Math.abs(msg.delta))) });
                        } else if (msg.type === 'publish_engine') {
                            srvState.engines = srvState.engines.filter(function (x) { return x.id !== msg.engine.id; });
                            srvState.engines.unshift(msg.engine);
                            saveSrvWorld(); syncAllState();
                        } else if (msg.type === 'publish_store') {
                            srvState.stores = srvState.stores.filter(function (x) { return x.id !== msg.store.id; });
                            srvState.stores.unshift(msg.store);
                            saveSrvWorld(); syncAllState();
                        } else if (msg.type === 'hw_release') {
                            if (msg.item) {
                                msg.item.power = Math.max(1, Math.min(250, parseInt(msg.item.power, 10) || 1));
                                srvState.hardware.unshift(msg.item);
                                if (srvState.hardware.length > 30) srvState.hardware.length = 30;
                            }
                            saveSrvWorld(); syncAllState();
                        } else if (msg.type === 'game_released') {
                            var now = Date.now();
                            if ((now - cObj.lastReleaseTs) < 12000) return;
                            cObj.lastReleaseTs = now;
                            var sc = Math.max(1.0, Math.min(10.0, parseFloat(msg.gameInfo.score) || 5.0));
                            msg.gameInfo.score = sc.toFixed(1);
                            msg.gameInfo.ownerId = cObj.id;

                            srvState.topGames.push(msg.gameInfo);
                            srvState.topGames.sort(function (a, b) { return parseFloat(b.score) - parseFloat(a.score); });
                            if (srvState.topGames.length > 50) srvState.topGames.length = 50;

                            var curM = srvState.stockMults[cObj.id] || 1.0;
                            if (sc >= 8.5) curM = Math.min(4.0, curM * 1.25);
                            else if (sc >= 7.0) curM = Math.min(4.0, curM * 1.08);
                            else if (sc < 5.0) curM = Math.max(0.4, curM * 0.80);
                            srvState.stockMults[cObj.id] = Number(curM.toFixed(2));

                            var holders = srvState.sharesLedger[cObj.id] || {};
                            var yrMult = srvState.worldYear >= 2010 ? 9.5 : (srvState.worldYear >= 2002 ? 5.0 : (srvState.worldYear >= 1994 ? 2.5 : (srvState.worldYear >= 1986 ? 1.5 : 1.0)));
                            for (var holderId in holders) {
                                var pct = holders[holderId] || 0;
                                if (pct > 0 && holderId !== cObj.id && sc >= 5.0) {
                                    var divAmt = Math.floor(15000 * yrMult * (sc / 5.0) * (pct / 100));
                                    if (divAmt > 0) {
                                        broadcast({ type: 'direct_action', targetId: holderId, senderId: cObj.id, senderName: msg.gameInfo.company, action: 'dividend_payout', amount: divAmt, share: pct, gameTitle: msg.gameInfo.title });
                                    }
                                }
                            }
                            saveSrvWorld(); syncAllState();
                        } else if (msg.type === 'global_event' && msg.event === 'unified_start') {
                            srvState.bankPool = 0; srvState.stockMults = {}; srvState.sharesLedger = {};
                            saveSrvWorld(); syncAllState(); broadcast(msg);
                        } else {
                            broadcast(msg);
                        }
                    } catch (e) {}
                }
            });

            sock.on('close', function () {
                Net.clients = Net.clients.filter(function (c) { return c !== cObj; });
                if (cObj.id && srvState.players[cObj.id]) {
                    var leftName = srvState.players[cObj.id].name || 'Игрок';
                    delete srvState.players[cObj.id];
                    syncAllState();
                    broadcast({ type: 'player_left', name: leftName });
                }
            });
            sock.on('error', function () {});
        });

        Net.server.listen(port, '0.0.0.0', function () {
            if (App.UI.setStatus) App.UI.setStatus(App.t('host') + ' :' + port, '#66bb6a');
            Net.connect('localhost', port);
        });
    };
    Net.connect = function (ipInput, defaultPort) {
        if (Net.reconnectTimer) { clearTimeout(Net.reconnectTimer); Net.reconnectTimer = null; }
        if (Net.socket) { try { Net.socket.onclose = null; Net.socket.close(); } catch (e) {} }

        var parts = String(ipInput || 'localhost').split(':');
        var ip = parts[0] || 'localhost';
        var port = parts[1] ? parseInt(parts[1], 10) : (defaultPort || 8080);
        Net.lastIp = ip + ':' + port;

        Net.socket = new window.WebSocket('ws://' + ip + ':' + port);
        Net.socket.onopen = function () {
            if (App.UI.setStatus) App.UI.setStatus(App.t('online') + ' (' + ip + ')', '#66bb6a');
            if (App.UI.addChat) App.UI.addChat('Сеть', 'Подключено к ' + ip + ':' + port);
            Net.sendSync();
        };
        Net.socket.onclose = function () {
            if (App.UI.setStatus) App.UI.setStatus('Реконнект...', '#ffa726');
            Net.reconnectTimer = setTimeout(function () { Net.connect(Net.lastIp, port); }, 3000);
        };
        Net.socket.onerror = function () {};
        Net.socket.onmessage = function (ev) {
            var msg = JSON.parse(ev.data);
            if (msg.type === 'ack' && msg.targetId === App.State.myId && pendingAcks[msg.ackId]) {
                clearInterval(pendingAcks[msg.ackId].timer); delete pendingAcks[msg.ackId]; return;
            }
            if (msg.requireAck && msg.targetId === App.State.myId && msg.msgId) {
                Net.send({ type: 'ack', targetId: msg.senderId, ackId: msg.msgId });
                if (processedMsgIds[msg.msgId]) return;
                processedMsgIds[msg.msgId] = true;
            }

            if (msg.type === 'world_sync') {
                App.State.players = msg.players || {};
                App.State.topGames = msg.topGames || [];
                App.State.engines = msg.engines || [];
                App.State.stores = msg.stores || [];
                App.State.hardware = msg.hardware || [];
                App.State.bankPool = msg.bankPool || 0;
                App.State.stockMults = msg.stockMults || {};
                App.State.sharesLedger = msg.sharesLedger || {}; App.State.srvBalances = msg.balances || {};
                App.State.worldYear = msg.worldYear || 1979; App.State.worldEvent = msg.worldEvent || null;
                for (var tid in App.State.sharesLedger) {
                    App.State.shares[tid] = App.State.sharesLedger[tid][App.State.myId] || 0;
                }
                if (App.HW.syncConsoles) App.HW.syncConsoles();
                if (App.UI.refreshAll) App.UI.refreshAll();
            } else if (msg.type === 'chat') {
                if (App.UI.addChat) App.UI.addChat(msg.senderName, msg.text);
            } else if (msg.type === 'cheat_alert') {
                if (App.UI.addChat) App.UI.addChat('Античит', 'Подозрительный скачок капитала у ' + msg.name);
                if (msg.targetId === App.State.myId && GameManager.company) {
                    GameManager.company.cash = msg.safeCash;
                    App.toast('Античит', 'Капитал откачен до ' + App.fmtMoney(msg.safeCash), 'err');
                }
            } else if (msg.type === 'player_left') {
                if (Net.autoPauseOnLeave && typeof GameManager !== 'undefined') {
                    var isP = (typeof GameManager.isPaused === 'function') ? GameManager.isPaused() : Boolean(GameManager.paused);
                    if (!isP && typeof GameManager.togglePause === 'function') GameManager.togglePause();
                    App.toast('Авто-пауза', msg.name + ' вышел из сети — игра на паузе', 'info');
                }
            } else if (msg.type === 'global_event') {
                if (App.Eco.handleGlobalEvent) App.Eco.handleGlobalEvent(msg);
            } else if (msg.type === 'direct_action' && msg.targetId === App.State.myId) {
                if (App.Eco.handleDirectAction) App.Eco.handleDirectAction(msg);
            } else if (msg.type === 'save_chunk') {
                Net.handleSaveChunk(msg);
            }
        };
    };
    Net.send = function (obj) {
        if (Net.socket && Net.socket.readyState === window.WebSocket.OPEN) {
            obj.senderId = App.State.myId;
            obj.senderName = (typeof GameManager !== 'undefined' && GameManager.company) ? GameManager.company.name : 'Игрок';
            Net.socket.send(JSON.stringify(obj));
        }
    };

    Net.sendReliable = function (obj) {
        obj.requireAck = true;
        obj.msgId = 'm_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
        Net.send(obj);
        var entry = {
            attempts: 0,
            timer: setInterval(function () {
                entry.attempts++;
                if (entry.attempts > 10) { clearInterval(entry.timer); delete pendingAcks[obj.msgId]; return; }
                Net.send(obj);
            }, 2000)
        };
        pendingAcks[obj.msgId] = entry;
    };

    Net.sendSync = function () {
        if (typeof GameManager === 'undefined' || !GameManager.company) return;
        var c = GameManager.company, w = c.currentWeek || 1, devInfo = null;
        if (c.currentGame) {
            devInfo = {
                title: c.currentGame.title, genre: c.currentGame.genre ? c.currentGame.genre.name : '',
                progress: Math.min(100, Math.floor((c.currentGame.progress || 0) * 100)), bugs: c.currentGame.bugs || 0
            };
        }
        Net.send({
            type: 'sync_state',
            data: {
                id: App.State.myId, isHost: Boolean(Net.server), name: c.name, cash: c.cash, fans: c.fans, rp: c.researchPoints, fw: App.State.firewall || 0,
                week: w, consoleName: App.HW.getMyConsole ? App.HW.getMyConsole() : null,
                dev: devInfo, date: 'Год ' + (Math.floor((w - 1) / 48) + 1) + ', Нед ' + (((w - 1) % 48) + 1)
            }
        });
    };

        var incomingChunks = {};
    Net.broadcastSaveSnapshot = function () {
        if (!Net.server) return App.toast(App.t('toastErr'), App.t('hostOnly'), 'err');
        if (typeof GameManager === 'undefined' || !GameManager.company) return;
        try {
            var dump = {};
            for (var i = 0; i < localStorage.length; i++) {
                var k = localStorage.key(i);
                if (k && (k.indexOf('gdt') !== -1 || k.indexOf('save') !== -1 || k.indexOf('slot') !== -1)) dump[k] = localStorage.getItem(k);
            }
            zlib.gzip(new Buffer(JSON.stringify(dump), 'utf8'), function (err, zipped) {
                if (err) return App.toast(App.t('toastErr'), err.message, 'err');
                var b64 = zipped.toString('base64');
                var chunkSize = 32768, total = Math.ceil(b64.length / chunkSize), tid = 'w_' + Date.now();
                for (var j = 0; j < total; j++) {
                    Net.send({ type: 'save_chunk', transferId: tid, index: j, total: total, chunk: b64.slice(j * chunkSize, (j + 1) * chunkSize) });
                }
                App.toast(App.t('toastOk'), 'Снимок мира отправлен всем игрокам!', 'ok');
            });
        } catch (e) { App.toast(App.t('toastErr'), e.message, 'err'); }
    };

    Net.handleSaveChunk = function (msg) {
        if (Net.server) return;
        var tid = msg.transferId;
        if (!incomingChunks[tid]) incomingChunks[tid] = { parts: new Array(msg.total), received: 0, total: msg.total };
        var en = incomingChunks[tid];
        if (!en.parts[msg.index]) { en.parts[msg.index] = msg.chunk; en.received++; }
        if (en.received === en.total) {
            var full = en.parts.join(''); delete incomingChunks[tid];
            if (App.UI.showConfirm) {
                App.UI.showConfirm('Синхронизация мира', 'Хост отправил актуальное сохранение мира. Загрузить сейчас?', function () {
                    zlib.gunzip(new Buffer(full, 'base64'), function (err, unzipped) {
                        if (err) return App.toast(App.t('toastErr'), err.message, 'err');
                        var obj = JSON.parse(unzipped.toString('utf8'));
                        for (var k in obj) localStorage.setItem(k, obj[k]);
                        location.reload();
                    });
                });
            }
        }
    };
})(window.GOTODMP);