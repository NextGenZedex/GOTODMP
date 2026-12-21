window.MyMP = window.MyMP || {};

(function (MP) {
    MP.registeredPlatforms = MP.registeredPlatforms || {};
    MP.activeCoop = null; // { partnerId, partnerName, contribPoints }

    // 1. Регистрация консолей других игроков как реальных платформ в GDT
    MP.syncPlayerConsoles = function () {
        if (typeof GDT === 'undefined' || typeof GDT.addPlatform !== 'function') return;
        if (!MP.players || typeof GameManager === 'undefined' || !GameManager.company) return;

        for (var pid in MP.players) {
            if (pid === MP.myId) continue;
            var p = MP.players[pid];
            if (!p || !p.consoleName) continue;

            var platId = 'gotodmp_plat_' + pid;
            if (MP.registeredPlatforms[platId]) continue;
            MP.registeredPlatforms[platId] = p.consoleName;

            var curW = GameManager.company.currentWeek || 1;
            var startY = 1979 + Math.floor(curW / 48);

            try {
                GDT.addPlatform({
                    id: platId,
                    name: p.consoleName + ' (' + p.name + ')',
                    company: p.name,
                    startAmount: 1.5,
                    unitsSold: 2.0,
                    licencePrize: 35000,
                    published: startY + '/1/1',
                    platformRetireDate: (startY + 12) + '/12/4',
                    developmentCosts: 30000,
                    genreWeightings: [0.9, 0.9, 0.9, 0.9, 0.9, 0.9],
                    audienceWeightings: [0.9, 1.0, 0.9],
                    techLevel: 4,
                    events: []
                });
                MP.notify('Новая платформа!', 'Консоль «' + p.consoleName + '» от ' + p.name + ' теперь доступна для разработки игр!');
            } catch (e) {}
        }
    };

    // 2. Проверка при релизе: если игра вышла на консоли друга — платим 10% роялти владельцу
    MP.checkPlatformRoyalty = function (game, revenue) {
        if (!game || !game.platforms || !GameManager || !GameManager.company) return;
        for (var i = 0; i < game.platforms.length; i++) {
            var pl = game.platforms[i];
            if (pl && pl.id && pl.id.indexOf('gotodmp_plat_') === 0) {
                var ownerId = pl.id.replace('gotodmp_plat_', '');
                var cut = Math.floor(revenue * 0.10);
                if (cut > 0) {
                    GameManager.company.adjustCash(-cut, 'Роялти платформодержателю (' + pl.name + ')');
                    MP.send({
                        type: 'direct_action',
                        targetId: ownerId,
                        action: 'v6_platform_royalty',
                        amount: cut,
                        gameTitle: game.title,
                        consoleName: pl.name
                    });
                }
            }
        }
    };

    // 3. Совместная разработка (Co-op): вложиться в текущую игру партнёра (40% доли от прибыли)
    MP.joinCoopDev = function (targetId) {
        var c = GameManager.company;
        if (!c) return;
        var target = MP.players[targetId];
        if (!target || !target.dev) return alert('Эта студия сейчас не разрабатывает игру!');
        if (c.cash < 30000 || c.researchPoints < 15) return alert('Для Co-op нужно $30,000 и 15 RP!');

        c.adjustCash(-30000, 'Co-op инвестиция в «' + target.dev.title + '»');
        c.researchPoints -= 15;

        MP.send({
            type: 'direct_action',
            targetId: targetId,
            action: 'v6_coop_join',
            cash: 30000,
            bonusPts: 35
        });
        MP.notify('Co-op запущен!', 'Вы вложились в разработку «' + target.dev.title + '» и получите 40% от её продаж!');
    };

    // 4. Выплата 40% доли Co-op партнёру после релиза
    MP.processCoopRelease = function (gameTitle, score, revenue) {
        if (!MP.activeCoop || !GameManager || !GameManager.company) return;
        var partner = MP.activeCoop;
        MP.activeCoop = null;

        var share = Math.floor(revenue * 0.40);
        if (share > 0) {
            GameManager.company.adjustCash(-share, 'Co-op доля партнёра (' + partner.partnerName + ')');
            MP.send({
                type: 'direct_action',
                targetId: partner.partnerId,
                action: 'v6_coop_payout',
                amount: share,
                gameTitle: gameTitle,
                score: score
            });
            MP.notify('Co-op релиз!', 'Партнёру ' + partner.partnerName + ' перечислено ' + MP.fmtMoney(share) + ' (40%)!');
        }
    };

        // Автосброс Co-op, если партнёр вышел из сети или прошло больше 48 недель
    setInterval(function () {
        if (MP.activeCoop && MP.players && !MP.players[MP.activeCoop.partnerId]) {
            MP.notify('Co-op завершён', 'Партнёр ' + MP.activeCoop.partnerName + ' вышел из сети — контракт закрыт.');
            MP.activeCoop = null;
        }
    }, 10000);
    setInterval(MP.syncPlayerConsoles, 4000);
})(window.MyMP);