# GOTODMP — Multiplayer Mod for Game Dev Tycoon (v9.2.3)

A full-featured cooperative and competitive multiplayer mod for **Game Dev Tycoon** (works over LAN or virtual networks like Radmin VPN / Hamachi using a built-in zero-dependency WebSocket server).

---

## Key Features

### 🌐 Built-In Multiplayer & World Synchronization
* **Zero External Dependencies:** Pure Node.js WebSocket host (`port 8080`) integrated directly into the game.
* **Chunked Save Transfer:** Synchronize your world state with friends in one click (`Sync World`) using gzip-compressed save snapshots.
* **Unified World Era (`worldYear`):** Market prices, royalties, and contracts dynamically scale to the average year of all connected studios.
* **Auto-Pause & Speed Sync:** Synchronize pause states across all players or trigger automatic pause when a partner disconnects.

### 📈 Stock Market, Trade & Economy
* **Studio Stock Exchange:** Buy and sell up to **80%** of rival studios' shares (20% founder stake protected) with server-side ledger validation.
* **Automatic Dividends:** Shareholders receive automatic payouts whenever a studio releases a successful game (`score >= 5.0`).
* **1-on-1 Direct Trade:** Negotiate custom cash and equity deals with other players through a dedicated trade modal.
* **Shared Insurance Fund:** Pool capital with partners to survive market downturns.

### 🛠️ Game Engines, Digital Stores & Co-op
* **Game Engine Marketplace:** Publish custom engines and earn progressive royalties (**5% / 10% / 15%**) on partner releases.
* **Digital Storefronts:** Open your own distribution platform (`15%` or `25%` cut), pay upfront advances, and collect sales commissions.
* **Co-op Game Development:** Invest cash and Research Points into a partner's active project for a **40%** revenue share.
* **Franchise Remasters & GDT Expo:** Buy remaster rights to top-charting games or host global expos for massive Hype boosts.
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
            '<div class="mp-panel" id="p-market"><div class="mp-card"><b>Страховой фонд: <span id="val-bank" style="color:#66bb6a;">$0</span></b><br><button class="mp-btn green" id="b-bank-in">Внести $25k</button><button class="mp-btn orange" id="b-bank-out">Снять $25k</button></div>' +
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
            hud.querySelectorAll('.mp-tab').forEach(function (t) { t.textContent = App.t(t.getAttribute('data-k')); });
            UI.refreshAll();
        };
        var min = false;
        document.getElementById('mp-min').onclick = function () { min = !min; document.getElementById('mp-wrap').style.display = min ? 'none' : 'block'; this.textContent = min ? '[+]' : '[—]'; };
        var tabs = hud.querySelectorAll('.mp-tab');
        tabs.forEach(function (tab) {
            tab.onclick = function () {
                tabs.forEach(function (t) { t.classList.remove('active'); });
                hud.querySelectorAll('.mp-panel').forEach(function (p) { p.classList.remove('active'); });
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

    UI.setStatus = function (txt, col) { var el = document.getElementById('mp-stat'); if (el) { el.textContent = '● ' + txt; el.style.color = col; } };
    UI.addChat = function (author, text) {
        var box = document.getElementById('box-chat'); if (!box) return;
        var d = document.createElement('div'); d.innerHTML = '<b style="color:#64b5f6;">' + App.esc(author) + ':</b> ' + App.esc(text);
        box.appendChild(d); box.scrollTop = box.scrollHeight;
    };
$utf8NoBom = New-Object System.Text.UTF8Encoding $false
$uiPath = "D:\GOTODMP_Dev\src\ui.js"

$part2a = @'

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
            '<div class="mp-panel" id="p-market"><div class="mp-card"><b>Страховой фонд: <span id="val-bank" style="color:#66bb6a;">$0</span></b><br><button class="mp-btn green" id="b-bank-in">Внести $25k</button><button class="mp-btn orange" id="b-bank-out">Снять $25k</button></div>' +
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
            hud.querySelectorAll('.mp-tab').forEach(function (t) { t.textContent = App.t(t.getAttribute('data-k')); });
            UI.refreshAll();
        };
        var min = false;
        document.getElementById('mp-min').onclick = function () { min = !min; document.getElementById('mp-wrap').style.display = min ? 'none' : 'block'; this.textContent = min ? '[+]' : '[—]'; };
        var tabs = hud.querySelectorAll('.mp-tab');
        tabs.forEach(function (tab) {
            tab.onclick = function () {
                tabs.forEach(function (t) { t.classList.remove('active'); });
                hud.querySelectorAll('.mp-panel').forEach(function (p) { p.classList.remove('active'); });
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