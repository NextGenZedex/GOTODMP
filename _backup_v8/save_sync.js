window.MyMP = window.MyMP || {};

(function (MP) {
    var zlib = require('zlib');
    var incomingChunks = {};
    MP.autoSyncWorld = true;

    MP.broadcastSaveSnapshot = function (isSilentAuto) {
        if (!MP.server) {
            if (!isSilentAuto) alert('Раздать мир может только создатель комнаты (Хост)!');
            return;
        }
        if (typeof GameManager === 'undefined' || !GameManager.company) {
            if (!isSilentAuto) alert('Сначала начните новую игру или загрузите сохранение, чтобы открыть мир!');
            return;
        }

        try {
            var lsDump = {};
            for (var i = 0; i < localStorage.length; i++) {
                var k = localStorage.key(i);
                if (k && (k.indexOf('gdt') !== -1 || k.indexOf('save') !== -1 || k.indexOf('slot') !== -1)) {
                    lsDump[k] = localStorage.getItem(k);
                }
            }

            var rawJson = JSON.stringify(lsDump);
            var compressedBase64 = zlib.gzipSync(new Buffer(rawJson, 'utf8')).toString('base64');
            var chunkSize = 32768;
            var totalChunks = Math.ceil(compressedBase64.length / chunkSize);
            var transferId = 'world_' + Date.now();
            var curWeek = GameManager.company.currentWeek || 1;

            for (var idx = 0; idx < totalChunks; idx++) {
                var part = compressedBase64.slice(idx * chunkSize, (idx + 1) * chunkSize);
                MP.send({
                    type: 'save_chunk',
                    transferId: transferId,
                    index: idx,
                    total: totalChunks,
                    week: curWeek,
                    isAutoWorld: Boolean(isSilentAuto),
                    chunk: part
                });
            }

            if (!isSilentAuto) {
                MP.notify('Мир синхронизирован!', 'Состояние мира отправлено всем игрокам.');
            }
        } catch (e) {
            if (!isSilentAuto) alert('Ошибка упаковки мира: ' + e.message);
        }
    };

    MP.handleSaveChunk = function (msg) {
        if (MP.server) return;
        var tid = msg.transferId;
        if (!incomingChunks[tid]) {
            incomingChunks[tid] = {
                parts: new Array(msg.total),
                received: 0,
                total: msg.total,
                week: msg.week,
                sender: msg.senderName,
                isAuto: msg.isAutoWorld
            };
        }
        var entry = incomingChunks[tid];
        if (!entry.parts[msg.index]) {
            entry.parts[msg.index] = msg.chunk;
            entry.received++;
        }

        if (entry.received === entry.total) {
            var fullBase64 = entry.parts.join('');
            delete incomingChunks[tid];

            // Если это вход в мир Хоста (и мы ещё не синхронизировались в этой сессии)
            if (entry.isAuto && sessionStorage.getItem('gotodmp_world_synced') === '1') {
                return;
            }

            var msgText = entry.isAuto
                ? ('Вы вошли в мир Хоста (' + entry.sender + ', Неделя ' + entry.week + ').\nЗагрузить мир сейчас, чтобы играть вместе?')
                : ('Хост (' + entry.sender + ') обновил мир (Неделя ' + entry.week + ').\nЗагрузить сейчас?');

            if (confirm(msgText)) {
                sessionStorage.setItem('gotodmp_world_synced', '1');
                MP.applyCompressedSave(fullBase64);
            }
        }
    };

    MP.applyCompressedSave = function (base64Str) {
        try {
            var rawJson = zlib.gunzipSync(new Buffer(base64Str, 'base64')).toString('utf8');
            var dump = JSON.parse(rawJson);
            var count = 0;
            for (var k in dump) {
                localStorage.setItem(k, dump[k]);
                count++;
            }
            if (count > 0) {
                location.reload();
            }
        } catch (e) {
            alert('Ошибка входа в мир: ' + e.message);
        }
    };
})(window.MyMP);