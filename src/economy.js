window.GOTODMP = window.GOTODMP || {};

(function (App) {
    var Eco = App.Eco;
    Eco.activeEngine = null;
    Eco.activeStore = null;
    Eco.activeCoop = null;
    Eco.activeRemaster = null;
    Eco.storeLockedUntilRelease = false;
    Eco.sharedEngineIds = {};

    Eco.eraPrice = function (base) {
        var yr = App.State.worldYear || (App.getGameYear ? App.getGameYear() : 1979);
        var m = 1.0;
        if (yr >= 2010) m = 9.5;
        else if (yr >= 2002) m = 5.0;
        else if (yr >= 1994) m = 2.5;
        else if (yr >= 1986) m = 1.5;
        return Math.floor(base * m);
    };

    Eco.applyAntiMonopoly = function (rawIncome) {
        if (typeof GameManager === 'undefined' || !GameManager.company) return rawIncome;
        var cash = GameManager.company.cash || 0;
        if (cash > 25000000) return Math.floor(rawIncome * 0.55);
        if (cash > 8000000) return Math.floor(rawIncome * 0.75);
        return rawIncome;
    };

    Eco.getStockPrice = function (targetId) {
        var base = Eco.eraPrice(80000);
        var mult = (App.State.stockMults && App.State.stockMults[targetId]) ? App.State.stockMults[targetId] : 1.0;
        return Math.floor(base * mult);
    };

    Eco.getMyShareIn = function (targetId) {
        var led = App.State.sharesLedger || {};
        return (led[targetId] && led[targetId][App.State.myId]) ? led[targetId][App.State.myId] : (App.State.shares[targetId] || 0);
    };

    Eco.getTotalSoldOf = function (targetId) {
        var led = App.State.sharesLedger || {};
        if (!led[targetId]) return 0;
        var sum = 0;
        for (var buyer in led[targetId]) sum += (led[targetId][buyer] || 0);
        return sum;
    };

    Eco.buyShare = function (targetId) {
        var c = GameManager.company;
        if (!c || targetId === App.State.myId) return;
        if (Eco.getTotalSoldOf(targetId) + 10 > 80) {
            return App.toast(App.t('toastInfo'), 'Выкуплено максимум 80% акций (20% у основателя)!', 'info');
        }
        var price = Eco.getStockPrice(targetId);
        if (c.cash < price) return App.toast(App.t('toastErr'), App.t('noCash') + App.fmtMoney(price), 'err');

        App.adjustMoney(-price, 'Покупка 10% акций');
        App.State.shares[targetId] = Eco.getMyShareIn(targetId) + 10;
        App.Net.sendReliable({ type: 'share_tx', op: 'buy', targetId: targetId, deltaPct: 10, price: price });
        App.toast('Биржа акций', 'Покупка 10% за ' + App.fmtMoney(price) + ' отправлена', 'ok');
    };

    Eco.sellShare = function (targetId) {
        var c = GameManager.company;
        if (!c) return;
        var owned = Eco.getMyShareIn(targetId);
        if (owned < 10) return App.toast(App.t('toastErr'), 'У вас нет акций этой студии!', 'err');
        var price = Math.floor(Eco.getStockPrice(targetId) * 0.92);
        App.State.shares[targetId] = owned - 10;
        App.adjustMoney(price, 'Продажа 10% акций');
        App.Net.sendReliable({ type: 'share_tx', op: 'sell', targetId: targetId, deltaPct: 10, price: price });
        App.toast('Биржа акций', 'Продано 10% за ' + App.fmtMoney(price), 'ok');
    };

    Eco.scanEngines = function () {
        if (typeof GameManager === 'undefined' || !GameManager.company || !GameManager.company.engines) return;
        var engs = GameManager.company.engines;
        for (var i = 0; i < engs.length; i++) {
            var e = engs[i];
            var uid = App.State.myId + '_' + e.name;
            if (!Eco.sharedEngineIds[uid]) {
                Eco.sharedEngineIds[uid] = true;
                var pts = (e.parts && e.parts.length) ? e.parts.length : 1;
                App.Net.send({
                    type: 'publish_engine',
                    engine: { id: uid, name: e.name, ownerId: App.State.myId, company: GameManager.company.name, partsCount: pts, fee: Eco.eraPrice(15000 + pts * 4000) }
                });
            }
        }
    };

    Eco.licenseEngine = function (engId) {
        var c = GameManager.company;
        if (!c) return;
        var found = App.State.engines.filter(function (x) { return x.id === engId; })[0];
        if (!found || found.ownerId === App.State.myId) return;
        if (c.cash < found.fee) return App.toast(App.t('toastErr'), App.t('noCash') + App.fmtMoney(found.fee), 'err');

        App.adjustMoney(-found.fee, 'Лицензия движка «' + found.name + '»');
        Eco.activeEngine = found;
        if (c.currentGame) c.currentGame.technologyPoints = (c.currentGame.technologyPoints || 0) + (found.partsCount * 10);
        App.Net.sendReliable({ type: 'direct_action', targetId: found.ownerId, action: 'engine_licensed', amount: found.fee, name: found.name });
        App.toast('Движок лицензирован', '«' + found.name + '» готов к работе!', 'ok');
    };

    Eco.openStore = function (name, cutPct) {
        var c = GameManager.company;
        if (!c) return;
        var title = (name || '').trim();
        if (!title) return App.toast(App.t('toastErr'), 'Введите название магазина!', 'err');
        var cost = Eco.eraPrice(120000);
        if (c.cash < cost) return App.toast(App.t('toastErr'), App.t('noCash') + App.fmtMoney(cost), 'err');

        var cut = (parseInt(cutPct, 10) === 15) ? 15 : 25;
        var adv = Eco.eraPrice(cut === 15 ? 30000 : 55000);
        App.adjustMoney(-cost, 'Открытие магазина «' + title + '»');
        App.Net.send({
            type: 'publish_store',
            store: { id: 'st_' + App.State.myId, ownerId: App.State.myId, company: c.name, name: title, cutPct: cut, advance: adv }
        });
        App.toast('Магазин открыт!', '«' + title + '» запущен на рынке!', 'ok');
    };

    Eco.signStoreDeal = function (storeId) {
        var c = GameManager.company;
        if (!c || !c.currentGame) return App.toast(App.t('toastErr'), 'Сначала начните разработку игры!', 'err');
        if ((c.currentGame.progress || 0) < 0.30) {
            return App.toast(App.t('toastErr'), 'Доведите разработку игры минимум до 30% для аванса магазина!', 'err');
        }
        if (Eco.storeLockedUntilRelease || Eco.activeStore) {
            return App.toast(App.t('toastErr'), 'Контракт уже взят! Сначала выпустите текущую игру.', 'err');
        }
        var st = App.State.stores.filter(function (x) { return x.id === storeId; })[0];
        if (!st || st.ownerId === App.State.myId) return;

        App.adjustMoney(st.advance, 'Аванс магазина «' + st.name + '»');
        c.currentGame.hype = (c.currentGame.hype || 0) + 25;
        Eco.activeStore = st;
        Eco.storeLockedUntilRelease = true;
        App.Net.sendReliable({ type: 'direct_action', targetId: st.ownerId, action: 'store_advance', amount: st.advance, storeName: st.name, gameTitle: c.currentGame.title });
        App.toast('Контракт подписан', 'Аванс ' + App.fmtMoney(st.advance) + ' от «' + st.name + '»!', 'ok');
    };
    Eco.joinCoop = function (targetId) {
        var c = GameManager.company;
        var target = App.State.players[targetId];
        if (!c || !target || !target.dev) return App.toast(App.t('toastErr'), 'Студия сейчас не разрабатывает игру!', 'err');
        var cost = Eco.eraPrice(30000);
        if (c.cash < cost || c.researchPoints < 15) return App.toast(App.t('toastErr'), 'Нужно ' + App.fmtMoney(cost) + ' и 15 ОИ!', 'err');

        App.adjustMoney(-cost, 'Co-op инвестиция');
        c.researchPoints -= 15;
        App.Net.sendReliable({ type: 'direct_action', targetId: targetId, action: 'coop_join', cash: cost, bonusPts: 35 });
        App.toast('Co-op запущен!', 'Вы вложились в игру партнёра (доля 40%)', 'ok');
    };

    Eco.buyRemaster = function (idx) {
        var c = GameManager.company;
        var g = App.State.topGames[idx];
        if (!c || !g || g.ownerId === App.State.myId || Eco.activeRemaster) return;
        var cost = Eco.eraPrice(55000);
        if (c.cash < cost) return App.toast(App.t('toastErr'), App.t('noCash') + App.fmtMoney(cost), 'err');

        App.adjustMoney(-cost, 'Права на ремастер «' + g.title + '»');
        Eco.activeRemaster = g;
        if (c.currentGame) { c.currentGame.hype = (c.currentGame.hype || 0) + 45; c.currentGame.designPoints = (c.currentGame.designPoints || 0) + 20; }
        App.Net.sendReliable({ type: 'direct_action', targetId: g.ownerId, action: 'remaster_bought', amount: cost, origTitle: g.title });
        App.toast('Права на ремастер', 'Серия «' + g.title + '» даёт +45 Hype!', 'ok');
    };

    Eco.hostExpo = function (title) {
        var c = GameManager.company;
        if (!c || App.State.activeExpo) return;
        var cost = Eco.eraPrice(150000);
        if (c.cash < cost) return App.toast(App.t('toastErr'), App.t('noCash') + App.fmtMoney(cost), 'err');
        var name = (title || '').trim() || (c.name + ' Expo');
        App.adjustMoney(-cost, 'Организация выставки «' + name + '»');
        if (c.currentGame) c.currentGame.hype = (c.currentGame.hype || 0) + 50;
        App.Net.send({ type: 'global_event', event: 'expo_start', title: name, boothPrice: Eco.eraPrice(40000) });
    };

    Eco.joinExpo = function () {
        var c = GameManager.company;
        var ex = App.State.activeExpo;
        if (!c || !ex || !c.currentGame) return App.toast(App.t('toastErr'), 'Начните разработку игры для стенда!', 'err');
        if (c.cash < ex.boothPrice) return App.toast(App.t('toastErr'), App.t('noCash') + App.fmtMoney(ex.boothPrice), 'err');
        App.adjustMoney(-ex.boothPrice, 'Стенд на «' + ex.title + '»');
        c.currentGame.hype = (c.currentGame.hype || 0) + 45;
        c.fans += 1500;
        App.Net.sendReliable({ type: 'direct_action', targetId: ex.hostId, action: 'expo_booth', amount: ex.boothPrice, gameTitle: c.currentGame.title });
        App.toast('Стенд открыт!', '+45 Hype и +1500 фанатов!', 'ok');
    };

    Eco.sendTrade = function (targetId, giveCash, wantCash, wantShare) {
        var c = GameManager.company;
        if (!c) return;
        var gC = Math.max(0, parseInt(giveCash, 10) || 0);
        var wC = Math.max(0, parseInt(wantCash, 10) || 0);
        var wS = Math.max(0, Math.min(80, parseInt(wantShare, 10) || 0));
        if (c.cash < gC) return App.toast(App.t('toastErr'), App.t('noCash') + App.fmtMoney(gC), 'err');
        if (wS > 0 && (Eco.getTotalSoldOf(targetId) + wS > 80)) {
            return App.toast(App.t('toastErr'), 'У студии недостаточно свободных акций (лимит 80%)!', 'err');
        }
        App.Net.sendReliable({ type: 'direct_action', targetId: targetId, action: 'trade_offer', giveCash: gC, wantCash: wC, wantShare: wS });
        App.toast('Сделка отправлена', 'Ожидаем ответа партнёра...', 'info');
    };
    Eco.onGameRelease = function (game, avgScore, baseRev) {
        var c = GameManager.company;
        if (!c) return;
        Eco.storeLockedUntilRelease = false;

        if (Eco.activeEngine) {
            var eng = Eco.activeEngine; Eco.activeEngine = null;
            var rate = (baseRev >= 1000000) ? 0.15 : ((baseRev > 100000) ? 0.10 : 0.05);
            var roy = Math.floor(baseRev * rate);
            if (roy > 0) {
                App.adjustMoney(-roy, 'Роялти движка «' + eng.name + '»');
                App.Net.sendReliable({ type: 'direct_action', targetId: eng.ownerId, action: 'engine_royalty', amount: roy, gameTitle: game.title });
            }
        }
        if (Eco.activeStore) {
            var st = Eco.activeStore; Eco.activeStore = null;
            var boost = Math.floor(baseRev * 0.20);
            var cut = Math.floor((baseRev + boost) * (st.cutPct / 100));
            App.adjustMoney(boost - cut, 'Цифровые продажи в «' + st.name + '»');
            App.Net.sendReliable({ type: 'direct_action', targetId: st.ownerId, action: 'store_royalty', amount: cut, gameTitle: game.title });
        }
        if (Eco.activeCoop) {
            var cp = Eco.activeCoop; Eco.activeCoop = null;
            var share = Math.floor(baseRev * 0.40);
            if (share > 0) {
                App.adjustMoney(-share, 'Co-op доля (' + cp.partnerName + ')');
                App.Net.sendReliable({ type: 'direct_action', targetId: cp.partnerId, action: 'coop_payout', amount: share, gameTitle: game.title });
            }
        }
        if (Eco.activeRemaster) {
            var rm = Eco.activeRemaster; Eco.activeRemaster = null;
            var rRoy = Math.floor(baseRev * 0.10);
            if (rRoy > 0) {
                App.adjustMoney(-rRoy, 'Роялти за ремастер «' + rm.title + '»');
                App.Net.sendReliable({ type: 'direct_action', targetId: rm.ownerId, action: 'remaster_royalty', amount: rRoy, gameTitle: game.title });
            }
        }
    };

    Eco.handleGlobalEvent = function (msg) {
        var c = (typeof GameManager !== 'undefined') ? GameManager.company : null;
        if (!c) return;
        if (msg.event === 'sync_speed') {
            var curP = (typeof GameManager.isPaused === 'function') ? GameManager.isPaused() : Boolean(GameManager.paused);
            if (msg.paused !== curP && typeof GameManager.togglePause === 'function') GameManager.togglePause();
        } else if (msg.event === 'unified_start') {
            c.cash = 70000; c.fans = 0; c.researchPoints = 10; App.State.shares = {};
            App.toast('Единый старт', 'Все студии начали с $70,000!', 'info');
        } else if (msg.event === 'expo_start') {
            App.State.activeExpo = { hostId: msg.senderId, hostName: msg.senderName, title: msg.title, boothPrice: msg.boothPrice };
            App.toast('GDT Expo!', msg.senderName + ' открыла «' + msg.title + '»!', 'info');
            if (App.UI.refreshAll) App.UI.refreshAll();
            setTimeout(function () { App.State.activeExpo = null; if (App.UI.refreshAll) App.UI.refreshAll(); }, 45000);
        }
    };

    Eco.handleDirectAction = function (msg) {
        var c = (typeof GameManager !== 'undefined') ? GameManager.company : null;
        if (!c) return;
        var netAmt = Eco.applyAntiMonopoly(msg.amount || 0);

        if (msg.action === 'spy_hit') { c.researchPoints = Math.max(0, c.researchPoints - (msg.stolenRp || 10)); App.toast('Утечка данных!', 'Шпионы ' + msg.senderName + ' украли ' + msg.stolenRp + ' ОИ! Усильте Firewall.', 'err'); } else if (msg.action === 'award_win') { c.fans += 5000; App.toast('🏆 Премия GDT Awards!', 'Ваша студия победила в номинации «' + msg.cat + '» (+5000 фанатов)!', 'ok'); } else if (msg.action === 'dividend_payout') {
            App.State.stats.stocks += netAmt;
            App.adjustMoney(netAmt, 'Дивиденды (' + msg.share + '%) за «' + msg.gameTitle + '»');
            App.toast('Дивиденды по акциям', '+' + App.fmtMoney(netAmt) + ' от ' + msg.senderName + ' (' + msg.share + '%)', 'ok');
        } else if (msg.action === 'share_sold_notice') {
            App.adjustMoney(msg.amount, 'Выпуск акций (' + msg.pct + '%)');
            App.toast('Инвестиция', msg.senderName + ' выкупила ' + msg.pct + '% акций (+' + App.fmtMoney(msg.amount) + ')', 'ok');
        } else if (msg.action === 'engine_licensed' || msg.action === 'engine_royalty') {
            App.State.stats.engines += netAmt;
            App.adjustMoney(netAmt, 'Доход от движка (' + msg.senderName + ')');
            App.toast('Роялти движка', '+' + App.fmtMoney(netAmt) + ' от ' + msg.senderName, 'ok');
        } else if (msg.action === 'store_advance') {
            App.adjustMoney(-msg.amount, 'Аванс автору в магазине');
            App.toast('Новый эксклюзив', msg.senderName + ' выпустит игру в вашем магазине', 'info');
        } else if (msg.action === 'store_royalty') {
            App.State.stats.stores += netAmt;
            App.adjustMoney(netAmt, 'Комиссия магазина');
            App.toast('Прибыль магазина', '+' + App.fmtMoney(netAmt) + ' за «' + msg.gameTitle + '»', 'ok');
        } else if (msg.action === 'coop_join') {
            App.adjustMoney(msg.cash, 'Co-op бюджет от ' + msg.senderName);
            if (c.currentGame) { c.currentGame.designPoints += msg.bonusPts; c.currentGame.technologyPoints += msg.bonusPts; }
            Eco.activeCoop = { partnerId: msg.senderId, partnerName: msg.senderName };
            App.toast('Co-op партнёр!', msg.senderName + ' вложилась в вашу игру (доля 40%)', 'ok');
        } else if (msg.action === 'coop_payout') {
            App.State.stats.coop += netAmt;
            App.adjustMoney(netAmt, 'Co-op прибыль: ' + msg.gameTitle);
            App.toast('Co-op релиз!', '+' + App.fmtMoney(netAmt) + ' за «' + msg.gameTitle + '»', 'ok');
        } else if (msg.action === 'remaster_bought' || msg.action === 'remaster_royalty') {
            App.State.stats.consoles += netAmt;
            App.adjustMoney(netAmt, 'Доход с франшизы/ремастера');
            App.toast('Франшиза', '+' + App.fmtMoney(netAmt) + ' от ' + msg.senderName, 'ok');
        } else if (msg.action === 'expo_booth') {
            App.adjustMoney(netAmt, 'Аренда стенда на Expo');
            App.toast('Стенд продан', msg.senderName + ' заняла стенд (+' + App.fmtMoney(netAmt) + ')', 'ok');
        } else if (msg.action === 'trade_offer' && App.UI.showConfirm) {
            var desc = msg.senderName + ' предлагает обмен: вы получите ' + App.fmtMoney(msg.giveCash) + ', отдадите ' + App.fmtMoney(msg.wantCash) + ' и ' + msg.wantShare + '% акций.';
            App.UI.showConfirm('Прямой обмен 1х1', desc, function () {
                if (c.cash < msg.wantCash) return App.toast(App.t('toastErr'), App.t('noCash') + App.fmtMoney(msg.wantCash), 'err');
                if (msg.wantShare > 0 && (Eco.getTotalSoldOf(App.State.myId) + msg.wantShare > 80)) {
                    return App.toast(App.t('toastErr'), 'Недостаточно свободных акций (лимит 80%)!', 'err');
                }
                App.adjustMoney(msg.giveCash - msg.wantCash, 'Сделка 1х1 с ' + msg.senderName);
                App.Net.sendReliable({ type: 'share_tx', op: 'trade_grant', buyerId: msg.senderId, targetId: App.State.myId, deltaPct: msg.wantShare, giveCash: msg.giveCash, wantCash: msg.wantCash });
                App.toast('Обмен завершён!', 'Сделка с ' + msg.senderName + ' выполнена', 'ok');
            });
        } else if (msg.action === 'trade_accepted') {
            App.adjustMoney(msg.wantCash - msg.giveCash, 'Сделка 1х1 с ' + msg.senderName);
            App.toast('Обмен принят!', msg.senderName + ' подтвердила сделку!', 'ok');
        }
    };

    Eco.upgradeFirewall = function () {
        var c = GameManager.company;
        if (!c) return;
        var lvl = App.State.firewall || 0;
        if (lvl >= 5) return App.toast(App.t('toastInfo'), 'Киберзащита уже максимального 5-го уровня!', 'info');
        var cost = Eco.eraPrice(45000 * (lvl + 1));
        if (c.cash < cost) return App.toast(App.t('toastErr'), App.t('noCash') + App.fmtMoney(cost), 'err');
        App.adjustMoney(-cost, 'Улучшение Firewall ур. ' + (lvl + 1));
        App.State.firewall = lvl + 1;
        App.toast('Киберзащита', 'Firewall прокачан до уровня ' + App.State.firewall + '!', 'ok');
    };

    Eco.launchSpyOp = function (targetId) {
        var c = GameManager.company;
        var target = App.State.players[targetId];
        if (!c || !target) return;
        var cost = Eco.eraPrice(50000);
        if (c.cash < cost) return App.toast(App.t('toastErr'), App.t('noCash') + App.fmtMoney(cost), 'err');
        App.adjustMoney(-cost, 'Промышленный шпионаж против ' + target.name);

        var defense = (target.fw || 0) * 0.14;
        var success = Math.random() > (0.35 + defense);
        if (success) {
            var stolenRp = 15 + Math.floor(Math.random() * 20);
            c.researchPoints += stolenRp;
            App.Net.sendReliable({ type: 'direct_action', targetId: targetId, action: 'spy_hit', stolenRp: stolenRp });
            App.toast('Успешный взлом!', 'Добыто ' + stolenRp + ' ОИ из лабораторий ' + target.name + '!', 'ok');
        } else {
            c.fans = Math.max(0, c.fans - 1500);
            App.Net.send({ type: 'chat', senderName: 'Пресса', text: 'Скандал! Агенты ' + c.name + ' пойманы при попытке взлома серверов ' + target.name + '!' });
            App.toast('Провал операции!', 'Ваших шпионов раскрыли (-1500 фанатов)!', 'err');
        }
    };
})(window.GOTODMP);