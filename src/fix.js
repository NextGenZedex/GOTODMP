window.MyMP = window.MyMP || {};

(function (MP) {
    var fs = require('fs');
    var path = require('path');
    var cryptoFix = require('crypto');
    var secretSalt = 'GOTODMP_V7_INTEGRITY_2026';
    function signPayload(obj) {
        return cryptoFix.createHash('sha256').update(JSON.stringify(obj) + secretSalt).digest('hex');
    }
    var hofPath = path.join('mods', 'GOTODMP', 'hall_of_fame.json');
    var savePath = path.join('mods', 'GOTODMP', 'mp_save.json');

    // Экранирование спецсимволов (<, >) для защиты чата и карточек
    MP.esc = function (str) {
        return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    };

    // Перехват системных окон Error Alert
    window.addEventListener('error', function (e) {
        e.preventDefault();
        setTimeout(function () {
            var divs = document.querySelectorAll('div');
            for (var i = 0; i < divs.length; i++) {
                if (divs[i].innerText && divs[i].innerText.indexOf('Error Alert') !== -1 && divs[i].offsetHeight > 100 && divs[i].id !== 'mp-hud') {
                    divs[i].style.display = 'none';
                }
            }
        }, 50);
        return true;
    });

    // Загрузка и сохранение Зала славы
    MP.loadHoF = function () {
        try {
            if (fs.existsSync(hofPath)) {
                MP.topGames = JSON.parse(fs.readFileSync(hofPath, 'utf8')) || [];
            }
        } catch (e) {}
    };

    MP.saveHoF = function () {
        try {
            if (MP.topGames && MP.topGames.length > 0) {
                fs.writeFileSync(hofPath, JSON.stringify(MP.topGames, null, 2), 'utf8');
            }
        } catch (e) {}
    };

    // Сохранение личного прогресса (акции, кредиты, Firewall, контрразведка)
    MP.loadState = function () {
        try {
            if (fs.existsSync(savePath) && MP.state) {
                var rawObj = JSON.parse(fs.readFileSync(savePath, 'utf8'));
                var saved = (rawObj && rawObj.data && rawObj.sig === signPayload(rawObj.data)) ? rawObj.data : null;
                if (saved) {
                    MP.state.firewall = saved.firewall || 0;
                    MP.state.counterIntel = Boolean(saved.counterIntel);
                    MP.state.shares = saved.shares || {};
                    MP.state.loans = saved.loans || [];
                    MP.state.pubPartners = saved.pubPartners || {};
                } else if (rawObj && rawObj.data) {
                    MP.notify('Античит', 'Файл mp_save.json был изменён вручную — прогресс сброшен!');
                }
            }
        } catch (e) {}
    };

        MP.resetSessionState = function () {
        MP.state = { firewall: 0, counterIntel: false, shares: {}, loans: [], pubPartners: {}, patentOwner: null };
        MP.myHardware = [];
        MP.ownedAiCorps = [];
        MP.takeoverMasters = {};
        MP.unlockedDevNodes = [];
        if (MP.initDevNodes) MP.initDevNodes();
        if (MP.saveDevNodes) MP.saveDevNodes();
        if (MP.saveEmpire) MP.saveEmpire();
        MP.saveState();
    };
    MP.saveState = function () {
        try {
            if (MP.state) {
                var wrap = { data: MP.state, sig: signPayload(MP.state) }; if (MP.writeJsonAsync) MP.writeJsonAsync(savePath, wrap); else fs.writeFileSync(savePath, JSON.stringify(wrap), 'utf8');
            }
        } catch (e) {}
    };

    // Анти-спам на кнопки действий
    var actionLock = false;
    var origRunAction = MP.runAction;
    MP.runAction = function (act, targetId, val) {
        if (actionLock) return;
        actionLock = true;
        setTimeout(function () { actionLock = false; }, 800);
        if (origRunAction) origRunAction(act, targetId, val);
        MP.saveState();
    };

    // Оптимизация перерисовки
    var lastRenderHash = '';
    var origRender = MP.renderPlayers;
    MP.renderPlayers = function () {
        try {
            var pKeys = Object.keys(MP.players || {}); var currentHash = pKeys.length + '_' + MP.bankPool + '_' + pKeys.map(function(k){ var p=MP.players[k]; return k+':'+p.cash+':'+p.week+':'+(p.dev?p.dev.progress:0); }).join('|');
            if (currentHash === lastRenderHash) return;
            lastRenderHash = currentHash;
            if (origRender) origRender();
        } catch (err) {}
    };

    MP.loadHoF();
    MP.loadState();

    if (!MP.saveTimer) {
        MP.saveTimer = setInterval(function () {
            if (MP.server) MP.saveHoF();
            MP.saveState();
        }, 10000);
    }
})(window.MyMP);