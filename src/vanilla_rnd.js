window.MyMP = window.MyMP || {};

(function (MP) {
    MP.unlockedDevNodes = MP.unlockedDevNodes || [];
    var fs = require('fs');
    var path = require('path');
    var devSavePath = path.join('mods', 'GOTODMP', 'mp_dev_nodes.json');

    MP.loadDevNodes = function () {
        try {
            if (fs.existsSync(devSavePath)) {
                var arr = JSON.parse(fs.readFileSync(devSavePath, 'utf8'));
                if (Array.isArray(arr)) MP.unlockedDevNodes = arr;
            }
        } catch (e) {}
    };

    MP.saveDevNodes = function () {
        try {
            fs.writeFileSync(devSavePath, JSON.stringify(MP.unlockedDevNodes), 'utf8');
        } catch (e) {}
    };
    MP.loadDevNodes();

    MP.initDevNodes = function () {
        if (!MP.devicesTree) return;
        for (var dKey in MP.devicesTree) {
            var dev = MP.devicesTree[dKey];
            for (var s = 0; s < dev.slots.length; s++) {
                var firstNode = dev.slots[s].nodes[0];
                if (firstNode && MP.unlockedDevNodes.indexOf(firstNode.id) === -1) {
                    MP.unlockedDevNodes.push(firstNode.id);
                }
            }
        }
    };
    MP.initDevNodes();

    MP.getDevNodeCost = function (node) {
        var curYear = MP.getGameYear ? MP.getGameYear() : 1979;
        var ahead = Math.max(0, node.year - curYear);
        var rpCost = Math.floor(node.rp * (1 + ahead * 0.5));
        return { rp: rpCost, baseRp: node.rp, ahead: ahead, curYear: curYear };
    };

    MP.unlockDevNode = function (nodeId) {
        var c = GameManager.company;
        if (!c || !MP.devicesTree) return;
        var target = null;
        for (var dKey in MP.devicesTree) {
            var slots = MP.devicesTree[dKey].slots;
            for (var s = 0; s < slots.length; s++) {
                for (var n = 0; n < slots[s].nodes.length; n++) {
                    if (slots[s].nodes[n].id === nodeId) target = slots[s].nodes[n];
                }
            }
        }
        if (!target || MP.unlockedDevNodes.indexOf(target.id) !== -1) return;

        var info = MP.getDevNodeCost(target);
        if (info.ahead > 0) {
            if (!confirm('Сейчас ' + info.curYear + ' г., а «' + target.name + '» появится в ' + target.year + ' г. (+' + info.ahead + ' лет)!\nОгромные затраты: ' + info.rp + ' ОИ (вместо ' + info.baseRp + ' ОИ).\nИзучить сейчас?')) return;
        }
        if (c.researchPoints < info.rp) return alert('Недостаточно ОИ! Нужно ' + info.rp + ' ОИ');

        c.researchPoints -= info.rp;
        MP.unlockedDevNodes.push(target.id);
        if (MP.saveDevNodes) MP.saveDevNodes();
        MP.notify('R&D Завершено!', 'Открыто: «' + target.name + '» (-' + info.rp + ' ОИ)');
        if (MP.renderDevicesTreeModal) MP.renderDevicesTreeModal();
        if (MP.refreshDeviceBuilder) MP.refreshDeviceBuilder();
    };

    MP.buildCustomDevice = function (devKey, selectedNodeIds, customTitle, designIdx, clockBoost, retailPrice) {
        var c = GameManager.company;
        if (!c || !MP.devicesTree) return;
        var title = (customTitle || '').trim();
        if (!title) return alert('Введите название модели!');
        var dev = MP.devicesTree[devKey];
        if (!dev) return;

        var totalPower = 0;
        var totalTdp = 0;
        var totalMult = 1.0;

        for (var s = 0; s < dev.slots.length; s++) {
            var slot = dev.slots[s];
            var chosenId = selectedNodeIds[slot.key];
            var found = slot.nodes[0];
            for (var n = 0; n < slot.nodes.length; n++) {
                if (slot.nodes[n].id === chosenId) { found = slot.nodes[n]; break; }
            }
            if (MP.unlockedDevNodes.indexOf(found.id) === -1) {
                return alert('Компонент «' + found.name + '» не изучен! Откройте его в Дереве R&D.');
            }
            totalPower += found.power;
            totalTdp += (found.tdp || 10);
            totalMult += (found.mult - 1.0);
        }

        var boost = Math.max(0, Math.min(50, parseInt(clockBoost, 10) || 0));
        totalPower = Math.floor(totalPower * (1 + boost / 100));
        totalTdp = Math.floor(totalTdp * (1 + (boost * 1.4) / 100));

        var designName = dev.designs[designIdx] || dev.designs[0];
        var eraM = MP.getEraMult ? MP.getEraMult() : 1.0;
        var finalCost = Math.floor(dev.baseCost * (1 + (totalMult - 1) * 0.45) * (1 + designIdx * 0.08) * eraM);

        if (c.cash < finalCost) return alert('Недостаточно денег! Нужно ' + MP.fmtMoney(finalCost));
        c.adjustCash(-finalCost, 'Разработка (PC Tycoon): ' + title);

        var price = Math.max(100, parseInt(retailPrice, 10) || 500);
        var priceRatio = (totalPower * 65) / price;
        var rawScore = 6.5 + (designIdx * 0.4) + (boost * 0.02) + ((priceRatio - 1) * 2.5) + (Math.random() * 1.2 - 0.5);
        if (boost > 35 && designIdx < 2) rawScore -= 1.5;
        var reviewScore = Math.max(1.5, Math.min(10.0, rawScore)).toFixed(1);

        var monthlyIncome = Math.floor(dev.baseIncome * totalMult * (parseFloat(reviewScore) / 7.0));

        var newItem = {
            id: 'dev_' + Date.now(), ownerId: MP.myId, company: c.name, type: dev.name,
            name: title + ' [' + designName + ', +' + boost + '% OC]',
            power: totalPower, score: reviewScore, baseIncome: monthlyIncome, week: c.currentWeek || 1
        };

        MP.myHardware = MP.myHardware || [];
        MP.myHardware.push(newItem);
        MP.send({ type: 'hw_release', item: newItem });
        if (MP.checkChallengeComplete) MP.checkChallengeComplete('hw_power', totalPower);

        MP.notify('Релиз ' + dev.name + ' (' + reviewScore + '/10)!', '«' + title + '» | Мощь: ' + totalPower + ' pts | TDP: ' + totalTdp + 'W');
    };

        MP.unifiedHardwareTick = function () {
        if (typeof GameManager === 'undefined' || !GameManager.company) return;
        var c = GameManager.company;
        if ((c.currentWeek % 4) !== 0) return;

        // Пассивный бонус +2 RP в месяц, если студия выпустила собственную Операционную систему (OS)
        var hasOs = (MP.myHardware || []).some(function (h) { return h.type && h.type.indexOf('Операционная') !== -1; });
        if (hasOs) c.researchPoints += 2;

        if (!MP.myHardware || MP.myHardware.length === 0) return;
        var totalProfit = 0;
        var crisisMult = (MP.worldEvent && MP.worldEvent.type === 'chip_shortage') ? 2.0 : 1.0;

        for (var i = 0; i < MP.myHardware.length; i++) {
            var hw = MP.myHardware[i];
            var age = Math.max(0, c.currentWeek - (hw.week || 1));
            var decay = Math.max(0.15, 1 - (age / 130));
            totalProfit += Math.floor((hw.baseIncome || 20000) * decay * crisisMult);
        }
        if (totalProfit > 1000) {
            c.adjustCash(totalProfit, 'Продажи железа и ОС (PC Tycoon 2)');
            c.fans += Math.floor(totalProfit / 180);
        }
    };
    MP.registerUnifiedDevResearch = function () {
        if (typeof GDT === 'undefined' || typeof GDT.addResearchItem !== 'function' || !MP.devicesTree) return;
        if (MP.unifiedResDone) return;
        MP.unifiedResDone = true;

        for (var dKey in MP.devicesTree) {
            var dev = MP.devicesTree[dKey];
            for (var s = 0; s < dev.slots.length; s++) {
                var slot = dev.slots[s];
                for (var n = 1; n < slot.nodes.length; n++) {
                    var nd = slot.nodes[n];
                    (function (device, node) {
                        GDT.addResearchItem({
                            id: 'gotodmp_dev_' + node.id,
                            name: device.name + ': ' + node.name + ' [' + node.year + ' г.]',
                            v: 4,
                            canResearch: function () {
                                return MP.unlockedDevNodes.indexOf(node.id) === -1 && (MP.getGameYear ? MP.getGameYear() >= node.year : true);
                            },
                            category: 'Технологии',
                            categoryDisplayName: 'PC Tycoon: Железо (GOTODMP)',
                            complete: function () {
                                if (MP.unlockedDevNodes.indexOf(node.id) === -1) {
                                    MP.unlockedDevNodes.push(node.id);
                                    if (MP.saveDevNodes) MP.saveDevNodes();
                                    MP.notify('R&D Завершено!', 'Открыт компонент: ' + node.name);
                                }
                            }
                        });
                    })(dev, nd);
                }
            }
        }
    };
    setTimeout(MP.registerUnifiedDevResearch, 2500);
})(window.MyMP);