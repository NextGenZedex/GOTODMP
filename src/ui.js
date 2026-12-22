if (typeof NodeList !== 'undefined' && !NodeList.prototype.forEach) { NodeList.prototype.forEach = Array.prototype.forEach; }
window.GOTODMP = window.GOTODMP || {};
window.GOTODMP.UI = window.GOTODMP.UI || {};
window.GOTODMP.version = window.GOTODMP.version || '9.0.1';
window.GOTODMP.lang = window.GOTODMP.lang || 'ru';
window.GOTODMP.esc = window.GOTODMP.esc || function (s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
window.GOTODMP.fmtMoney = window.GOTODMP.fmtMoney || function (n) { var v = Math.floor(Number(n) || 0); return (v < 0 ? '-$' : '$') + Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
window.GOTODMP.t = window.GOTODMP.t || function (k) {
    var d = {
        ru: { offline: 'Офлайн', online: 'В сети', host: 'Хост', tabStudios: 'Студии', tabMarket: 'Рынок', tabTech: 'R&D / Железо', tabTop: 'Топ и Стат.', tabChat: 'Чат' },
        en: { offline: 'Offline', online: 'Online', host: 'Host', tabStudios: 'Studios', tabMarket: 'Market', tabTech: 'R&D / Hardware', tabTop: 'Top & Stats', tabChat: 'Chat' }
    };
    return (d[window.GOTODMP.lang] && d[window.GOTODMP.lang][k]) || d.ru[k] || k;
};
window.GOTODMP = window.GOTODMP || {};
window.GOTODMP.UI = window.GOTODMP.UI || {};

(function (App) {
    var UI = App.UI;
    UI.activeTab = 'studios';

    UI.showConfirm = function (title, text, onYes) {
        if (typeof document === 'undefined' || !document.body) { if (onYes) onYes(); return; }
        var old = document.getElementById('gotodmp-confirm-modal');
        if (old) old.remove();
        var ov = document.createElement('div');
        ov.id = 'gotodmp-confirm-modal';
        ov.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(8,11,18,0.8);z-index:1000000;display:flex;align-items:center;justify-content:center;font-family:"Segoe UI",sans-serif;';
        var box = document.createElement('div');
        box.style.cssText = 'width:380px;background:#161c28;border:1px solid #42a5f5;border-radius:12px;padding:16px;color:#f0f4f8;';
        box.innerHTML = '<div style="font-size:15px;font-weight:bold;color:#64b5f6;margin-bottom:8px;">' + App.esc(title) + '</div>' +
            '<div style="font-size:12px;color:#cfd8dc;margin-bottom:14px;">' + App.esc(text) + '</div>' +
            '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
            '<button id="gdt-cfm-no" style="padding:7px 14px;background:#37474f;color:#fff;border:none;border-radius:6px;cursor:pointer;">Отмена</button>' +
            '<button id="gdt-cfm-yes" style="padding:7px 14px;background:#2e7d32;color:#fff;border:none;border-radius:6px;font-weight:bold;cursor:pointer;">Подтвердить</button></div>';
        ov.appendChild(box);
        document.body.appendChild(ov);
        document.getElementById('gdt-cfm-no').onclick = function () { ov.remove(); };
        document.getElementById('gdt-cfm-yes').onclick = function () { ov.remove(); if (onYes) onYes(); };
    };

    UI.openTradeForm = function (targetId, targetName) {
        var old = document.getElementById('gotodmp-trade-modal');
        if (old) old.remove();
        var ov = document.createElement('div');
        ov.id = 'gotodmp-trade-modal';
        ov.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(8,11,18,0.8);z-index:1000000;display:flex;align-items:center;justify-content:center;font-family:"Segoe UI",sans-serif;';
        var box = document.createElement('div');
        box.style.cssText = 'width:360px;background:#161c28;border:1px solid #42a5f5;border-radius:12px;padding:16px;color:#f0f4f8;';
        box.innerHTML = '<div style="font-size:14px;font-weight:bold;color:#64b5f6;margin-bottom:10px;">Обмен с ' + App.esc(targetName) + '</div>' +
            '<div style="font-size:11px;color:#90a4ae;">Вы отдаёте ($):</div><input id="tr-give-cash" type="number" value="50000" style="width:100%;box-sizing:border-box;padding:7px;margin-bottom:8px;background:#0d111a;border:1px solid #323e54;color:#fff;border-radius:6px;">' +
            '<div style="font-size:11px;color:#90a4ae;">Вы запрашиваете ($):</div><input id="tr-want-cash" type="number" value="0" style="width:100%;box-sizing:border-box;padding:7px;margin-bottom:8px;background:#0d111a;border:1px solid #323e54;color:#fff;border-radius:6px;">' +
            '<div style="font-size:11px;color:#90a4ae;">Вы запрашиваете % акций:</div><input id="tr-want-share" type="number" value="10" min="0" max="100" style="width:100%;box-sizing:border-box;padding:7px;margin-bottom:12px;background:#0d111a;border:1px solid #323e54;color:#fff;border-radius:6px;">' +
            '<div style="display:flex;gap:8px;justify-content:flex-end;"><button id="tr-cancel" style="padding:7px 12px;background:#37474f;color:#fff;border:none;border-radius:6px;cursor:pointer;">Отмена</button>' +
            '<button id="tr-send" style="padding:7px 14px;background:#1e88e5;color:#fff;border:none;border-radius:6px;font-weight:bold;cursor:pointer;">Отправить</button></div>';
        ov.appendChild(box);
        document.body.appendChild(ov);
        document.getElementById('tr-cancel').onclick = function () { ov.remove(); };
        document.getElementById('tr-send').onclick = function () {
            App.Eco.sendTrade(targetId, document.getElementById('tr-give-cash').value, document.getElementById('tr-want-cash').value, document.getElementById('tr-want-share').value);
            ov.remove();
        };
    };

    UI.openNetworkModal = function () {
        var old = document.getElementById('gotodmp-net-modal');
        if (old) old.remove();
        var lastIp = 'localhost';
        try { if (localStorage.getItem('gotodmp_last_ip')) lastIp = localStorage.getItem('gotodmp_last_ip'); } catch (e) {}
        var ov = document.createElement('div');
        ov.id = 'gotodmp-net-modal';
        ov.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(8,11,18,0.8);z-index:999999;display:flex;align-items:center;justify-content:center;font-family:"Segoe UI",sans-serif;';
        var box = document.createElement('div');
        box.style.cssText = 'width:440px;background:#151b28;border:1px solid rgba(100,181,246,0.35);border-radius:14px;padding:18px;color:#f0f4f8;';
        box.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;"><b style="font-size:16px;color:#64b5f6;">⚡ GOTODMP v' + App.version + '</b><button id="net-m-close" style="background:rgba(255,255,255,0.1);color:#fff;border:none;width:28px;height:28px;border-radius:50%;cursor:pointer;">✕</button></div>' +
            '<button id="net-m-host" style="width:100%;padding:10px;background:#2e7d32;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;margin-bottom:12px;">🚀 Создать мир (Порт 8080)</button>' +
            '<div style="display:flex;gap:6px;margin-bottom:8px;"><input id="net-m-ip" value="' + App.esc(lastIp) + '" placeholder="IP друга (Radmin VPN / LAN)" style="flex:1;padding:9px;background:#0b0f17;border:1px solid #323e54;color:#fff;border-radius:8px;"><button id="net-m-join" style="padding:0 16px;background:#1e88e5;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">Войти</button></div>' +
            '<div style="display:flex;gap:8px;margin-top:10px;"><button id="net-m-pause" style="flex:1;padding:8px;background:#ef6c00;color:#fff;border:none;border-radius:7px;font-weight:bold;cursor:pointer;">⏸️ Синхр. паузу</button>' +
            '<button id="net-m-sync" style="flex:1;padding:8px;background:#6a1b9a;color:#fff;border:none;border-radius:7px;font-weight:bold;cursor:pointer;">🔄 Синхр. мир</button></div>';
        ov.appendChild(box);
        document.body.appendChild(ov);
        document.getElementById('net-m-close').onclick = function () { ov.remove(); };
        document.getElementById('net-m-host').onclick = function () { App.Net.startHost(8080); ov.remove(); };
        document.getElementById('net-m-join').onclick = function () {
            var ip = document.getElementById('net-m-ip').value.trim() || 'localhost';
            try { localStorage.setItem('gotodmp_last_ip', ip); } catch (e) {}
            App.Net.connect(ip, 8080);
            ov.remove();
        };
        document.getElementById('net-m-pause').onclick = function () {
            var p = typeof GameManager.isPaused === 'function' ? GameManager.isPaused() : false;
            App.Net.send({ type: 'global_event', event: 'sync_speed', paused: p });
        };
        document.getElementById('net-m-sync').onclick = function () { App.Net.broadcastSaveSnapshot(); };
    };
    UI.setStatus = function (txt, col) { var el = document.getElementById('mp-stat'); if (el) { el.textContent = '● ' + txt; el.style.color = col; } };
    UI.addChat = function (author, text) {
        var box = document.getElementById('box-chat'); if (!box) return;
        var d = document.createElement('div'); d.innerHTML = '<b style="color:#64b5f6;">' + App.esc(author) + ':</b> ' + App.esc(text);
        box.appendChild(d); box.scrollTop = box.scrollHeight;
    };
    UI.populateHwSelect = function () {
        var catEl = document.getElementById('sel-hw-cat'), nodeEl = document.getElementById('sel-hw-node');
        if (!catEl || !nodeEl || !App.HW.catalog) return;
        var cat = App.HW.catalog[catEl.value]; if (!cat) return;
        nodeEl.innerHTML = cat.nodes.map(function (n) {
            var ok = App.HW.unlocked.indexOf(n.id) !== -1;
            return '<option value="' + n.id + '"' + (ok ? '' : ' disabled') + '>' + n.name + (ok ? '' : ' [Закрыто]') + '</option>';
        }).join('');
    };
    UI.refreshAll = function () {
        var bEl = document.getElementById('val-bank'); if (bEl) bEl.textContent = App.fmtMoney(App.State.bankPool);
        var stBox = document.getElementById('list-studios');
        if (stBox) {
            var ids = Object.keys(App.State.players || {});
            stBox.innerHTML = ids.length ? ids.map(function (id) {
                var p = App.State.players[id], me = (id === App.State.myId), sh = App.State.shares[id] || 0;
                return '<div class="mp-card"><b>' + App.esc(p.name) + (me ? ' <span style="color:#66bb6a;">(Вы)</span>' : '') + '</b> <span style="float:right;color:#90a4ae;">' + App.esc(p.date) + '</span>' +
                    '<div style="margin:5px 0;"><span class="mp-pill">💰 ' + App.fmtMoney(p.cash) + '</span><span class="mp-pill">👥 ' + p.fans + '</span><span class="mp-pill">📊 Доля: ' + sh + '%</span></div>' +
                    (!me ? '<div><button class="mp-btn" data-a="buy_sh" data-id="' + id + '">Акции 10% (' + App.fmtMoney(App.Eco.getStockPrice(id)) + ')</button><button class="mp-btn orange" data-a="sell_sh" data-id="' + id + '">Продать 10%</button><button class="mp-btn green" data-a="coop" data-id="' + id + '">Co-op</button><button class="mp-btn" data-a="trade" data-id="' + id + '" data-nm="' + App.esc(p.name) + '">Обмен 1х1</button></div>' : '') + '</div>';
            }).join('') : 'Нет студий в сети';
            Array.prototype.forEach.call(stBox.querySelectorAll('button'), function (btn) {
                btn.onclick = function () {
                    var a = this.getAttribute('data-a'), id = this.getAttribute('data-id');
                    if (a === 'buy_sh') App.Eco.buyShare(id); else if (a === 'sell_sh') App.Eco.sellShare(id);
                    else if (a === 'coop') App.Eco.joinCoop(id); else if (a === 'trade') UI.openTradeForm(id, this.getAttribute('data-nm'));
                };
            });
        }
        var exBox = document.getElementById('box-expo');
        if (exBox) exBox.innerHTML = App.State.activeExpo ? ('🎪 <b>' + App.esc(App.State.activeExpo.title) + '</b> <button class="mp-btn orange" id="b-join-ex">Стенд (' + App.fmtMoney(App.State.activeExpo.boothPrice) + ')</button>') : 'Нет активных выставок';
        var bJ = document.getElementById('b-join-ex'); if (bJ) bJ.onclick = function () { App.Eco.joinExpo(); };
        var sList = document.getElementById('list-stores');
        if (sList) {
            sList.innerHTML = (App.State.stores || []).map(function (s) { return '<div style="border-top:1px solid #2d3648;padding:4px 0;"><b>' + App.esc(s.name) + '</b> (' + s.cutPct + '%) ' + (s.ownerId !== App.State.myId ? '<button class="mp-btn" data-sid="' + App.esc(s.id) + '">Контракт (' + App.fmtMoney(s.advance) + ')</button>' : '') + '</div>'; }).join('');
            Array.prototype.forEach.call(sList.querySelectorAll('button'), function (b) { b.onclick = function () { App.Eco.signStoreDeal(this.getAttribute('data-sid')); }; });
        }
        var eList = document.getElementById('list-engines');
        if (eList) {
            eList.innerHTML = (App.State.engines || []).map(function (e) { return '<div style="border-top:1px solid #2d3648;padding:4px 0;"><b>' + App.esc(e.name) + '</b> (' + App.esc(e.company) + ') ' + (e.ownerId !== App.State.myId ? '<button class="mp-btn green" data-eid="' + App.esc(e.id) + '">Лицензия (' + App.fmtMoney(e.fee) + ')</button>' : '') + '</div>'; }).join('');
            Array.prototype.forEach.call(eList.querySelectorAll('button'), function (b) { b.onclick = function () { App.Eco.licenseEngine(this.getAttribute('data-eid')); }; });
        }
        var rndBox = document.getElementById('list-rnd');
        if (rndBox && App.HW.catalog) {
            var html = [];
            for (var ck in App.HW.catalog) {
                App.HW.catalog[ck].nodes.forEach(function (n) {
                    if (App.HW.unlocked.indexOf(n.id) === -1) {
                        var cost = Math.floor(n.rp * (1 + Math.max(0, n.year - App.getGameYear()) * 0.65));
                        html.push('<div style="border-top:1px solid #2d3648;padding:4px 0;">' + App.esc(n.name) + ' (' + n.year + 'г.) <button class="mp-btn" data-nid="' + n.id + '">Изучить (' + cost + ' ОИ)</button></div>');
                    }
                });
            }
            rndBox.innerHTML = html.length ? html.join('') : 'Все технологии изучены!';
            Array.prototype.forEach.call(rndBox.querySelectorAll('button'), function (b) { b.onclick = function () { App.HW.unlockNode(this.getAttribute('data-nid')); }; });
        }
        var stEl = document.getElementById('box-stats');
        if (stEl && App.State.stats) {
            var s = App.State.stats;
            stEl.innerHTML = '<b>Доходы студии:</b><br>Движки: ' + App.fmtMoney(s.engines) + ' | Магазины: ' + App.fmtMoney(s.stores) + '<br>Co-op: ' + App.fmtMoney(s.coop) + ' | Акции: ' + App.fmtMoney(s.stocks) + ' | Франшизы: ' + App.fmtMoney(s.consoles);
        }
        var topEl = document.getElementById('list-top');
        if (topEl) {
            topEl.innerHTML = (App.State.topGames || []).map(function (g, idx) {
                return '<div class="mp-card"><b>#' + (idx + 1) + ' ' + App.esc(g.title) + '</b> (' + g.score + '/10) — ' + App.esc(g.company) + (g.ownerId && g.ownerId !== App.State.myId ? '<br><button class="mp-btn orange" data-ridx="' + idx + '">Ремастер</button>' : '') + '</div>';
            }).join('');
            Array.prototype.forEach.call(topEl.querySelectorAll('button'), function (b) { b.onclick = function () { App.Eco.buyRemaster(parseInt(this.getAttribute('data-ridx'), 10)); }; });
        }
    };

    UI.initHUD = function () {
        if (typeof document === 'undefined' || !document.body || document.getElementById('mp-hud')) return;
        var st = document.createElement('style');
        st.textContent = '#mp-hud{position:fixed;top:12px;right:12px;width:410px;background:rgba(17,22,33,0.96);color:#f0f4f8;font-family:"Segoe UI",sans-serif;font-size:12px;border-radius:14px;border:1px solid rgba(100,181,246,0.3);z-index:9999;box-shadow:0 14px 38px rgba(0,0,0,0.82);overflow:hidden;}' +
            '#mp-hdr{padding:9px 14px;background:rgba(255,255,255,0.04);display:flex;justify-content:space-between;align-items:center;cursor:move;user-select:none;border-bottom:1px solid rgba(255,255,255,0.08);}' +
            '#mp-tabs{display:flex;background:rgba(0,0,0,0.25);border-bottom:1px solid rgba(255,255,255,0.08);font-size:11px;}' +
            '.mp-tab{flex:1;padding:8px 2px;text-align:center;cursor:pointer;color:#90a4ae;}' +
            '.mp-tab.active{color:#fff;background:rgba(66,165,245,0.18);font-weight:bold;border-bottom:2px solid #42a5f5;}' +
            '#mp-body{padding:10px;max-height:400px;overflow-y:auto;}' +
            '.mp-panel{display:none;}.mp-panel.active{display:block;}' +
            '.mp-card{background:rgba(255,255,255,0.04);padding:9px;border-radius:8px;margin-bottom:8px;border:1px solid rgba(255,255,255,0.08);}' +
            '.mp-btn{background:#1e88e5;color:#fff;border:none;padding:5px 8px;border-radius:5px;cursor:pointer;font-size:11px;margin:2px;font-weight:500;}' +
            '.mp-btn.green{background:#2e7d32;}.mp-btn.orange{background:#ef6c00;}' +
            '.mp-inp{width:100%;box-sizing:border-box;padding:6px 8px;margin-bottom:6px;background:#0b0f17;border:1px solid #323e54;color:#fff;border-radius:5px;}' +
            '.mp-pill{display:inline-block;background:rgba(255,255,255,0.07);padding:2px 6px;border-radius:5px;margin-right:4px;font-size:11px;}';
        document.head.appendChild(st);

        var hud = document.createElement('div');
        hud.id = 'mp-hud';
        hud.innerHTML = '<div id="mp-hdr"><b style="color:#64b5f6;">⚡ GOTODMP v' + App.version + '</b><span id="mp-stat" style="color:#ef5350;cursor:pointer;text-decoration:underline;">● ' + App.t('offline') + '</span><div><span id="mp-lang" style="cursor:pointer;background:rgba(255,255,255,0.1);padding:2px 6px;border-radius:4px;font-size:10px;margin-right:6px;">🌐 ' + App.lang.toUpperCase() + '</span><span id="mp-min" style="cursor:pointer;">[—]</span></div></div>' +
            '<div id="mp-wrap"><div id="mp-tabs">' +
            '<div class="mp-tab active" data-t="studios" data-k="tabStudios">' + App.t('tabStudios') + '</div>' +
            '<div class="mp-tab" data-t="market" data-k="tabMarket">' + App.t('tabMarket') + '</div>' +
            '<div class="mp-tab" data-t="tech" data-k="tabTech">' + App.t('tabTech') + '</div>' +
            '<div class="mp-tab" data-t="top" data-k="tabTop">' + App.t('tabTop') + '</div>' +
            '<div class="mp-tab" data-t="chat" data-k="tabChat">' + App.t('tabChat') + '</div></div>' +
            '<div id="mp-body"><div class="mp-panel active" id="p-studios"><div id="list-studios">Нет студий в сети</div></div>' +
            '<div class="mp-panel" id="p-market"><div class="mp-card"><b>Страховой фонд: <span id="val-bank" style="color:#66bb6a;">})(window.GOTODMP);</span></b><br><button class="mp-btn green" id="b-bank-in">Внести $25k</button><button class="mp-btn orange" id="b-bank-out">Снять $25k</button></div>' +
            '<div class="mp-card"><b>Выставки GDT Expo:</b><div style="display:flex;gap:4px;margin-top:4px;"><input class="mp-inp" id="inp-expo" placeholder="Название выставки" style="margin:0;"><button class="mp-btn green" id="b-expo">Открыть</button></div><div id="box-expo" style="margin-top:5px;"></div></div>' +
            '<div class="mp-card"><b>Цифровые магазины:</b><div style="display:flex;gap:4px;margin-top:4px;"><input class="mp-inp" id="inp-store" placeholder="Название магазина" style="margin:0;"><select id="sel-store-cut" style="background:#0b0f17;color:#fff;border:1px solid #323e54;border-radius:5px;"><option value="15">15%</option><option value="25">25%</option></select><button class="mp-btn green" id="b-store">Создать</button></div><div id="list-stores" style="margin-top:5px;"></div></div>' +
            '<div class="mp-card"><b>Биржа игровых движков:</b><div id="list-engines" style="margin-top:5px;"></div></div></div>' +
            '<div class="mp-panel" id="p-tech"><div class="mp-card"><b>Выпуск устройства (PC Tycoon 2):</b><select id="sel-hw-cat" class="mp-inp" style="margin-top:5px;"><option value="pc">Игровой ПК</option><option value="console">Игровая консоль</option><option value="os">Операционная система (OS)</option><option value="mb">Материнская плата / SSD</option></select><select id="sel-hw-node" class="mp-inp"></select><input class="mp-inp" id="inp-hw-title" placeholder="Название модели"><button class="mp-btn green" id="b-hw-build" style="width:100%;">Запустить производство</button></div>' +
            '<div class="mp-card"><b>Дерево R&D:</b><div id="list-rnd" style="margin-top:5px;"></div></div></div>' +
            '<div class="mp-panel" id="p-top"><div class="mp-card" id="box-stats"></div><div id="list-top"></div></div>' +
            '<div class="mp-panel" id="p-chat"><div id="box-chat" style="height:190px;overflow-y:auto;background:#0b0f17;padding:8px;border-radius:6px;margin-bottom:6px;"></div><div style="display:flex;gap:4px;"><input class="mp-inp" id="inp-chat" placeholder="Сообщение..." style="margin:0;"><button class="mp-btn" id="b-chat">OK</button></div></div></div></div>';
        document.body.appendChild(hud);

        var hdr = document.getElementById('mp-hdr');
        if (hdr && typeof document.addEventListener === 'function') {
            var drag = false, ox = 0, oy = 0;
            hdr.onmousedown = function (e) {
                if (e.target && (e.target.id === 'mp-stat' || e.target.id === 'mp-lang' || e.target.id === 'mp-min')) return;
                drag = true; var r = hud.getBoundingClientRect(); ox = e.clientX - r.left; oy = e.clientY - r.top;
                hud.style.right = 'auto'; hud.style.left = r.left + 'px'; hud.style.top = r.top + 'px';
            };
            document.addEventListener('mousemove', function (e) { if (drag) { hud.style.left = Math.max(0, e.clientX - ox) + 'px'; hud.style.top = Math.max(0, e.clientY - oy) + 'px'; } });
            document.addEventListener('mouseup', function () { drag = false; });
        }

        document.getElementById('mp-stat').onclick = function () { UI.openNetworkModal(); };
        document.getElementById('mp-lang').onclick = function () {
            App.lang = (App.lang === 'ru') ? 'en' : 'ru';
            try { localStorage.setItem('gotodmp_lang', App.lang); } catch (e) {}
            this.textContent = '🌐 ' + App.lang.toUpperCase();
            Array.prototype.forEach.call(hud.querySelectorAll('.mp-tab'), function (t) { t.textContent = App.t(t.getAttribute('data-k')); });
            UI.refreshAll();
        };
        var min = false;
        document.getElementById('mp-min').onclick = function () { min = !min; document.getElementById('mp-wrap').style.display = min ? 'none' : 'block'; this.textContent = min ? '[+]' : '[—]'; };
        var tabs = hud.querySelectorAll('.mp-tab');
        Array.prototype.forEach.call(tabs, function (tab) {
            tab.onclick = function () {
                Array.prototype.forEach.call(tabs, function (t) { t.classList.remove('active'); });
                Array.prototype.forEach.call(hud.querySelectorAll('.mp-panel'), function (p) { p.classList.remove('active'); });
                this.classList.add('active'); UI.activeTab = this.getAttribute('data-t');
                document.getElementById('p-' + UI.activeTab).classList.add('active'); UI.refreshAll();
            };
        });

        document.getElementById('b-bank-in').onclick = function () { if (GameManager.company && GameManager.company.cash >= 25000) { GameManager.company.adjustCash(-25000, 'Фонд'); App.Net.send({ type: 'bank_op', delta: 25000 }); } };
        document.getElementById('b-bank-out').onclick = function () { if (GameManager.company && App.State.bankPool >= 25000) { GameManager.company.adjustCash(25000, 'Фонд'); App.Net.send({ type: 'bank_op', delta: -25000 }); } };
        document.getElementById('b-expo').onclick = function () { App.Eco.hostExpo(document.getElementById('inp-expo').value); };
        document.getElementById('b-store').onclick = function () { App.Eco.openStore(document.getElementById('inp-store').value, document.getElementById('sel-store-cut').value); };
        document.getElementById('sel-hw-cat').onchange = function () { UI.populateHwSelect(); };
        document.getElementById('b-hw-build').onclick = function () { App.HW.buildDevice(document.getElementById('sel-hw-cat').value, document.getElementById('sel-hw-node').value, document.getElementById('inp-hw-title').value); };
        var sendChat = function () { var i = document.getElementById('inp-chat'); if (i && i.value.trim()) { App.Net.send({ type: 'chat', text: i.value.trim() }); i.value = ''; } };
        document.getElementById('b-chat').onclick = sendChat;
        document.getElementById('inp-chat').onkeydown = function (e) { if (e.key === 'Enter') sendChat(); };
        UI.populateHwSelect();
    };
})(window.GOTODMP);