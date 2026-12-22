(function () {
    var queue = [
        'mods/GOTODMP/core.js',
        'mods/GOTODMP/net.js',
        'mods/GOTODMP/economy.js',
        'mods/GOTODMP/hardware.js',
        'mods/GOTODMP/ui.js'
    ];

    function loadSequential(idx, done) {
        if (idx >= queue.length) { done(); return; }
        GDT.loadJs([queue[idx]], function () {
            loadSequential(idx + 1, done);
        }, function (err) {
            console.error('[GOTODMP] Failed to load:', queue[idx], err);
        });
    }

    function startMod() {
        var App = window.GOTODMP;
        if (!App || !App.UI || !App.HW || !App.Eco || !App.Net) {
            setTimeout(startMod, 100);
            return;
        }
        App.UI.initHUD();
        App.HW.patchNativeResearch();
        App.HW.syncConsoles();

        if (typeof UI !== 'undefined' && typeof UI.showContextMenu === 'function' && !UI.showContextMenu._v9Hook) {
            var origCtx = UI.showContextMenu;
            UI.showContextMenu = function (items, pos) {
                if (Array.isArray(items) && GameManager && GameManager.company) {
                    var hasDev = items.some(function (it) { return it && (it.label === 'Создать игру' || it.label === 'Develop New Game' || it.id === 'developNewGame'); });
                    if (hasDev) {
                        items.push({
                            label: '🖥️ Создать устройство / ОС',
                            action: function () { App.HW.openNativeBuildModal(); }
                        });
                    }
                }
                return origCtx.apply(this, arguments);
            };
            UI.showContextMenu._v9Hook = true;
        }

        if (typeof UI !== 'undefined' && typeof UI.togglePauseMenu === 'function' && !UI.togglePauseMenu._v9Hook) {
            var origPause = UI.togglePauseMenu;
            UI.togglePauseMenu = function () {
                var res = origPause.apply(this, arguments);
                setTimeout(function () {
                    if (document.getElementById('gotodmp-v9-pause-btn')) return;
                    var btns = document.querySelectorAll('.orangeButton, .windowButton, button');
                    for (var i = 0; i < btns.length; i++) {
                        var t = (btns[i].textContent || '').trim();
                        if (t === 'Моды' || t === 'Mods' || t === 'Настройки' || t === 'Settings') {
                            var clone = btns[i].cloneNode(true);
                            clone.id = 'gotodmp-v9-pause-btn';
                            clone.textContent = '⚡ Мультиплеер (GOTODMP v' + App.version + ')';
                            clone.style.marginTop = '6px';
                            clone.onclick = function (e) { e.preventDefault(); e.stopPropagation(); App.UI.openNetworkModal(); };
                            if (btns[i].parentNode) btns[i].parentNode.insertBefore(clone, btns[i].nextSibling);
                            break;
                        }
                    }
                }, 40);
                return res;
            };
            UI.togglePauseMenu._v9Hook = true;
        }

        if (typeof UI !== 'undefined' && typeof UI.showResearchMenu === 'function' && !UI.showResearchMenu._v9Hook) {
            var origRes = UI.showResearchMenu;
            UI.showResearchMenu = function () {
                App.HW.patchNativeResearch();
        App.HW.syncConsoles();
                return origRes.apply(this, arguments);
            };
            UI.showResearchMenu._v9Hook = true;
        }

        if (typeof GDT !== 'undefined' && GDT.eventKeys) {
            GDT.on(GDT.eventKeys.gameplay.weekProceeded, function () { App.HW.monthlyTick(); });
            GDT.on(GDT.eventKeys.gameplay.afterReleaseGame, function (e) {
                var g = e.game || e;
                if (!g || !GameManager || !GameManager.company) return;
                var avg = 7.0;
                if (g.reviews && g.reviews.length > 0) {
                    var sum = 0;
                    for (var r = 0; r < g.reviews.length; r++) sum += g.reviews[r].score;
                    avg = (sum / g.reviews.length).toFixed(1);
                }
                var rev = g.totalSalesCash || 150000;
                App.Eco.onGameRelease(g, avg, rev);
                App.Net.send({
                    type: 'game_released',
                    gameInfo: { ownerId: App.State.myId, company: GameManager.company.name, title: g.title, genre: g.genre ? g.genre.name : 'Action', score: avg }
                });
            });
        }

        var phase = 0;
        setInterval(function () {
            phase = (phase + 1) % 3;
            if (phase === 0) { App.trimBubbles(); App.Net.sendSync(); }
            else if (phase === 1) { App.Eco.scanEngines(); }
            else if (phase === 2) { App.HW.patchNativeResearch();
        App.HW.syncConsoles(); }
        }, 2000);
    }

    if (typeof GDT !== 'undefined' && typeof GDT.loadJs === 'function') {
        loadSequential(0, startMod);
    }
})();