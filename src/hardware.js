window.GOTODMP = window.GOTODMP || {};

(function (App) {
    var HW = App.HW;
    HW.unlocked = ['cpu_1', 'gpu_1', 'mb_1', 'ssd_1', 'os_1', 'con_1'];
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
            { id: 'cpu_1', name: '8-бит Z80 + EGA', year: 1979, rp: 0, power: 4, mult: 1.0 },
            { id: 'cpu_2', name: 'Pentium 3D + Voodoo', year: 1991, rp: 30, power: 14, mult: 1.6 },
            { id: 'cpu_3', name: '8-Core + RayTracing GPU', year: 2003, rp: 75, power: 34, mult: 2.5 },
            { id: 'cpu_4', name: 'Квантовый ПК 1.4нм + HBM4', year: 2012, rp: 140, power: 65, mult: 3.8 }
        ]},
        console: { name: 'Игровая консоль', baseCost: 220000, baseIncome: 65000, nodes: [
            { id: 'con_1', name: 'Картриджи 8-бит', year: 1979, rp: 0, power: 5, mult: 1.1 },
            { id: 'con_2', name: '32-бит CD-ROM + 3D', year: 1993, rp: 40, power: 18, mult: 1.8 },
            { id: 'con_3', name: 'HD Blu-Ray + Онлайн', year: 2004, rp: 85, power: 42, mult: 2.8 },
            { id: 'con_4', name: '8K OLED + Нейро-SSD', year: 2013, rp: 150, power: 78, mult: 4.2 }
        ]},
        os: { name: 'Операционная система (OS)', baseCost: 140000, baseIncome: 45000, nodes: [
            { id: 'os_1', name: 'Текстовая консоль DOS', year: 1979, rp: 0, power: 3, mult: 1.0 },
            { id: 'os_2', name: 'Оконный интерфейс GUI 32-bit', year: 1990, rp: 35, power: 12, mult: 1.6 },
            { id: 'os_3', name: '64-bit OS + Игровой API', year: 2001, rp: 70, power: 28, mult: 2.4 },
            { id: 'os_4', name: 'Облачная ИИ-ОС', year: 2011, rp: 135, power: 55, mult: 3.5 }
        ]},
        mb: { name: 'Материнская плата / SSD', baseCost: 95000, baseIncome: 28000, nodes: [
            { id: 'mb_1', name: 'ISA + Дискеты', year: 1979, rp: 0, power: 2, mult: 1.0 },
            { id: 'mb_2', name: 'PCI-E + HDD 7200', year: 1992, rp: 25, power: 10, mult: 1.5 },
            { id: 'mb_3', name: 'DDR5 + NVMe Gen5', year: 2005, rp: 65, power: 25, mult: 2.3 }
        ]}
    };

    HW.getMyConsole = function () {
        for (var i = HW.myDevices.length - 1; i >= 0; i--) {
            if (HW.myDevices[i].cat === 'console') return HW.myDevices[i].rawTitle;
        }
        return null;
    };

    HW.unlockNode = function (nodeId) { HW.ensureSaveLoaded();
        var c = GameManager.company;
        if (!c || HW.unlocked.indexOf(nodeId) !== -1) return;
        var target = null;
        for (var k in HW.catalog) {
            HW.catalog[k].nodes.forEach(function (n) { if (n.id === nodeId) target = n; });
        }
        if (!target) return;
        var ahead = Math.max(0, target.year - App.getGameYear());
        var cost = Math.floor(target.rp * (1 + ahead * 0.65));
        if (c.researchPoints < cost) return App.toast(App.t('toastErr'), App.t('noRp') + ' (' + cost + ' ОИ)', 'err');

        c.researchPoints -= cost;
        HW.unlocked.push(nodeId);
        HW.save();
        App.toast('R&D Завершено!', 'Открыта технология: ' + target.name, 'ok');
        if (App.UI.refreshAll) App.UI.refreshAll();
    };

    HW.buildDevice = function (catKey, nodeId, title) { HW.ensureSaveLoaded();
        var c = GameManager.company;
        var cat = HW.catalog[catKey];
        if (!c || !cat) return;
        var name = (title || '').trim();
        if (!name) return App.toast(App.t('toastErr'), 'Введите название устройства!', 'err');
        var node = cat.nodes.filter(function (n) { return n.id === nodeId; })[0];
        if (!node || HW.unlocked.indexOf(node.id) === -1) return App.toast(App.t('toastErr'), 'Сначала изучите выбранную технологию!', 'err');

        var cost = App.Eco.eraPrice(Math.floor(cat.baseCost * node.mult * 0.6));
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
        if (App.UI.refreshAll) App.UI.refreshAll();
    };
    HW.monthlyTick = function () { HW.ensureSaveLoaded();
        if (typeof GameManager === 'undefined' || !GameManager.company) return;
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
            c.adjustCash(profit, 'Продажи железа и ОС (PC Tycoon 2)');
            c.fans += Math.floor(profit / 220);
        }
    };

    HW.syncConsoles = function () {
        if (typeof GDT === 'undefined' || typeof GDT.addPlatform !== 'function' || !GameManager || !GameManager.company) return;
        for (var pid in App.State.players) {
            if (pid === App.State.myId) continue;
            var p = App.State.players[pid];
            if (!p || !p.consoleName) continue;
            var platId = 'v9_plat_' + pid;
            if (HW.registeredPlatforms[platId]) continue;
            HW.registeredPlatforms[platId] = p.consoleName;
            var y = App.getGameYear();
            try {
                GDT.addPlatform({
                    id: platId, name: p.consoleName + ' (' + p.name + ')', company: p.name,
                    startAmount: 1.5, unitsSold: 2.0, licencePrize: 35000, published: y + '/1/1',
                    platformRetireDate: (y + 12) + '/12/4', developmentCosts: 30000,
                    genreWeightings: [0.9, 0.9, 0.9, 0.9, 0.9, 0.9], audienceWeightings: [0.9, 1.0, 0.9], techLevel: 4, events: []
                });
                App.toast('Новая консоль в GDT!', '«' + p.consoleName + '» от ' + p.name + ' доступна при создании игр!', 'info');
            } catch (e) {}
        }
    };

    HW.patchNativeResearch = function () {
        if (typeof Research === 'undefined' || typeof GameManager === 'undefined' || !GameManager.company) return;
        var curYear = App.getGameYear();
        var pools = [Research.BasicItems, Research.EngineItems, Research.SpecialItems];
        if (typeof Research.getAllItems === 'function') { try { pools.push(Research.getAllItems()); } catch (e) {} }

        for (var p = 0; p < pools.length; p++) {
            var arr = pools[p];
            if (!Array.isArray(arr)) continue;
            for (var i = 0; i < arr.length; i++) {
                var item = arr[i];
                if (!item || !item.id || item.id === 'NewTopic' || item.id === 'CustomEngine' || item.id === 'Training') continue;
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