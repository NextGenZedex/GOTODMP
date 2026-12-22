window.MyMP = window.MyMP || {};

(function (MP) {
    MP.unreadChat = 0;
    MP.activeTab = 'players';

    MP.playPing = function () {
        try {
            var ctx = new (window.AudioContext || window.webkitAudioContext)();
            var osc = ctx.createOscillator();
            var gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(660, ctx.currentTime);
            gain.gain.setValueAtTime(0.05, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.15);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.15);
        } catch (e) {}
    };

    MP.initUI = function () {
        if (document.getElementById('mp-hud')) return;

        var style = document.createElement('style');
        style.innerHTML = [
            '#mp-hud { position: fixed; top: 12px; right: 12px; width: 380px; background: rgba(18, 22, 30, 0.94); backdrop-filter: blur(8px); color: #f0f4f8; font-family: "Segoe UI", sans-serif; font-size: 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.14); z-index: 9999; box-shadow: 0 10px 30px rgba(0,0,0,0.75); overflow: hidden; }',
            '#mp-header { padding: 9px 14px; background: linear-gradient(90deg, #1b2230, #252e42); display: flex; justify-content: space-between; align-items: center; cursor: move; font-weight: bold; user-select: none; border-bottom: 1px solid rgba(255,255,255,0.08); }',
            '#mp-ticker { background: #11151d; color: #90caf9; font-size: 11px; padding: 4px 12px; border-bottom: 1px solid #262c3a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
            '#mp-tabs { display: flex; background: #141821; border-bottom: 1px solid #2a3140; font-size: 11px; }',
            '.mp-tab { flex: 1; padding: 7px 2px; text-align: center; cursor: pointer; color: #8c98a8; transition: 0.2s; }',
            '.mp-tab:hover { color: #fff; background: rgba(255,255,255,0.04); }',
            '.mp-tab.active { color: #fff; background: #263042; font-weight: bold; border-bottom: 2px solid #42a5f5; }',
            '.mp-badge { background: #e53935; color: #fff; font-size: 10px; padding: 1px 5px; border-radius: 10px; margin-left: 3px; display: none; }',
            '#mp-body { padding: 10px; max-height: 390px; overflow-y: auto; }',
            '.mp-panel { display: none; }',
            '.mp-panel.active { display: block; }',
            '.mp-btn { background: #2979ff; color: #fff; border: none; padding: 5px 8px; border-radius: 5px; cursor: pointer; font-size: 11px; margin: 2px; transition: 0.15s; font-weight: 500; }',
            '.mp-btn:hover { filter: brightness(1.15); }',
            '.mp-btn.red { background: #e53935; }',
            '.mp-btn.green { background: #2e7d32; }',
            '.mp-btn.orange { background: #ef6c00; }',
            '.mp-input { width: 100%; box-sizing: border-box; padding: 6px 8px; margin-bottom: 6px; background: #0d1017; border: 1px solid #323b4d; color: #fff; border-radius: 5px; outline: none; }',
            '.mp-card { background: #1f2533; padding: 9px; border-radius: 7px; margin-bottom: 8px; border: 1px solid #2e374a; }',
            '.mp-prog-wrap { background: #0e121a; height: 8px; border-radius: 4px; overflow: hidden; margin-top: 5px; border: 1px solid #2c3545; }',
            '.mp-prog-bar { height: 100%; background: linear-gradient(90deg, #29b6f6, #66bb6a); transition: width 0.4s ease; }',
            '#mp-chat-box { height: 180px; overflow-y: auto; background: #0e1118; padding: 8px; border-radius: 6px; margin-bottom: 6px; border: 1px solid #2a3242; line-height: 1.4; }'
        ].join('\n');
        document.head.appendChild(style);

        var hud = document.createElement('div');
        hud.id = 'mp-hud';
        hud.innerHTML = [
            '<div id="mp-header"><span style="letter-spacing:0.5px;color:#64b5f6;">⚡ GOTODMP <b style="color:#fff;">v8.0</b></span><span id="mp-status" title="Нажмите для настройки сети" style="color:#ef5350;cursor:pointer;text-decoration:underline;">● Офлайн</span><span id="mp-lang-btn" title="RU / EN" style="cursor:pointer;padding:2px 6px;background:rgba(255,255,255,0.1);border-radius:5px;font-size:11px;margin-right:4px;">🌐 RU</span><span id="mp-toggle" style="cursor:pointer;padding:0 4px;">[—]</span></div>',
            '<div id="mp-ticker">Новости сети: ожидание подключения...</div>',
            '<div id="mp-challenge-banner" style="display:none;background:#2e2410;color:#ffd54f;font-size:11px;padding:4px 12px;border-bottom:1px solid #5c481c;"></div>',
            '<div id="mp-content">',
            '  <div id="mp-tabs">',
            '    <div class="mp-tab active" data-tab="players">Студии</div>',
            '    <div class="mp-tab" data-tab="market">Рынок</div>',
            '    <div class="mp-tab" data-tab="cyber">Защита</div>',
            '    <div class="mp-tab" data-tab="top">Топ</div>',
            '    <div class="mp-tab" data-tab="chat">Чат<span id="mp-chat-badge" class="mp-badge">0</span></div>',
            '  </div>',
            '  <div id="mp-body">',
            '    <div class="mp-panel active" id="tab-players">',
            '      <div style="margin-bottom:6px;display:flex;gap:3px;align-items:center;"><input class="mp-input" id="mp-custom-val" type="number" value="25000" style="margin:0;flex:1;" placeholder="Сумма $ / RP"><button class="mp-btn" id="btn-pre-10k" style="margin:0;">10k</button><button class="mp-btn" id="btn-pre-50k" style="margin:0;">50k</button><button class="mp-btn" id="btn-pre-250k" style="margin:0;">250k</button></div>',
            '      <div id="players-list">Нет студий в сети</div>',
            '    </div>',
            '    <div class="mp-panel" id="tab-market">',
            '      <div class="mp-card"><b>Страховой фонд: <span id="mp-bank-val" style="color:#66bb6a;">$0</span></b><br>',
            '        <button class="mp-btn green" id="btn-bank-put">Внести $25,000</button>',
            '        <button class="mp-btn orange" id="btn-bank-take">Взять $25,000</button>',
            '      </div>',
            '      <div class="mp-card"><b>Цифровые магазины и подписки:</b><div style="display:flex;gap:4px;margin-top:5px;"><input class="mp-input" id="mp-store-name" placeholder="Название (напр. Zedex Store)" style="margin:0;flex:2;"><select id="mp-store-cut" style="background:#0d1017;color:#fff;border:1px solid #323b4d;border-radius:5px;padding:4px;"><option value="15">15% комиссия</option><option value="25">25% (выше аванс)</option></select><button class="mp-btn green" id="btn-open-store" style="margin:0;">$120k</button></div><div id="mp-stores-list" style="margin-top:5px;color:#b0bec5;">Магазинов пока нет</div></div>',
            '      <div class="mp-card"><b>Игровые выставки (GDT Expo):</b><div style="display:flex;gap:4px;margin-top:5px;"><input class="mp-input" id="mp-expo-name" placeholder="Название выставки" style="margin:0;flex:1;"><button class="mp-btn green" id="btn-host-expo" style="margin:0;">Провести ($150k)</button></div><div id="mp-expo-box" style="margin-top:5px;"></div><label style="display:flex;align-items:center;gap:6px;margin-top:6px;font-size:11px;color:#90caf9;cursor:pointer;"><input type="checkbox" id="chk-coop-pauselock"> Умная пауза (ставить на паузу, когда друг в меню)</label></div>',
            '      <div class="mp-card"><b>Рыночные рычаги:</b><br>',
            '        <button class="mp-btn" id="btn-trend">Сменить тренд ($80k)</button>',
            '        <button class="mp-btn" id="btn-patent">Аукцион патента ($60k+)</button><div id="mp-auction-box" style="margin-top:5px;"></div>',
            '      </div>',
            '      <div class="mp-card"><b>Спрос по жанрам (последние 6 игр):</b>',
            '        <div id="mp-market-status" style="margin-top:4px;color:#b0bec5;">Рынок свободен — штрафов нет</div>',
            '      </div>',
            '    </div>',
            '    <div class="mp-panel" id="tab-cyber">',
            '      <div class="mp-card"><b>Кибербезопасность студии:</b><br>',
            '        <div style="margin:4px 0;">Уровень Firewall: <b id="mp-fw-lvl" style="color:#42a5f5;">' + (MP.state ? MP.state.firewall : 0) + ' / 3</b></div>',
            '        <button class="mp-btn green" id="btn-up-fw">Улучшить Firewall ($50,000)</button><br>',
            '        <div style="margin:6px 0 4px;">Контрразведка: <b id="mp-ci-stat" style="color:#ffa726;">' + (MP.state && MP.state.counterIntel ? 'Активна' : 'Неактивна') + '</b></div>',
            '        <button class="mp-btn orange" id="btn-buy-ci">Нанять контрразведку ($60,000)</button>',
            '      </div>',
            '    </div>',
            '    <div class="mp-panel" id="tab-top"><div class="mp-card" id="mp-analytics-box"><b>Сетевая аналитика студии:</b><br>Движки: $0 | Консоли: $0 | Co-op: $0 | Дивиденды: $0</div><div id="top-games-list">Зал славы пока пуст</div></div>',
            '    <div class="mp-panel" id="tab-chat">',
            '      <div id="mp-chat-box"></div>',
            '      <div style="display:flex;gap:4px;">',
            '        <input class="mp-input" id="mp-chat-input" placeholder="Написать в чат..." style="margin:0;">',
            '        <button class="mp-btn" id="btn-send-chat">OK</button>',
            '      </div>',
            '    </div>',
            '  </div>',
            '</div>'
        ].join('\n');
        document.body.appendChild(hud);
        var hdr = document.getElementById('mp-header');
        var dragging = false, offX = 0, offY = 0;
        hdr.onmousedown = function (e) {
            if (e.target.id === 'mp-toggle') return;
            dragging = true;
            offX = e.clientX - hud.offsetLeft;
            offY = e.clientY - hud.offsetTop;
        };
        document.onmousemove = function (e) {
            if (!dragging) return;
            var nx = Math.max(0, Math.min(window.innerWidth - hud.offsetWidth, e.clientX - offX));
            var ny = Math.max(0, Math.min(window.innerHeight - 40, e.clientY - offY));
            hud.style.left = nx + 'px';
            hud.style.top = ny + 'px';
            hud.style.right = 'auto';
        };
        document.onmouseup = function () { dragging = false; };

        var lBtn = document.getElementById('mp-lang-btn'); if (lBtn) lBtn.onclick = function(e){ e.stopPropagation(); if(MP.toggleLang) MP.toggleLang(); }; if (MP.applyLanguage) MP.applyLanguage();
        var collapsed = false;
        document.getElementById('mp-toggle').onclick = function () {
            collapsed = !collapsed;
            document.getElementById('mp-content').style.display = collapsed ? 'none' : 'block';
            this.innerText = collapsed ? '[+]' : '[—]';
        };

        var tabs = document.querySelectorAll('.mp-tab');
        for (var i = 0; i < tabs.length; i++) {
            tabs[i].onclick = function () {
                for (var j = 0; j < tabs.length; j++) tabs[j].classList.remove('active');
                var panels = document.querySelectorAll('.mp-panel');
                for (var k = 0; k < panels.length; k++) panels[k].classList.remove('active');
                this.classList.add('active');
                MP.activeTab = this.getAttribute('data-tab');
                document.getElementById('tab-' + MP.activeTab).classList.add('active');
                if (MP.activeTab === 'chat') {
                    MP.unreadChat = 0;
                    var b = document.getElementById('mp-chat-badge');
                    if (b) b.style.display = 'none';
                }
            };
        }

        var stBtn = document.getElementById('mp-status'); if (stBtn) stBtn.onclick = function(e) { e.stopPropagation(); if (MP.openNativeNetworkModal) MP.openNativeNetworkModal(); };
        var chkAuto = document.getElementById('chk-autopause');
        if (chkAuto) chkAuto.onchange = function () { MP.autoPauseOnLeave = this.checked; };

        

        document.getElementById('btn-bank-put').onclick = function () {
            var c = GameManager.company;
            if (!c || c.cash < 25000) return alert('Нужно $25,000!');
            c.adjustCash(-25000, 'Взнос в общий фонд');
            MP.send({ type: 'bank_op', delta: 25000 });
        };
        document.getElementById('btn-bank-take').onclick = function () {
            var c = GameManager.company;
            if (!c || MP.bankPool < 25000) return alert('В фонде недостаточно средств!');
            c.adjustCash(25000, 'Выплата из общего фонда');
            MP.send({ type: 'bank_op', delta: -25000 });
        };
        document.getElementById('btn-trend').onclick = function () {
            var c = GameManager.company;
            if (!c || c.cash < 80000) return alert('Нужно $80,000!');
            c.adjustCash(-80000, 'Смена рыночных трендов');
            MP.send({ type: 'global_event', event: 'trend_shift' });
        };
        document.getElementById('btn-patent').onclick = function () { if (MP.startPatentAuction) return MP.startPatentAuction();
            var c = GameManager.company;
            if (!c || c.cash < 100000) return alert('Нужно $100,000!');
            c.adjustCash(-100000, 'Регистрация патента');
            MP.send({ type: 'global_event', event: 'patent_claim' });
        };

        document.getElementById('btn-up-fw').onclick = function () {
            var c = GameManager.company;
            if (!c || MP.state.firewall >= 3) return alert('Максимальный уровень защиты!');
            if (c.cash < 50000) return alert('Нужно $50,000!');
            c.adjustCash(-50000, 'Улучшение Firewall');
            MP.state.firewall++;
            document.getElementById('mp-fw-lvl').innerText = MP.state.firewall + ' / 3';
        };
        document.getElementById('btn-buy-ci').onclick = function () {
            var c = GameManager.company;
            if (!c || MP.state.counterIntel) return alert('Контрразведка уже активна!');
            if (c.cash < 60000) return alert('Нужно $60,000!');
            c.adjustCash(-60000, 'Найм контрразведки');
            MP.state.counterIntel = true;
            document.getElementById('mp-ci-stat').innerText = 'Активна';
        };

        function sendChat() {
            var inp = document.getElementById('mp-chat-input');
            if (inp.value.trim()) { MP.send({ type: 'chat', text: inp.value.trim() }); inp.value = ''; }
        }
        document.getElementById('btn-send-chat').onclick = sendChat;
        var btnExpo = document.getElementById('btn-host-expo');
        if (btnExpo) btnExpo.onclick = function () {
            if (MP.hostGameExpo) MP.hostGameExpo(document.getElementById('mp-expo-name').value);
        };
        var chkPL = document.getElementById('chk-coop-pauselock');
        if (chkPL) chkPL.onchange = function () { MP.coopPauseLock = this.checked; };
        var btnStore = document.getElementById('btn-open-store');
        if (btnStore) btnStore.onclick = function () {
            var sName = document.getElementById('mp-store-name').value;
            var sCut = document.getElementById('mp-store-cut').value;
            if (MP.createDigitalStore) MP.createDigitalStore(sName, sCut);
        };
        document.getElementById('mp-chat-input').onkeydown = function (e) { if (e.keyCode === 13) sendChat(); };
    };
        MP.applyLanguage = function () {
        if (!MP.t) return;
        var lBtn = document.getElementById('mp-lang-btn');
        if (lBtn) lBtn.textContent = '🌐 ' + MP.lang.toUpperCase();
        var mapTabs = { players: 'tabPlayers', market: 'tabMarket', cyber: 'tabCyber', top: 'tabTop', chat: 'tabChat' };
        var tEls = document.querySelectorAll('.mp-tab');
        for (var i = 0; i < tEls.length; i++) {
            var k = tEls[i].getAttribute('data-tab');
            if (mapTabs[k] && k !== 'chat') tEls[i].textContent = MP.t(mapTabs[k]);
        }
        var cInp = document.getElementById('mp-chat-input');
        if (cInp) cInp.placeholder = MP.t('chatPlaceholder');
        var mBtn = document.getElementById('gotodmp-native-menu-btn');
        if (mBtn) mBtn.textContent = MP.t('menuBtn');
    };
    MP.updateStatus = function (t, col) {
        var el = document.getElementById('mp-status');
        if (el) { el.textContent = '● ' + t; el.style.color = col; }
    };

    MP.addChat = function (author, text) {
        var ticker = document.getElementById('mp-ticker');
        if (ticker) ticker.innerText = author + ': ' + text;
        var box = document.getElementById('mp-chat-box');
        if (!box) return;
        var d = document.createElement('div');
        d.style.marginBottom = '4px';
        var safe = MP.esc || function (s) { return s; };
        d.innerHTML = '<b style="color:#64b5f6;">' + safe(author) + ':</b> ' + safe(text);
        box.appendChild(d);
        box.scrollTop = box.scrollHeight;
        if (MP.activeTab !== 'chat') {
            MP.unreadChat++;
            var b = document.getElementById('mp-chat-badge');
            if (b) { b.innerText = MP.unreadChat; b.style.display = 'inline-block'; }
            MP.playPing();
        }
    };

    MP.renderPlayers = function () {
        var bankEl = document.getElementById('mp-bank-val');
        if (bankEl) bankEl.textContent = MP.fmtMoney(MP.bankPool);
        var box = document.getElementById('players-list');
        if (!box) return;
        box.innerHTML = '';
        var keys = Object.keys(MP.players);
        if (keys.length === 0) { box.innerHTML = 'Нет студий в сети.'; return; }

        keys.forEach(function (id) {
            var p = MP.players[id];
            var isMe = (id === MP.myId);
            var devHtml = '';
            if (p.dev) {
                devHtml = '<div style="margin-top:5px;font-size:11px;color:#90caf9;">Разработка: <b>' + p.dev.title + '</b> (' + p.dev.genre + ') — ' + p.dev.progress + '% | Баги: ' + p.dev.bugs +
                          '<div class="mp-prog-wrap"><div class="mp-prog-bar" style="width:' + p.dev.progress + '%;"></div></div></div>';
            }
            var card = document.createElement('div');
            card.className = 'mp-card';
            card.innerHTML = [
                '<div><b style="font-size:13px;">' + p.name + (isMe ? ' <span style="color:#66bb6a;">(Вы)</span>' : '') + '</b> <span style="color:#90a4ae;float:right;">' + p.date + '</span></div>',
                '<div style="margin:6px 0;"><span class="mp-stat-pill">💰 <b style="color:#81c784;">' + MP.fmtMoney(p.cash) + '</b></span><span class="mp-stat-pill">👥 ' + p.fans + '</span><span class="mp-stat-pill">🔬 ' + p.rp + ' RP</span><span class="mp-stat-pill">🛡️ FW ' + (p.fw || 0) + '</span></div>',
                (p.consoleName ? '<div style="color:#ffd54f;font-size:11px;margin-bottom:3px;">🎮 Своя консоль: <b>' + (MP.esc ? MP.esc(p.consoleName) : p.consoleName) + '</b></div>' : ''),
                devHtml,
                !isMe ? (
                    '<div style="margin-top:6px;border-top:1px solid rgba(255,255,255,0.08);padding-top:4px;"><div class="mp-grp-title">💼 Финансы и Биржа</div>' +
                    '<button class="mp-btn green" data-act="cash" data-id="' + id + '">Перевод $</button>' +
                    '<button class="mp-btn green" data-act="rp" data-id="' + id + '">Перевод RP</button>' +
                    '<button class="mp-btn" data-act="sell_share" data-id="' + id + '">Продать 10%</button><button class="mp-btn" data-act="buy_share" data-id="' + id + '">Акции 10% ($80k)</button>' +
                    '<button class="mp-btn" data-act="loan" data-id="' + id + '">Кредит ($50k)</button>' +
                    '<div class="mp-grp-title">🤝 Сотрудничество</div><button class="mp-btn" data-act="engine" data-id="' + id + '">Движок ($40k)</button>' +
                    '<button class="mp-btn" data-act="publish" data-id="' + id + '">Издать ($60k)</button>' +
                    '<button class="mp-btn" data-act="rent_staff" data-id="' + id + '">Аренда ($20k)</button>' +
                    '<button class="mp-btn" data-act="franchise" data-id="' + id + '">Франшиза ($75k)</button>' +
                    '<button class="mp-btn" data-act="trade_1v1" data-id="' + id + '">Обмен 1х1</button><button class="mp-btn green" data-act="coop_dev" data-id="' + id + '">Co-op игра ($30k)</button><button class="mp-btn green" data-act="crossover" data-id="' + id + '">Кроссовер ($35k)</button>' +
                    (p.consoleName ? '<button class="mp-btn orange" data-act="port_console" data-id="' + id + '">Порт на консоль ($50k)</button>' : '') +
                    '<div class="mp-grp-title">🕵️ Шпионаж и Диверсии</div><button class="mp-btn orange" data-act="poach" data-id="' + id + '">Переманить ($90k)</button>' +
                    '<button class="mp-btn orange" data-act="spy" data-id="' + id + '">Шпион ($40k)</button>' +
                    '<button class="mp-btn red" data-act="leak" data-id="' + id + '">Слив ($70k)</button>' +
                    '<button class="mp-btn red" data-act="blackpr" data-id="' + id + '">Чёрный PR ($45k)</button>' +
                    '<button class="mp-btn red" data-act="ddos" data-id="' + id + '">DDoS ($100k)</button>' +
                    '<button class="mp-btn red" data-act="ban_console" data-id="' + id + '">Бан консоли ($120k)</button>' +
                    '</div>'
                ) : ''
            ].join('');
            box.appendChild(card);
        });

        var btns = box.querySelectorAll('button');
        for (var i = 0; i < btns.length; i++) {
            btns[i].onclick = function () {
                var val = document.getElementById('mp-custom-val').value;
                var actName = this.getAttribute('data-act'); var tId = this.getAttribute('data-id'); if (actName === 'trade_1v1' && MP.sendTradeOffer) {
    var gC = prompt('Сколько денег ($) вы отдаёте?', '50000'); if (gC === null) return;
    var wC = prompt('Сколько денег ($) хотите получить взамен?', '0'); if (wC === null) return;
    var wS = prompt('Сколько % акций партнёра хотите получить (0, 10, 20...)?', '10'); if (wS === null) return;
    MP.sendTradeOffer(tId, gC, 0, wC, wS);
} else if (actName === 'coop_dev' && MP.joinCoopDev) { MP.joinCoopDev(tId); } else if (actName === 'buy_share' && MP.buyDynamicShare) { MP.buyDynamicShare(tId); } else if (actName === 'sell_share' && MP.sellDynamicShare) { MP.sellDynamicShare(tId); } else { MP.runAction(actName, tId, val); }
            };
        }
    };

    MP.renderMarket = function () {
        var exBox = document.getElementById('mp-expo-box');
        if (exBox) {
            if (MP.activeExpo) {
                var isMineEx = (MP.activeExpo.hostId === MP.myId);
                exBox.innerHTML = '<div style="background:#1b3320;padding:6px;border-radius:4px;border:1px solid #4caf50;">' +
                    '🎪 Идёт выставка: <b>' + MP.activeExpo.title + '</b> (' + MP.activeExpo.hostName + ')<br>' +
                    (isMineEx ? '<span style="color:#a5d6a7;">Вы организатор выставки</span>' : '<button class="mp-btn orange" id="btn-join-expo">Занять стенд (' + MP.fmtMoney(MP.activeExpo.boothPrice) + ')</button>') + '</div>';
                var bJoinEx = document.getElementById('btn-join-expo');
                if (bJoinEx) bJoinEx.onclick = function () { if (MP.joinGameExpo) MP.joinGameExpo(); };
            } else {
                exBox.innerHTML = '<span style="color:#8c98a8;font-size:11px;">Активных выставок сейчас нет</span>';
            }
        }
        var stBox = document.getElementById('mp-stores-list');
        if (stBox) {
            var sList = MP.digitalStores || [];
            if (sList.length === 0) {
                stBox.textContent = 'Цифровых магазинов пока нет';
            } else {
                var safe = MP.esc || function (s) { return s; };
                stBox.innerHTML = sList.map(function (st) {
                    var mine = (st.ownerId === MP.myId);
                    var btn = mine ? '<span style="color:#66bb6a;">(Ваш магазин)</span>' : '<button class="mp-btn" data-storeid="' + safe(st.id) + '">Контракт (Аванс ' + MP.fmtMoney(st.advance) + ', комиссия ' + st.cutPct + '%)</button>';
                    return '<div style="border-top:1px solid #2d3648;padding:4px 0;margin-top:4px;"><b>' + safe(st.name) + '</b> (' + safe(st.company) + ')<br>' + btn + '</div>';
                }).join('');
                var sBtns = stBox.querySelectorAll('button');
                for (var q = 0; q < sBtns.length; q++) {
                    sBtns[q].onclick = function () {
                        if (MP.signStoreDeal) MP.signStoreDeal(this.getAttribute('data-storeid'));
                    };
                }
            }
        }
        var aucBox = document.getElementById('mp-auction-box');
        if (aucBox) {
            if (MP.activeAuction) {
                aucBox.innerHTML = '<div style="background:#2e2410;padding:6px;border-radius:4px;border:1px solid #f5a623;">' +
                    '🔥 Торги за «' + MP.activeAuction.genre + '»: <b>' + MP.fmtMoney(MP.activeAuction.currentBid) + '</b> (' + MP.activeAuction.leaderName + ')<br>' +
                    '<button class="mp-btn green" id="btn-bid-up">Перебить (+$20k)</button></div>';
                var bUp = document.getElementById('btn-bid-up');
                if (bUp) bUp.onclick = function () { if (MP.placeAuctionBid) MP.placeAuctionBid(); };
            } else {
                aucBox.innerHTML = '';
            }
        }
        var el = document.getElementById('mp-market-status');
        if (!el) return;
        var list = MP.recentGenres || [];
        if (list.length === 0) { el.innerHTML = 'Рынок свободен — штрафов нет'; return; }
        var counts = {};
        for (var i = 0; i < list.length; i++) counts[list[i]] = (counts[list[i]] || 0) + 1;
        var lines = [];
        for (var g in counts) {
            var c = counts[g];
            if (c >= 3) lines.push('<span style="color:#ef5350;">● ' + g + ': Перенасыщен (-40% продаж)</span>');
            else if (c === 2) lines.push('<span style="color:#ffa726;">● ' + g + ': Высокая конкуренция (-20%)</span>');
            else lines.push('<span style="color:#66bb6a;">● ' + g + ': Нормальный спрос (100%)</span>');
        }
        el.innerHTML = lines.join('<br>');
    };

    MP.renderTop = function () {
        var aBox = document.getElementById('mp-analytics-box');
        if (aBox && MP.stats) {
            aBox.innerHTML = '<b>Сетевая аналитика студии:</b><br>' +
                'Движки: <b style="color:#66bb6a;">' + MP.fmtMoney(MP.stats.engines) + '</b> | ' +
                'Консоли: <b style="color:#ffd54f;">' + MP.fmtMoney(MP.stats.consoles) + '</b><br>' +
                'Co-op игры: <b style="color:#42a5f5;">' + MP.fmtMoney(MP.stats.coop) + '</b> | ' +
                'Акции/Дивиденды: <b style="color:#ab47bc;">' + MP.fmtMoney(MP.stats.stocks) + '</b>';
        }
        var box = document.getElementById('top-games-list');
        if (!box) return;
        var list = MP.topGames || [];
        if (list.length === 0) { box.innerHTML = 'Зал славы пока пуст — выпустите первую игру!'; return; }
        box.innerHTML = list.map(function (g, i) {
            var medal = (i === 0) ? '🥇 ' : ((i === 1) ? '🥈 ' : ((i === 2) ? '🥉 ' : '#' + (i + 1) + ' '));
            return '<div class="mp-card"><b>' + medal + g.title + '</b> <span style="color:#ffd54f;float:right;">' + g.score + '/10</span><br><span style="color:#90a4ae;">Студия: ' + g.company + ' | Жанр: ' + g.genre + '</span></div>';
        }).join('');
    };

    MP.renderV3Banner = function () {
        var b = document.getElementById('mp-challenge-banner');
        if (!b) return;
        if (MP.activeChallenge) {
            b.style.display = 'block';
            b.innerText = '🎯 Контракт: ' + MP.activeChallenge.title + ' (' + MP.fmtMoney(MP.activeChallenge.reward) + ')';
        } else {
            b.style.display = 'none';
        }
    };
})(window.MyMP);