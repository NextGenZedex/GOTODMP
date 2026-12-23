window.GOTODMP = window.GOTODMP || {
    version: '10.0.0',
    Net: {},
    Eco: {},
    HW: {},
    UI: {},
    State: {
        myId: null,
        players: {},
        topGames: [],
        engines: [],
        stores: [],
        hardware: [],
        bankPool: 0,
        worldYear: 1979,
        worldEvent: null,
        shares: {},
        sharesLedger: {},
        firewall: 0,
        stats: { engines: 0, consoles: 0, coop: 0, stocks: 0, stores: 0 }
    }
};

(function (App) {
    try {
        App.State.myId = localStorage.getItem('gotodmp_v9_id');
        if (!App.State.myId) {
            App.State.myId = 'p_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('gotodmp_v9_id', App.State.myId);
        }
    } catch (e) {
        App.State.myId = 'p_' + Math.random().toString(36).substr(2, 9);
    }

    App.lang = 'ru';
    try {
        var sl = localStorage.getItem('gotodmp_lang');
        if (sl === 'en' || sl === 'ru') App.lang = sl;
    } catch (e) {}

    App.dict = {
        ru: {
            offline: 'Офлайн', online: 'В сети', host: 'Хост',
            tabStudios: 'Студии', tabMarket: 'Рынок', tabTop: 'Топ и Награды', tabChat: 'Чат',
            toastErr: 'Ошибка', toastOk: 'Готово', toastInfo: 'Событие',
            noCash: 'Недостаточно средств! Требуется: ', noRp: 'Недостаточно очков исследований (ОИ)!',
            hostOnly: 'Доступно только создателю комнаты (Хосту).'
        },
        en: {
            offline: 'Offline', online: 'Online', host: 'Host',
            tabStudios: 'Studios', tabMarket: 'Market', tabTop: 'Top & Awards', tabChat: 'Chat',
            toastErr: 'Error', toastOk: 'Success', toastInfo: 'Event',
            noCash: 'Insufficient funds! Required: ', noRp: 'Not enough Research Points (RP)!',
            hostOnly: 'Host only action.'
        }
    };

    App.t = function (k) {
        return (App.dict[App.lang] && App.dict[App.lang][k]) || App.dict.ru[k] || k;
    };

        App.adjustMoney = function (delta, reason) {
        if (typeof GameManager === 'undefined' || !GameManager.company) return;
        var d = Math.floor(Number(delta) || 0);
        GameManager.company.adjustCash(d, reason || 'GOTODMP');
        if (App.Net && App.Net.send) App.Net.send({ type: 'ledger_tx', delta: d, reason: reason || '' });
    };
    App.fmtMoney = function (n) {
        var val = Math.floor(Number(n) || 0);
        return (val < 0 ? '-$' : '$') + Math.abs(val).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    };

    App.esc = function (str) {
        return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    };

    App.getGameYear = function () {
        if (typeof GameManager === 'undefined' || !GameManager.company) return 1979;
        return 1979 + Math.floor(((GameManager.company.currentWeek || 1) - 1) / 48);
    };

    App.playPing = function () {
        try {
            var Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            var ctx = new Ctx();
            var osc = ctx.createOscillator();
            var gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = 660;
            gain.gain.setValueAtTime(0.06, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.17);
        } catch (e) {}
    };

    App.toast = function (title, text, type) {
        if (typeof GameManager !== 'undefined' && GameManager.company && typeof Notification !== 'undefined') {
            try { GameManager.company.notifications.push(new Notification(title, text)); } catch (e) {}
        }
        if (typeof document === 'undefined' || !document.body) return;
        var box = document.getElementById('gotodmp-toast-container');
        if (!box) {
            box = document.createElement('div');
            box.id = 'gotodmp-toast-container';
            box.style.cssText = 'position:fixed;bottom:16px;right:16px;z-index:1000001;display:flex;flex-direction:column;gap:8px;max-width:340px;pointer-events:none;font-family:"Segoe UI",system-ui,sans-serif;';
            document.body.appendChild(box);
        }
        var col = (type === 'err') ? '#ef5350' : ((type === 'ok') ? '#66bb6a' : '#42a5f5');
        var item = document.createElement('div');
        item.style.cssText = 'background:rgba(16,21,31,0.96);color:#f0f4f8;border-left:4px solid ' + col + ';border-radius:8px;padding:10px 14px;box-shadow:0 8px 24px rgba(0,0,0,0.75);font-size:12px;transition:opacity 0.3s;';
        item.innerHTML = '<div style="font-weight:bold;color:' + col + ';margin-bottom:2px;">' + App.esc(title) + '</div><div>' + App.esc(text) + '</div>';
        box.appendChild(item);
        setTimeout(function () {
            item.style.opacity = '0';
            setTimeout(function () { if (item.parentNode) item.parentNode.removeChild(item); }, 320);
        }, 4200);
    };

    App.trimBubbles = function () {
        if (typeof document === 'undefined') return;
        var bubbles = document.querySelectorAll('.pointBubble, .bugBubble, .flyingBubble');
        if (bubbles.length > 15) {
            for (var i = 0; i < bubbles.length - 15; i++) {
                if (bubbles[i] && bubbles[i].parentNode) bubbles[i].parentNode.removeChild(bubbles[i]);
            }
        }
    };
})(window.GOTODMP);