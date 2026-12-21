window.MyMP = window.MyMP || {};

(function (MP) {
    MP.getEraMult = function () {
        var yr = MP.getGameYear ? MP.getGameYear() : 1979;
        if (yr < 1988) return 1.0;
        if (yr < 1996) return 2.0;
        if (yr < 2004) return 3.5;
        return 5.5;
    };
    var fs = require('fs');
    var path = require('path');
    var techSavePath = path.join('mods', 'GOTODMP', 'mp_hw_tech.json');

    MP.myHardware = MP.myHardware || [];
    MP.marketHardware = MP.marketHardware || [];
    MP.officeHardwareBonus = 0;
    MP.ownedAiCorps = [];
    MP.unlockedTechs = ['base'];

    MP.getGameYear = function () {
        if (typeof GameManager === 'undefined' || !GameManager.company) return 1979;
        var w = GameManager.company.currentWeek || 1;
        return 1979 + Math.floor((w - 1) / 48);
    };

    MP.hwCatalog = {
        'mon': {
            label: 'Игровой монитор', cost: 110000, baseIncome: 26000, basePower: 3,
            techs: [
                { id: 'base', name: 'ЭЛТ / CRT (База)', year: 1979, rp: 0, mult: 1.0, powerAdd: 0 },
                { id: 'mon_tn', name: 'ЖК TN-матрица', year: 1986, rp: 20, mult: 1.35, powerAdd: 2 },
                { id: 'mon_ips', name: 'IPS Широкоформат', year: 1994, rp: 45, mult: 1.8, powerAdd: 4 },
                { id: 'mon_oled', name: 'OLED 240Hz HDR', year: 2002, rp: 80, mult: 2.4, powerAdd: 7 },
                { id: 'mon_soled', name: 'SuperOLED / MicroLED', year: 2009, rp: 130, mult: 3.2, powerAdd: 10 }
            ]
        },
        'gpu': {
            label: 'Видеокарта (GPU)', cost: 130000, baseIncome: 32000, basePower: 4,
            techs: [
                { id: 'base', name: '2D Видеоадаптер (База)', year: 1979, rp: 0, mult: 1.0, powerAdd: 0 },
                { id: 'gpu_3d', name: '3D-Ускоритель Voodoo', year: 1987, rp: 25, mult: 1.4, powerAdd: 3 },
                { id: 'gpu_g6', name: 'GDDR6 + Шейдеры', year: 1996, rp: 55, mult: 1.95, powerAdd: 5 },
                { id: 'gpu_g7', name: 'GDDR7 + RayTracing', year: 2005, rp: 100, mult: 2.7, powerAdd: 9 }
            ]
        },
        'cpu': {
            label: 'Процессор (CPU)', cost: 180000, baseIncome: 45000, basePower: 5,
            techs: [
                { id: 'base', name: '8-бит Чип (База)', year: 1979, rp: 0, mult: 1.0, powerAdd: 0 },
                { id: 'cpu_32', name: '32-бит Архитектура', year: 1986, rp: 30, mult: 1.45, powerAdd: 3 },
                { id: 'cpu_mc', name: 'Многоядерный 7нм', year: 1997, rp: 65, mult: 2.1, powerAdd: 6 },
                { id: 'cpu_q', name: '1.4нм Квантовый', year: 2007, rp: 120, mult: 3.0, powerAdd: 10 }
            ]
        },
        'ssd': {
            label: 'Накопитель (SSD/HDD)', cost: 85000, baseIncome: 20000, basePower: 2,
            techs: [
                { id: 'base', name: 'Дискета / Кассета (База)', year: 1979, rp: 0, mult: 1.0, powerAdd: 0 },
                { id: 'ssd_hdd', name: 'Жёсткий диск HDD', year: 1985, rp: 20, mult: 1.35, powerAdd: 2 },
                { id: 'ssd_nvme', name: 'SSD NVMe PCIe 5.0', year: 1995, rp: 50, mult: 1.85, powerAdd: 4 },
                { id: 'ssd_opt', name: 'Оптический 3D-чип', year: 2006, rp: 95, mult: 2.5, powerAdd: 7 }
            ]
        },
        'mb': {
            label: 'Материнская плата', cost: 75000, baseIncome: 18000, basePower: 2,
            techs: [
                { id: 'base', name: 'ISA Шина (База)', year: 1979, rp: 0, mult: 1.0, powerAdd: 0 },
                { id: 'mb_pci', name: 'PCI-Express + DDR4', year: 1989, rp: 25, mult: 1.45, powerAdd: 2 },
                { id: 'mb_ddr6', name: 'DDR6 + ИИ-питание', year: 2003, rp: 60, mult: 2.0, powerAdd: 5 }
            ]
        },
        'pc': {
            label: 'Игровой ПК', cost: 160000, baseIncome: 42000, basePower: 5,
            techs: [
                { id: 'base', name: 'Десктоп Классик (База)', year: 1979, rp: 0, mult: 1.0, powerAdd: 0 },
                { id: 'pc_aio', name: 'Башня + СВО', year: 1991, rp: 35, mult: 1.5, powerAdd: 3 },
                { id: 'pc_cryo', name: 'Крио-станция RGB', year: 2004, rp: 85, mult: 2.3, powerAdd: 7 }
            ]
        },
        'hand': {
            label: 'Портативная консоль', cost: 175000, baseIncome: 46000, basePower: 4,
            techs: [
                { id: 'base', name: 'Монохром ЖК (База)', year: 1979, rp: 0, mult: 1.0, powerAdd: 0 },
                { id: 'hand_oled', name: 'Цветной OLED + ARM', year: 1992, rp: 40, mult: 1.55, powerAdd: 3 },
                { id: 'hand_soled', name: 'SuperOLED + Графен АКБ', year: 2005, rp: 90, mult: 2.35, powerAdd: 7 }
            ]
        },
        'vr': {
            label: 'VR-гарнитура', cost: 240000, baseIncome: 65000, basePower: 6,
            techs: [
                { id: 'base', name: 'Проводной шлем (База)', year: 1979, rp: 0, mult: 1.0, powerAdd: 0 },
                { id: 'vr_pancake', name: 'Pancake + Dual OLED', year: 1995, rp: 50, mult: 1.6, powerAdd: 4 },
                { id: 'vr_neural', name: 'MicroOLED + Нейро-связь', year: 2008, rp: 110, mult: 2.6, powerAdd: 9 }
            ]
        }
    };
    MP.loadHwTechs = function () {
        try {
            if (fs.existsSync(techSavePath)) {
                var arr = JSON.parse(fs.readFileSync(techSavePath, 'utf8'));
                if (Array.isArray(arr)) MP.unlockedTechs = arr;
            }
        } catch (e) {}
    };

    MP.saveHwTechs = function () {
        try { fs.writeFileSync(techSavePath, JSON.stringify(MP.unlockedTechs), 'utf8'); } catch (e) {}
    };

    MP.getTechCost = function (hwType, techId) {
        var cat = MP.hwCatalog[hwType];
        if (!cat) return { rp: 0, yearsAhead: 0, unlockYear: 1979 };
        var curYear = MP.getGameYear();
        for (var i = 0; i < cat.techs.length; i++) {
            var t = cat.techs[i];
            if (t.id === techId) {
                var yearsAhead = Math.max(0, t.year - curYear);
                var finalRp = Math.floor(t.rp * (1 + yearsAhead * 0.5));
                return { rp: finalRp, baseRp: t.rp, yearsAhead: yearsAhead, unlockYear: t.year, curYear: curYear };
            }
        }
        return { rp: 0, yearsAhead: 0, unlockYear: 1979 };
    };

    MP.researchHwTech = function (hwType, techId) {
        var c = GameManager.company;
        if (!c) return;
        var cat = MP.hwCatalog[hwType];
        if (!cat) return;
        var tech = null;
        for (var i = 0; i < cat.techs.length; i++) {
            if (cat.techs[i].id === techId) { tech = cat.techs[i]; break; }
        }
        if (!tech) return;
        if (MP.unlockedTechs.indexOf(tech.id) !== -1) return alert('Уже изучено!');

        var info = MP.getTechCost(hwType, techId);
        if (info.yearsAhead > 0) {
            var ok = confirm('Сейчас ' + info.curYear + ' год, а технология появится в ' + info.unlockYear + ' г. (опережение на ' + info.yearsAhead + ' лет)!\nОгромные затраты: ' + info.rp + ' RP (вместо ' + info.baseRp + ' RP).\nИзучить сейчас?');
            if (!ok) return;
        }
        if (c.researchPoints < info.rp) return alert('Недостаточно RP! Нужно ' + info.rp + ' RP');

        c.researchPoints -= info.rp;
        MP.unlockedTechs.push(tech.id);
        MP.saveHwTechs();
        MP.notify('Технологический прорыв!', 'Изучено: ' + tech.name + ' (затрачено ' + info.rp + ' RP)');
        if (MP.updateTechSelect) MP.updateTechSelect();
    };

    var aiBrands = ['Nividia', 'Intell', 'Macrosoft', 'Somy', 'Amdroid'];
    var aiProducts = [
        { type: 'Игровой монитор', name: 'UltraView SuperOLED', power: 6 },
        { type: 'Видеокарта (GPU)', name: 'RTX Titan GDDR7', power: 7 },
        { type: 'Процессор (CPU)', name: 'Core i99 3nm', power: 8 },
        { type: 'VR-шлем', name: 'Vision Pro MicroOLED', power: 9 }
    ];

    MP.hardwareTick = function () {
        if (typeof GameManager === 'undefined' || !GameManager.company) return;
        var c = GameManager.company;
        if ((c.currentWeek % 4) !== 0) return;

        if (MP.server && (c.currentWeek % 24) === 0) {
            var brand = aiBrands[Math.floor(Math.random() * aiBrands.length)];
            var prod = aiProducts[Math.floor(Math.random() * aiProducts.length)];
            var item = {
                id: 'ai_' + Date.now(), ownerId: 'AI', brandRaw: brand,
                company: brand + ' (ИИ)', type: prod.type,
                name: prod.name + ' v' + (Math.floor(c.currentWeek / 48) + 1),
                power: prod.power + Math.floor(c.currentWeek / 96), week: c.currentWeek
            };
            MP.send({ type: 'hw_release', item: item });
        }

        if (MP.ownedAiCorps.length > 0) c.adjustCash(MP.ownedAiCorps.length * 60000, 'Дивиденды IT-корпораций');
        if (MP.myHardware.length === 0) return;

        var totalProfit = 0;
        for (var i = 0; i < MP.myHardware.length; i++) {
            var hw = MP.myHardware[i];
            var age = Math.max(0, c.currentWeek - hw.week);
            totalProfit += Math.floor(hw.baseIncome * Math.max(0.15, 1 - (age / 120)));
        }
        if (totalProfit > 1000) {
            c.adjustCash(totalProfit, 'Продажи комплектующих и ПК');
            c.fans += Math.floor(totalProfit / 150);
        }
    };

    MP.createHardware = function (hwType, techId, customName) {
        if (typeof GameManager === 'undefined' || !GameManager.company) return;
        var c = GameManager.company;
        var title = (customName || '').trim();
        if (!title) return alert('Введите название модели!');
        var cat = MP.hwCatalog[hwType];
        if (!cat) return;

        var tech = cat.techs[0];
        for (var i = 0; i < cat.techs.length; i++) {
            if (cat.techs[i].id === techId) { tech = cat.techs[i]; break; }
        }
        if (MP.unlockedTechs.indexOf(tech.id) === -1) return alert('Сначала изучите технологию за RP!');

        var finalCost = Math.floor(cat.cost * (1 + (tech.mult - 1) * 0.6));
        if (c.cash < finalCost) return alert('Недостаточно денег! Нужно ' + MP.fmtMoney(finalCost));
        c.adjustCash(-finalCost, 'Выпуск: ' + cat.label + ' ' + title);

        var newItem = {
            id: 'hw_' + Date.now(), ownerId: MP.myId, company: c.name, type: cat.label,
            name: title + ' [' + tech.name + ']', power: cat.basePower + tech.powerAdd,
            baseIncome: Math.floor(cat.baseIncome * tech.mult), week: c.currentWeek || 1
        };
        MP.myHardware.push(newItem);
        MP.send({ type: 'hw_release', item: newItem }); if (MP.checkChallengeComplete) MP.checkChallengeComplete('hw_power', newItem.power);
        MP.notify('Релиз железа!', 'Выпущен ' + cat.label + ' «' + newItem.name + '»!');
    };

    MP.buyOfficeHardware = function (targetId, hwName) {
        var c = GameManager.company;
        if (!c || c.cash < 40000) return alert('Нужно $40,000!');
        c.adjustCash(-40000, 'Закупка ' + hwName + ' в офис');
        MP.officeHardwareBonus += 15;
        MP.send({ type: 'direct_action', targetId: targetId, action: 'hw_sold_office', amount: 40000, hwName: hwName });
        MP.notify('Офис обновлён!', 'Установлено «' + hwName + '» (+15 Дизайн/Техн.)!');
    };

    MP.sponsorHardware = function (targetId, hwName) {
        var c = GameManager.company;
        if (!c || !c.currentGame) return alert('Сначала начните разработку игры!');
        c.adjustCash(35000, 'Спонсорство: ' + hwName);
        c.currentGame.hype = (c.currentGame.hype || 0) + 25;
        MP.send({ type: 'direct_action', targetId: targetId, action: 'hw_sponsor_bill', amount: 35000, hwName: hwName, gameTitle: c.currentGame.title });
        MP.notify('Спонсорство!', '+$35,000 и +25 Hype!');
    };

    MP.buyoutAiCorp = function (brandName) {
        var c = GameManager.company;
        if (!c || MP.ownedAiCorps.indexOf(brandName) !== -1) return;
        if (c.cash < 2500000) return alert('Нужно $2,500,000!');
        c.adjustCash(-2500000, 'Поглощение ' + brandName);
        c.researchPoints += 100;
        MP.ownedAiCorps.push(brandName);
        MP.notify('Корпорация поглощена!', 'Выкуплено ' + brandName + '! (+100 RP и +$60,000/мес)');
    };

    // Регистрация технологий комплектующих в стандартном меню "Исследовать" игры (GDT.addResearchItem)
    MP.registerNativeResearch = function () {
        if (typeof GDT === 'undefined' || typeof GDT.addResearchItem !== 'function') return;
        if (MP.nativeResearchRegistered) return;
        MP.nativeResearchRegistered = true;

        for (var typeKey in MP.hwCatalog) {
            var cat = MP.hwCatalog[typeKey];
            for (var i = 0; i < cat.techs.length; i++) {
                var t = cat.techs[i];
                if (t.id === 'base' || MP.unlockedTechs.indexOf(t.id) !== -1) continue;

                (function (category, techItem) {
                    GDT.addResearchItem({
                        id: 'gotodmp_res_' + techItem.id,
                        name: category.label + ': ' + techItem.name + ' [' + techItem.year + ' г.]',
                        v: 4,
                        canResearch: function (company) {
                            if (MP.unlockedTechs.indexOf(techItem.id) !== -1) return false;
                            return MP.getGameYear() >= techItem.year;
                        },
                        category: 'Технологии',
                        categoryDisplayName: 'Железо и Комплектующие (GOTODMP)',
                        complete: function (company) {
                            if (MP.unlockedTechs.indexOf(techItem.id) === -1) {
                                MP.unlockedTechs.push(techItem.id);
                                MP.saveHwTechs();
                                MP.notify('R&D Завершено!', 'Открыта технология: ' + techItem.name + ' (' + category.label + ')!');
                                if (MP.updateTechSelect) MP.updateTechSelect();
                            }
                        }
                    });
                })(cat, t);
            }
        }
    };

    MP.loadHwTechs();
    setTimeout(MP.registerNativeResearch, 2000);
})(window.MyMP);