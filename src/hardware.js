window.GOTODMP = window.GOTODMP || {};

(function (App) {
    var HW = App.HW;
    HW.unlocked = ['cpu_1', 'con_1', 'os_1', 'mb_1'];
    HW.myDevices = [];
    HW.registeredPlatforms = {};
    HW._lastSaveKey = null;

    HW.getSaveKey = function () {
        if (typeof GameManager === 'undefined' || !GameManager.company) return 'gotodmp_v9_hw_default';
        var c = GameManager.company;
        var raw = (c.name || 'Studio') + '_' + (c.flags && c.flags.startWeek ? c.flags.startWeek : '1');
        return 'gotodmp_v9_hw_' + raw.replace(/[^a-zA-Z0-9а-яА-Я_]/g, '_');
    };

    HW.ensureSaveLoaded = function () {
        var key = HW.getSaveKey();
        if (HW._lastSaveKey === key) return;
        HW._lastSaveKey = key;
        HW.unlocked = ['cpu_1', 'con_1', 'os_1', 'mb_1'];
        HW.myDevices = [];
        try {
            var savedHw = JSON.parse(localStorage.getItem(key) || 'null');
            if (savedHw && Array.isArray(savedHw.unlocked)) HW.unlocked = savedHw.unlocked;
            if (savedHw && Array.isArray(savedHw.myDevices)) HW.myDevices = savedHw.myDevices;
        } catch (e) {}
    };

    HW.save = function () {
        try { localStorage.setItem(HW.getSaveKey(), JSON.stringify({ unlocked: HW.unlocked, myDevices: HW.myDevices })); } catch (e) {}
    };

    HW.catalog = {
        pc: { name: 'Игровой ПК', baseCost: 160000, baseIncome: 48000, nodes: [
            { id: 'cpu_1', name: 'Архитектура 8-бит Z80 + EGA', year: 1979, rp: 0, power: 4, mult: 1.0 },
            { id: 'cpu_2', name: 'Архитектура Pentium 3D + Voodoo', year: 1991, rp: 30, power: 14, mult: 1.6 },
            { id: 'cpu_3', name: 'Архитектура 8-Core + RayTracing', year: 2003, rp: 75, power: 34, mult: 2.5 },
            { id: 'cpu_4', name: 'Квантовый ПК 1.4нм + HBM4', year: 2012, rp: 140, power: 65, mult: 3.8 }
        ]},
        console: { name: 'Игровая консоль', baseCost: 220000, baseIncome: 65000, nodes: [
            { id: 'con_1', name: 'Консоль: Картриджи 8-бит', year: 1979, rp: 0, power: 5, mult: 1.1 },
            { id: 'con_2', name: 'Консоль: 32-бит CD-ROM + 3D', year: 1993, rp: 40, power: 18, mult: 1.8 },
            { id: 'con_3', name: 'Консоль: HD Blu-Ray + Онлайн', year: 2004, rp: 85, power: 42, mult: 2.8 },
            { id: 'con_4', name: 'Консоль: 8K OLED + Нейро-SSD', year: 2013, rp: 150, power: 78, mult: 4.2 }
        ]},
        os: { name: 'Операционная система (OS)', baseCost: 140000, baseIncome: 45000, nodes: [
            { id: 'os_1', name: 'ОС: Текстовая консоль DOS', year: 1979, rp: 0, power: 3, mult: 1.0 },
            { id: 'os_2', name: 'ОС: Оконный GUI 32-bit', year: 1990, rp: 35, power: 12, mult: 1.6 },
            { id: 'os_3', name: 'ОС: 64-bit + Игровой API', year: 2001, rp: 70, power: 28, mult: 2.4 },
            { id: 'os_4', name: 'ОС: Облачная ИИ-платформа', year: 2011, rp: 135, power: 55, mult: 3.5 }
        ]},
        mb: { name: 'Комплектующие / SSD', baseCost: 95000, baseIncome: 28000, nodes: [
            { id: 'mb_1', name: 'Платы ISA + Дискеты', year: 1979, rp: 0, power: 2, mult: 1.0 },
            { id: 'mb_2', name: 'Шины PCI-E + HDD 7200', year: 1992, rp: 25, power: 10, mult: 1.5 },
            { id: 'mb_3', name: 'Память DDR5 + NVMe Gen5', year: 2005, rp: 65, power: 25, mult: 2.3 }
        ]}
    };

    HW.getMyConsole = function () {
        HW.ensureSaveLoaded();
        for (var i = HW.myDevices.length - 1; i >= 0; i--) {
            if (HW.myDevices[i].cat === 'console') return HW.myDevices[i].rawTitle;
        }
        return null;
    };

    // Встраиваем ветки железа и ОС прямо в стандартное окно "Исследования" самой игры GDT
    HW.injectNativeHardwareResearch = function () {
        if (typeof Research === 'undefined' || !Array.isArray(Research.SpecialItems)) return;
        HW.ensureSaveLoaded();
        var curYear = App.getGameYear();
        for (var ck in HW.catalog) {
            var nodes = HW.catalog[ck].nodes;
            for (var i = 0; i < nodes.length; i++) {
                var n = nodes[i];
                if (n.rp <= 0) continue;
                var rid = 'gotodmp_hw_' + n.id;
                var existing = null;
                for (var j = 0; j < Research.SpecialItems.length; j++) {
                    if (Research.SpecialItems[j].id === rid) { existing = Research.SpecialItems[j]; break; }
                }
                var ahead = Math.max(0, n.year - curYear);
                var dynCost = Math.floor(n.rp * (1 + ahead * 0.65));
                if (!existing) {
                    (function (nodeObj, resId) {
                        Research.SpecialItems.push({
                            id: resId,
                            name: '🔧 [R&D Железа] ' + nodeObj.name,
                            pointsCost: dynCost,
                            duration: 2800,
                            category: 'Hardware',
                            categoryDisplayName: 'R&D Железо и ОС',
                            canResearch: function () {
                                HW.ensureSaveLoaded();
                                return HW.unlocked.indexOf(nodeObj.id) === -1;
                            },
                            complete: function () {
                                HW.ensureSaveLoaded();
                                if (HW.unlocked.indexOf(nodeObj.id) === -1) {
                                    HW.unlocked.push(nodeObj.id);
                                    HW.save();
                                    App.toast('R&D Завершено!', 'Открыта технология: ' + nodeObj.name, 'ok');
                                }
                            }
                        });
                    })(n, rid);
                } else {
                    existing.pointsCost = dynCost;
                }
            }
        }
    };
    HW.openNativeBuildModal = function () {
        if (typeof document === 'undefined' || !document.body) return;
        HW.ensureSaveLoaded();
        var old = document.getElementById('gotodmp-native-hw-modal');
        if (old) old.remove();

        var ov = document.createElement('div');
        ov.id = 'gotodmp-native-hw-modal';
        ov.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.65);z-index:999998;display:flex;align-items:center;justify-content:center;font-family:"Segoe UI",sans-serif;';
        var win = document.createElement('div');
        win.style.cssText = 'width:430px;background:#f4f5f7;color:#222;border:3px solid #e67e22;border-radius:12px;box-shadow:0 18px 45px rgba(0,0,0,0.75);overflow:hidden;';
        win.innerHTML = '<div style="background:#e67e22;color:#fff;padding:11px 16px;font-size:15px;font-weight:bold;display:flex;justify-content:space-between;align-items:center;"><span>🖥️ Разработка устройства / ОС</span><button id="nhw-close" style="background:rgba(0,0,0,0.2);color:#fff;border:none;border-radius:50%;width:24px;height:24px;cursor:pointer;">✕</button></div>' +
            '<div style="padding:16px;">' +
            '<div style="font-size:12px;font-weight:bold;color:#555;margin-bottom:4px;">Тип продукта:</div>' +
            '<select id="nhw-cat" style="width:100%;padding:8px;margin-bottom:10px;border:1px solid #ccc;border-radius:6px;font-size:13px;"><option value="pc">Игровой ПК</option><option value="console">Игровая консоль (появится у друзей в GDT)</option><option value="os">Операционная система (OS)</option><option value="mb">Комплектующие / SSD</option></select>' +
            '<div style="font-size:12px;font-weight:bold;color:#555;margin-bottom:4px;">Архитектура (открывается в меню «Исследования»):</div>' +
            '<select id="nhw-node" style="width:100%;padding:8px;margin-bottom:10px;border:1px solid #ccc;border-radius:6px;font-size:13px;"></select>' +
            '<div style="font-size:12px;font-weight:bold;color:#555;margin-bottom:4px;">Название модели:</div>' +
            '<input id="nhw-title" placeholder="Например: Zedex Station X" style="width:100%;box-sizing:border-box;padding:8px;margin-bottom:10px;border:1px solid #ccc;border-radius:6px;font-size:13px;">' +
            '<div id="nhw-cost-info" style="font-size:12px;color:#2e7d32;font-weight:bold;margin-bottom:12px;"></div>' +
            '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
            '<button id="nhw-cancel" style="padding:8px 14px;background:#7f8c8d;color:#fff;border:none;border-radius:6px;cursor:pointer;">Отмена</button>' +
            '<button id="nhw-go" style="padding:8px 16px;background:#27ae60;color:#fff;border:none;border-radius:6px;font-weight:bold;cursor:pointer;">Запустить производство</button>' +
            '</div></div>';
        ov.appendChild(win);
        document.body.appendChild(ov);

        var catSel = document.getElementById('nhw-cat');
        var nodeSel = document.getElementById('nhw-node');
        var infoEl = document.getElementById('nhw-cost-info');

        function updateNodes() {
            var cat = HW.catalog[catSel.value];
            if (!cat) return;
            nodeSel.innerHTML = cat.nodes.map(function (n) {
                var ok = HW.unlocked.indexOf(n.id) !== -1;
                return '<option value="' + n.id + '"' + (ok ? '' : ' disabled') + '>' + n.name + (ok ? '' : ' [Изучите в Исследованиях]') + '</option>';
            }).join('');
            var curNode = cat.nodes.filter(function (x) { return x.id === nodeSel.value; })[0] || cat.nodes[0];
            var mult = (App.State.worldEvent && App.State.worldEvent.id === 'chip_shortage') ? 2.0 : 1.0;
            var price = App.Eco.eraPrice(Math.floor(cat.baseCost * curNode.mult * 0.6 * mult));
            infoEl.textContent = 'Стоимость разработки: ' + App.fmtMoney(price) + (mult > 1 ? ' (Дефицит чипов ×2!)' : '');
        }
        catSel.onchange = updateNodes;
        nodeSel.onchange = updateNodes;
        updateNodes();

        document.getElementById('nhw-close').onclick = function () { ov.remove(); };
        document.getElementById('nhw-cancel').onclick = function () { ov.remove(); };
        document.getElementById('nhw-go').onclick = function () {
            HW.buildDevice(catSel.value, nodeSel.value, document.getElementById('nhw-title').value);
            ov.remove();
        };
    };
    HW.buildDevice = function (catKey, nodeId, title) { if (typeof Sound !== 'undefined' && Sound.click) try { Sound.click(); } catch(e) {}
        HW.ensureSaveLoaded();
        var c = GameManager.company;
        var cat = HW.catalog[catKey];
        if (!c || !cat) return;
        var name = (title || '').trim();
        if (!name) return App.toast(App.t('toastErr'), 'Введите название устройства!', 'err');
        var node = cat.nodes.filter(function (n) { return n.id === nodeId; })[0];
        if (!node || HW.unlocked.indexOf(node.id) === -1) return App.toast(App.t('toastErr'), 'Сначала изучите технологию в меню «Исследования»!', 'err');

        var mult = (App.State.worldEvent && App.State.worldEvent.id === 'chip_shortage') ? 2.0 : 1.0;
        var cost = App.Eco.eraPrice(Math.floor(cat.baseCost * node.mult * 0.6 * mult));
        if (c.cash < cost) return App.toast(App.t('toastErr'), App.t('noCash') + App.fmtMoney(cost), 'err');

        c.adjustCash(-cost, 'Выпуск ' + cat.name + ': ' + name);
        var item = {
            id: 'hw_' + Date.now(), cat: catKey, ownerId: App.State.myId, company: c.name,
            type: cat.name, rawTitle: name, name: name + ' (' + node.name + ')',
            power: node.power, baseIncome: Math.floor(cat.baseIncome * node.mult * 0.88), week: c.currentWeek || 1
        };
        HW.myDevices.push(item);
        HW.save();
        App.Net.send({ type: 'hw_release', item: item });
        App.toast('Релиз устройства!', cat.name + ' «' + name + '» вышел на рынок!', 'ok');
    };

    HW.monthlyTick = function () {
        if (typeof GameManager === 'undefined' || !GameManager.company) return;
        HW.ensureSaveLoaded();
        var c = GameManager.company;
        if ((c.currentWeek % 4) !== 0) return;

        var hasOs = HW.myDevices.some(function (d) { return d.cat === 'os'; });
        if (hasOs) c.researchPoints += 2;

        var profit = 0;
        for (var i = 0; i < HW.myDevices.length; i++) {
            var d = HW.myDevices[i];
            var decay = Math.max(0.15, 1 - ((c.currentWeek - d.week) / 120));
            profit += Math.floor(d.baseIncome * decay);
        }
        profit = App.Eco.applyAntiMonopoly(profit);
        if (profit > 1000) {
            c.adjustCash(profit, 'Ежемесячные продажи железа и ОС');
            c.fans += Math.floor(profit / 220);
        }
    };

        HW.syncConsoles = function () {
        if (typeof GDT === 'undefined' || typeof GDT.addPlatform !== 'function') return;
        var cacheKey = 'gotodmp_known_plats_' + HW.getSaveKey();
        var known = {};
        try { known = JSON.parse(localStorage.getItem(cacheKey) || '{}') || {}; } catch (e) {}

        var changed = false;
        for (var pid in App.State.players) {
            if (pid === App.State.myId) continue;
            var p = App.State.players[pid];
            if (p && p.consoleName) {
                var platId = 'v9_plat_' + pid;
                if (!known[platId] || known[platId].consoleName !== p.consoleName) {
                    known[platId] = { consoleName: p.consoleName, company: p.name, year: App.getGameYear() };
                    changed = true;
                }
            }
        }
        if (changed) {
            try { localStorage.setItem(cacheKey, JSON.stringify(known)); } catch (e) {}
        }

        for (var id in known) {
            if (HW.registeredPlatforms[id]) continue;
            var info = known[id];
            HW.registeredPlatforms[id] = info.consoleName;
            var y = info.year || App.getGameYear();
            try {
                GDT.addPlatform({
                    id: id, name: info.consoleName + ' (' + info.company + ')', company: info.company,
                    startAmount: 1.5, unitsSold: 2.0, licencePrize: 35000, published: y + '/1/1',
                    platformRetireDate: (y + 12) + '/12/4', developmentCosts: 30000,
                    genreWeightings: [0.9, 0.9, 0.9, 0.9, 0.9, 0.9], audienceWeightings: [0.9, 1.0, 0.9], techLevel: 4, events: []
                });
            } catch (e) {}
        }
    };

    HW.patchNativeResearch = function () {
        HW.injectNativeHardwareResearch();
        if (typeof Research === 'undefined' || typeof GameManager === 'undefined' || !GameManager.company) return;
        var curYear = App.getGameYear();
        var pools = [Research.BasicItems, Research.EngineItems, Research.SpecialItems];
        if (typeof Research.getAllItems === 'function') { try { pools.push(Research.getAllItems()); } catch (e) {} }

        for (var p = 0; p < pools.length; p++) {
            var arr = pools[p];
            if (!Array.isArray(arr)) continue;
            for (var i = 0; i < arr.length; i++) {
                var item = arr[i];
                if (!item || !item.id || item.id.indexOf('gotodmp_hw_') === 0 || item.id === 'NewTopic' || item.id === 'CustomEngine' || item.id === 'Training') continue;
                if (!item._v9Patched) {
                    item._v9Patched = true;
                    item._origName = item.name;
                    item._origCost = item.pointsCost || 15;
                    item._origCat = item.categoryDisplayName || item.category || '';
                    item._unlockYear = item.releaseWeek ? (1979 + Math.floor(item.releaseWeek / 48)) : (1979 + Math.max(0, ((item.techLevel || item.v || 1) - 1) * 3));
                    (function (it) {
                        it.canResearch = function (comp) {
                            var done = (comp && comp.researchCompleted) ? comp.researchCompleted : [];
                            for (var k = 0; k < done.length; k++) { if (done[k] && done[k].id === it.id) return false; }
                            return true;
                        };
                    })(item);
                }
                if (curYear >= item._unlockYear) {
                    item.name = item._origName;
                    item.pointsCost = item._origCost;
                    item.categoryDisplayName = (item._origCat.indexOf('Общ') !== -1 || item.category === 'General') ? 'Общее' : 'Игровые технологии';
                } else {
                    var ahead = Math.max(1, item._unlockYear - curYear);
                    item.pointsCost = Math.floor(item._origCost * (2.2 + ahead * 0.5));
                    item.name = '🔮 [' + item._unlockYear + ' г.] ' + item._origName + ' (Прорыв)';
                    item.categoryDisplayName = 'Технологии будущего (Раньше срока)';
                }
            }
        }
    };
})(window.GOTODMP);