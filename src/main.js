(function () {
    var ready = function () {
        var MP = window.MyMP;
        if (!MP || MP.initialized) return;
        MP.initialized = true;

        MP.recentGenres = MP.recentGenres || [];
        setInterval(function () { MP.sendSync(); }, 3000);

        GDT.on(GDT.eventKeys.gameplay.weekProceeded, function () {
            MP.weeklyTick(); if (MP.worldEventsTick) MP.worldEventsTick(); if (MP.v3WeeklyTick) MP.v3WeeklyTick(); if (MP.unifiedHardwareTick) MP.unifiedHardwareTick();
        });

        GDT.on(GDT.eventKeys.gameplay.afterReleaseGame, function (e) {
            var g = e.game;
            var genreName = g.genre.name;
            var avg = 0;
            if (g.reviews && g.reviews.length > 0) {
                var sum = 0;
                for (var i = 0; i < g.reviews.length; i++) sum += g.reviews[i].score;
                avg = (sum / g.reviews.length).toFixed(1);
            }

            var sameCount = 0;
            for (var j = 0; j < MP.recentGenres.length; j++) {
                if (MP.recentGenres[j] === genreName) sameCount++;
            }

            var baseRev = g.totalSalesCash || 150000; if (MP.worldEvent && MP.worldEvent.type === 'gaming_boom' && GameManager.company) { var bCash = Math.floor(baseRev * 0.30); GameManager.company.adjustCash(bCash, 'Бонус Игрового бума (+30%)'); } if (MP.checkPlatformRoyalty) MP.checkPlatformRoyalty(g, baseRev); if (MP.processCoopRelease) MP.processCoopRelease(g.title, avg, baseRev); if (MP.processStoreAndRemasterRelease) MP.processStoreAndRemasterRelease(g.title, baseRev); if (MP.processEngineRoyalty) MP.processEngineRoyalty(g.title, baseRev);
            if (MP.activeCrossover && GameManager.company) {
                var xBonus = Math.floor(baseRev * 0.25);
                var xFans = Math.floor(2500 + Math.random() * 2500);
                GameManager.company.adjustCash(xBonus, 'Бонус кроссовер-релиза');
                GameManager.company.fans += xFans;
                MP.send({ type: 'direct_action', targetId: MP.activeCrossover.partnerId, action: 'crossover_release', gameTitle: g.title });
                MP.notify('Кроссовер-хит!', 'Совместная игра с ' + MP.activeCrossover.partnerName + ' принесла +' + MP.fmtMoney(xBonus) + ' и +' + xFans + ' фанатов!');
                MP.activeCrossover = null;
            }
            if (sameCount >= 2 && GameManager.company) {
                var penaltyPct = (sameCount === 2) ? 0.20 : 0.40;
                var loss = Math.floor(baseRev * penaltyPct);
                GameManager.company.adjustCash(-loss, 'Перенасыщение рынка (' + genreName + ')');
                MP.notify('Перенасыщение рынка!', 'Слишком много игр в жанре ' + genreName + '! Потеряно ' + MP.fmtMoney(loss));
                MP.addChat('Рынок', 'Жанр «' + genreName + '» перенасыщен! ' + GameManager.company.name + ' потеряла ' + MP.fmtMoney(loss));
            }

            if (MP.state.patentOwner && MP.state.patentOwner !== MP.myId && GameManager.company) {
                GameManager.company.adjustCash(-20000, 'Выплата патентного роялти');
                MP.send({ type: 'direct_action', targetId: MP.state.patentOwner, action: 'send_cash', amount: 20000 });
            }

            if (MP.checkChallengeComplete) MP.checkChallengeComplete('game_score', parseFloat(avg));
            if (MP.takeoverMasters && GameManager.company) {
                for (var masterId in MP.takeoverMasters) {
                    var cut = Math.floor(baseRev * 0.25);
                    if (cut > 0) {
                        GameManager.company.adjustCash(-cut, 'Отчисление владельцу акций (25%)');
                        MP.send({ type: 'v3_event', sub: 'takeover_royalty', targetId: masterId, amount: cut, gameTitle: g.title });
                    }
                }
            }
            MP.send({
                type: 'game_released',
                gameInfo: {
                    ownerId: MP.myId,
                    company: GameManager.company.name,
                    title: g.title,
                    genre: genreName,
                    score: avg,
                    revenue: baseRev
                }
            });
        });

        setTimeout(function () {
            MP.initUI();
            if (MP.renderTop) MP.renderTop();
        }, 1500);
    };

    GDT.loadJs([
        'mods/GOTODMP/lang.js',
        'mods/GOTODMP/network.js',
        'mods/GOTODMP/fps_booster.js',
        'mods/GOTODMP/expo_trade.js',
        'mods/GOTODMP/engines_mp.js',
        'mods/GOTODMP/coop_platforms.js',
        'mods/GOTODMP/stocks_v6.js',
        'mods/GOTODMP/world_events.js',
        'mods/GOTODMP/stores_remasters.js',
        'mods/GOTODMP/actions.js',
        'mods/GOTODMP/ui.js',
        'mods/GOTODMP/fix.js',
        'mods/GOTODMP/game_fixes.js',
        // 'mods/GOTODMP/hardware.js',
        'mods/GOTODMP/vanilla_rnd.js',
        'mods/GOTODMP/devices_core.js',
        'mods/GOTODMP/events3.js',
        'mods/GOTODMP/native_hw_ui.js',
        'mods/GOTODMP/native_net_menu.js'
    ], ready);
})();