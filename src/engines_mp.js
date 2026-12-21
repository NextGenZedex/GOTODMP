window.MyMP = window.MyMP || {};

(function (MP) {
    MP.marketEngines = MP.marketEngines || [];
    MP.activeLicensedEngine = null; // { id, name, ownerId, ownerName }
    MP.sharedEngineIds = MP.sharedEngineIds || {};

    // 1. Отслеживаем созданные игроком движки и публикуем их в сеть
    MP.scanAndShareEngines = function () {
        if (typeof GameManager === 'undefined' || !GameManager.company || !GameManager.company.engines) return;
        var engs = GameManager.company.engines;
        for (var i = 0; i < engs.length; i++) {
            var e = engs[i];
            var uid = MP.myId + '_' + e.name;
            if (!MP.sharedEngineIds[uid]) {
                MP.sharedEngineIds[uid] = true;
                var techLvl = (e.parts && e.parts.length) ? e.parts.length : 1;
                MP.send({
                    type: 'v6_engine_publish',
                    engine: {
                        id: uid,
                        name: e.name,
                        ownerId: MP.myId,
                        company: GameManager.company.name,
                        partsCount: techLvl,
                        licenseFee: 15000 + (techLvl * 5000)
                    }
                });
            }
        }
    };

    // 2. Покупка лицензии на чужой движок для следующей игры
    MP.licensePartnerEngine = function (engId) {
        var c = GameManager.company;
        if (!c) return;
        var found = null;
        for (var i = 0; i < MP.marketEngines.length; i++) {
            if (MP.marketEngines[i].id === engId) { found = MP.marketEngines[i]; break; }
        }
        if (!found) return;
        if (found.ownerId === MP.myId) return alert('Это ваш собственный движок!');
        if (c.cash < found.licenseFee) return alert('Нужно ' + MP.fmtMoney(found.licenseFee) + ' для лицензии!');

        c.adjustCash(-found.licenseFee, 'Лицензия движка «' + found.name + '»');
        MP.activeLicensedEngine = {
            id: found.id,
            name: found.name,
            ownerId: found.ownerId,
            ownerName: found.company,
            partsCount: found.partsCount
        };
        if (c.currentGame) {
            c.currentGame.technologyPoints = (c.currentGame.technologyPoints || 0) + (found.partsCount * 12);
        }
        MP.send({
            type: 'direct_action',
            targetId: found.ownerId,
            action: 'v6_engine_licensed',
            amount: found.licenseFee,
            engName: found.name
        });
        MP.notify('Движок лицензирован!', 'Вы используете «' + found.name + '» от ' + found.company + ' (+бонус технологий)!');
    };

    // 3. Расчёт прогрессивного роялти после релиза игры (5% / 10% / 15%)
    MP.processEngineRoyalty = function (gameTitle, totalRevenue) {
        if (!MP.activeLicensedEngine || !GameManager || !GameManager.company) return;
        var eng = MP.activeLicensedEngine;
        MP.activeLicensedEngine = null;

        var rate = 0.05; // До 100k — 5%
        var tierLabel = '5% (до $100k)';
        if (totalRevenue >= 1000000) {
            rate = 0.15; // От 1M и выше — 15%
            tierLabel = '15% ($1M+)';
        } else if (totalRevenue >= 500000) {
            rate = 0.10; // От 500k до 1M — 10%
            tierLabel = '10% ($500k+)';
        } else if (totalRevenue > 100000) {
            rate = 0.10; // От 100k до 500k — 10%
            tierLabel = '10% ($100k–$500k)';
        }

        var royalty = Math.floor(totalRevenue * rate);
        if (royalty > 0) {
            GameManager.company.adjustCash(-royalty, 'Роялти за движок «' + eng.name + '» (' + tierLabel + ')');
            MP.send({
                type: 'direct_action',
                targetId: eng.ownerId,
                action: 'v6_engine_royalty',
                amount: royalty,
                engName: eng.name,
                gameTitle: gameTitle,
                tier: tierLabel
            });
            MP.notify('Роялти за движок', 'Выплачено ' + MP.fmtMoney(royalty) + ' (' + tierLabel + ') студии ' + eng.ownerName);
        }
    };

    setInterval(MP.scanAndShareEngines, 5000);
})(window.MyMP);