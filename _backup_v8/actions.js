window.MyMP = window.MyMP || {};

(function (MP) {
    MP.stats = MP.stats || { engines: 0, consoles: 0, coop: 0, stocks: 0 };
    MP.autoPauseOnLeave = true;
    MP.activeCrossover = null; // { partnerId, partnerName }

    MP.getMyConsole = function () {
        if (typeof GameManager === 'undefined' || !GameManager.company || !GameManager.company.platforms) return null;
        var plats = GameManager.company.platforms;
        for (var i = plats.length - 1; i >= 0; i--) {
            if (plats[i].isCustom || plats[i].company === GameManager.company.name) return plats[i].name;
        }
        return null;
    };
    MP.bankPool = 0;
    MP.state = {
        firewall: 0,
        counterIntel: false,
        shares: {},
        loans: [],
        pubPartners: {},
        patentOwner: null
    };

    MP.notify = function (title, text) {
        if (typeof GameManager !== 'undefined' && GameManager.company && typeof Notification !== 'undefined') {
            GameManager.company.notifications.push(new Notification(title, text));
        }
    };

    MP.fmtMoney = function (n) {
        return '$' + Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    };

    MP.weeklyTick = function () {
        var c = GameManager.company;
        if (!c) return;
        for (var i = MP.state.loans.length - 1; i >= 0; i--) {
            var L = MP.state.loans[i];
            L.weeksLeft--;
            if (L.weeksLeft <= 0) {
                var pay = Math.floor(L.amount * 1.2);
                c.adjustCash(-pay, 'Возврат кредита игроку');
                MP.send({ type: 'direct_action', targetId: L.fromId, action: 'loan_repaid', amount: pay });
                MP.notify('Кредит погашен', 'Списано ' + MP.fmtMoney(pay));
                MP.state.loans.splice(i, 1);
            }
        }
        if ((c.currentWeek % 4) === 0 && c.cash > 50000) {
            var div = Math.floor(c.cash * 0.01);
            if (div > 500) MP.send({ type: 'global_event', event: 'dividends', ownerId: MP.myId, pool: div });
        }
    };

    MP.onPartnerRelease = function (info) { if (MP.updateStockFromRelease) MP.updateStockFromRelease(info.ownerId, info.score);
        var c = GameManager.company;
        if (!c) return;
        if (info.ownerId !== MP.myId) {
            MP.notify('Релиз конкурента!', info.company + ' выпустила «' + info.title + '» (' + info.score + '/10)');
        }
        if (MP.state.pubPartners[info.ownerId] && info.revenue) {
            var share = Math.floor(info.revenue * 0.5);
            c.adjustCash(share, 'Доля издателя: ' + info.title);
            MP.notify('Издательская прибыль!', 'Получено ' + MP.fmtMoney(share) + ' от ' + info.company);
            delete MP.state.pubPartners[info.ownerId];
        }
    };

    MP.handleGlobalEvent = function (msg) {
        var c = GameManager.company;
        if (!c) return;
        if (msg.event === 'sync_speed') {
            var curPaused = (typeof GameManager.isPaused === 'function') ? GameManager.isPaused() : Boolean(GameManager.paused);
            if (msg.paused !== curPaused) {
                if (typeof GameManager.togglePause === 'function') GameManager.togglePause();
                else if (typeof UI !== 'undefined' && typeof UI.togglePause === 'function') UI.togglePause();
            }
            MP.addChat('Время', msg.senderName + (msg.paused ? ' поставил ПАУЗУ' : ' снял паузу'));
        } else if (msg.event === 'unified_start') { if (MP.resetSessionState) MP.resetSessionState();
            c.cash = 70000; c.fans = 0; c.researchPoints = 10;
            MP.notify('Единый старт!', 'Хост запустил равный старт ($70,000, 0 фанатов)');
        } else if (msg.event === 'dividends' && MP.state.shares[msg.ownerId]) {
            var pct = MP.state.shares[msg.ownerId];
            var income = Math.floor(msg.pool * (pct / 10));
            if (income > 0) MP.stats.stocks += income; c.adjustCash(income, 'Дивиденды (' + pct + '% акций)');
        } else if (msg.event === 'trend_shift') {
            MP.notify('Смена трендов!', msg.senderName + ' проплатил смену трендов на рынке!');
        } else if (msg.event === 'patent_claim') {
            MP.state.patentOwner = msg.senderId;
            MP.notify('Новый патент!', msg.senderName + ' зарегистрировал патент на жанр!');
        }
    };
        MP.eraPrice = function (base) { var m = (MP.getEraMult) ? MP.getEraMult() : 1.0; return Math.floor(base * m); };
    MP.actionBaseCosts = {
        buy_share: 80000, loan: 50000, engine: 40000, publish: 60000,
        rent_staff: 20000, franchise: 75000, poach: 90000, spy: 40000,
        leak: 70000, blackpr: 45000, ddos: 100000, ban_console: 120000,
        crossover: 35000, port_console: 50000
    };
    MP.getActCost = function (act) {
        return MP.eraPrice(MP.actionBaseCosts[act] || 50000);
    };
        MP.eraPrice = function (base) { var m = (MP.getEraMult) ? MP.getEraMult() : 1.0; return Math.floor(base * m); };
    MP.actionBaseCosts = {
        buy_share: 80000, loan: 50000, engine: 40000, publish: 60000,
        rent_staff: 20000, franchise: 75000, poach: 90000, spy: 40000,
        leak: 70000, blackpr: 45000, ddos: 100000, ban_console: 120000,
        crossover: 35000, port_console: 50000
    };
    MP.getActCost = function (act) {
        return MP.eraPrice(MP.actionBaseCosts[act] || 50000);
    };
    MP.runAction = function (act, targetId, val) {
        var c = GameManager.company;
        if (!c) return;

        if (act === 'cash') {
            var amt = parseInt(val, 10) || 25000;
            if (amt <= 0 || c.cash < amt) return alert('Недостаточно средств!');
            c.adjustCash(-amt, 'Перевод игроку');
            MP.send({ type: 'direct_action', targetId: targetId, action: 'send_cash', amount: amt });
            MP.notify('Перевод', 'Отправлено ' + MP.fmtMoney(amt));
        } else if (act === 'rp') {
            var rp = parseInt(val, 10) || 15;
            if (rp <= 0 || c.researchPoints < rp) return alert('Недостаточно RP!');
            c.researchPoints -= rp;
            MP.send({ type: 'direct_action', targetId: targetId, action: 'send_rp', amount: rp });
            MP.notify('RP отправлены', 'Передано ' + rp + ' RP');
        } else if (act === 'buy_share') {
            if (c.cash < 80000) return alert('Нужно $80,000!');
            c.adjustCash(-80000, 'Покупка 10% акций');
            MP.state.shares[targetId] = (MP.state.shares[targetId] || 0) + 10;
            MP.send({ type: 'direct_action', targetId: targetId, action: 'share_bought', amount: costSh });
            MP.notify('Биржа акций', 'Куплено 10% акций (всего: ' + MP.state.shares[targetId] + '%)');
            if (MP.state.shares[targetId] === 100) {
                MP.send({ type: 'v3_event', sub: 'hostile_takeover', targetId: targetId });
                MP.addChat('Биржа', 'Студия ' + c.name + ' совершила ВРАЖДЕБНОЕ ПОГЛОЩЕНИЕ (100% акций)!');
            }
        } else if (act === 'loan') {
            if (c.cash < 50000) return alert('Нужно $50,000!');
            c.adjustCash(-50000, 'Выдача кредита');
            MP.send({ type: 'direct_action', targetId: targetId, action: 'loan_offer', amount: 50000 });
            MP.notify('Кредит выдан', 'Отправлено $50,000 под 20%');
        } else if (act === 'engine') {
            if (c.cash < 40000) return alert('Нужно $40,000!');
            c.adjustCash(-40000, 'Совместный движок');
            c.researchPoints += 40;
            MP.send({ type: 'direct_action', targetId: targetId, action: 'coop_engine' });
            MP.notify('Движок готов!', '+40 RP вам и партнёру');
        } else if (act === 'publish') {
            if (c.cash < 60000) return alert('Нужно $60,000!');
            c.adjustCash(-60000, 'Издательский контракт');
            MP.state.pubPartners[targetId] = true;
            MP.send({ type: 'direct_action', targetId: targetId, action: 'pub_offer', amount: 60000 });
            MP.notify('Издательство', 'Вы профинансировали игру партнёра');
        } else if (act === 'rent_staff') {
            if (c.cash < 20000) return alert('Нужно $20,000!');
            c.adjustCash(-20000, 'Аренда специалиста');
            if (c.currentGame) c.currentGame.designPoints = (c.currentGame.designPoints || 0) + 25;
            MP.send({ type: 'direct_action', targetId: targetId, action: 'staff_rented', amount: 20000 });
            MP.notify('Специалист нанят', '+25 очков дизайна!');
        } else if (act === 'franchise') {
            if (c.cash < 75000) return alert('Нужно $75,000!');
            c.adjustCash(-75000, 'Покупка лицензии');
            if (c.currentGame) c.currentGame.hype = (c.currentGame.hype || 0) + 40;
            MP.send({ type: 'direct_action', targetId: targetId, action: 'franchise_bought', amount: 75000 });
            MP.notify('Франшиза куплена', '+40 к хайпу игры!');
        } else if (act === 'poach') {
            if (c.cash < 90000) return alert('Нужно $90,000!');
            c.adjustCash(-90000, 'Хантинг сотрудника');
            c.researchPoints += 30;
            MP.send({ type: 'direct_action', targetId: targetId, action: 'poached' });
            MP.notify('Хантинг!', 'Переманили инженера (+30 RP)');
        } else if (act === 'spy') {
            if (c.cash < 40000) return alert('Нужно $40,000!');
            c.adjustCash(-40000, 'Оплата шпиона');
            MP.send({ type: 'direct_action', targetId: targetId, action: 'spy_req' });
        } else if (act === 'leak') {
            if (c.cash < 70000) return alert('Нужно $70,000!');
            c.adjustCash(-70000, 'Утечка кода');
            MP.send({ type: 'direct_action', targetId: targetId, action: 'code_leak' });
        } else if (act === 'blackpr') {
            if (c.cash < 45000) return alert('Нужно $45,000!');
            c.adjustCash(-45000, 'Чёрный пиар');
            MP.send({ type: 'direct_action', targetId: targetId, action: 'black_pr' });
        } else if (act === 'ddos') {
            if (c.cash < 100000) return alert('Нужно $100,000!');
            c.adjustCash(-100000, 'DDoS-атака');
            MP.send({ type: 'direct_action', targetId: targetId, action: 'ddos' });
        } else if (act === 'ban_console') {
            if (c.cash < 120000) return alert('Нужно $120,000!');
            c.adjustCash(-120000, 'Блокировка консоли');
            MP.send({ type: 'direct_action', targetId: targetId, action: 'console_ban' });
        } else if (act === 'crossover') {
            if (c.cash < 35000) return alert('Кроссовер стоит $35,000!');
            var pObj = MP.players[targetId];
            c.adjustCash(-35000, 'Права на кроссовер персонажа');
            MP.activeCrossover = { partnerId: targetId, partnerName: pObj ? pObj.name : 'Партнёр' };
            if (c.currentGame) c.currentGame.hype = (c.currentGame.hype || 0) + 30;
            MP.send({ type: 'direct_action', targetId: targetId, action: 'crossover_deal', amount: 35000 });
            MP.notify('Кроссовер оформлен!', 'Персонаж студии ' + MP.activeCrossover.partnerName + ' добавлен в вашу игру (+30 Hype)!');
        } else if (act === 'port_console') {
            var targetP = MP.players[targetId];
            if (!targetP || !targetP.consoleName) return alert('У этой студии ещё нет собственной консоли!');
            if (!c.gameLog || c.gameLog.length === 0) return alert('Сначала выпустите хотя бы одну игру для портирования!');
            if (c.cash < 50000) return alert('Покупка девкита и портирование стоят $50,000!');
            var lastGame = c.gameLog[c.gameLog.length - 1];
            c.adjustCash(-50000, 'Девкит консоли ' + targetP.consoleName);
            var portProfit = Math.floor(85000 + Math.random() * 65000);
            var newFans = Math.floor(1500 + Math.random() * 2500);
            c.adjustCash(portProfit, 'Продажи порта «' + lastGame.title + '» на ' + targetP.consoleName);
            c.fans += newFans;
            MP.send({ type: 'direct_action', targetId: targetId, action: 'console_royalty', amount: 50000, gameTitle: lastGame.title, consoleName: targetP.consoleName });
            MP.notify('Порт выпущен!', '«' + lastGame.title + '» вышла на ' + targetP.consoleName + '! Выручка: ' + MP.fmtMoney(portProfit) + ', +' + newFans + ' фанатов!');
        }
    };
    MP.handleAction = function (msg) {
        var c = GameManager.company;
        if (!c) return;

        var hostile = ['spy_req', 'code_leak', 'ddos', 'poached'];
        if (hostile.indexOf(msg.action) !== -1) {
            if (MP.state.counterIntel) {
                MP.state.counterIntel = false;
                c.adjustCash(50000, 'Штраф с пойманного шпиона');
                MP.send({ type: 'direct_action', targetId: msg.senderId, action: 'caught_spy' });
                return MP.notify('Контрразведка!', 'Агент ' + msg.senderName + ' пойман! Штраф $50,000!');
            }
            if (MP.state.firewall > 0 && Math.random() < (MP.state.firewall * 0.3)) {
                return MP.notify('Firewall сработал!', 'Атака от ' + msg.senderName + ' заблокирована!');
            }
        }

        if (msg.action === 'send_cash') {
            c.adjustCash(msg.amount, 'Перевод от ' + msg.senderName);
            MP.notify('Перевод!', msg.senderName + ' отправила ' + MP.fmtMoney(msg.amount));
        } else if (msg.action === 'send_rp') {
            c.researchPoints += msg.amount;
            MP.notify('RP получены!', msg.senderName + ' передала ' + msg.amount + ' RP');
        } else if (msg.action === 'share_bought') {
            c.adjustCash(msg.amount, 'Продажа 10% акций');
            MP.notify('Инвестиция!', msg.senderName + ' купила 10% акций за ' + MP.fmtMoney(msg.amount));
        } else if (msg.action === 'loan_offer') {
            c.adjustCash(msg.amount, 'Кредит от ' + msg.senderName);
            MP.state.loans.push({ fromId: msg.senderId, amount: msg.amount, weeksLeft: 24 });
            MP.notify('Кредит получен!', msg.senderName + ' выдала $50,000 (возврат через 24 нед.)');
        } else if (msg.action === 'loan_repaid') {
            c.adjustCash(msg.amount, 'Возврат кредита');
            MP.notify('Кредит возвращён!', 'Получено ' + MP.fmtMoney(msg.amount));
        } else if (msg.action === 'coop_engine') {
            c.researchPoints += 40;
            MP.notify('Совместный движок!', msg.senderName + ' оплатила технологии (+40 RP)');
        } else if (msg.action === 'pub_offer') {
            c.adjustCash(msg.amount, 'Издательский грант');
            MP.notify('Издательский контракт!', msg.senderName + ' вложила $60,000 в вашу игру!');
        } else if (msg.action === 'staff_rented' || msg.action === 'franchise_bought') {
            c.adjustCash(msg.amount, 'Оплата лицензии/аренды');
            MP.notify('Доход от сделки!', msg.senderName + ' заплатила ' + MP.fmtMoney(msg.amount));
        } else if (msg.action === 'poached') {
            c.researchPoints = Math.max(0, c.researchPoints - 25);
            MP.notify('Кадровая потеря!', msg.senderName + ' переманила сотрудника (-25 RP)!');
        } else if (msg.action === 'spy_req') {
            var rep = c.currentGame ? ('Делает «' + c.currentGame.title + '» (' + c.currentGame.genre.name + ')') : 'Простаивает';
            MP.send({ type: 'direct_action', targetId: msg.senderId, action: 'spy_res', report: rep });
        } else if (msg.action === 'spy_res') {
            MP.addChat('Шпион', '[' + msg.senderName + '] ' + msg.report);
            MP.notify('Отчёт шпиона', msg.report);
        } else if (msg.action === 'code_leak') {
            var pen = Math.min(c.cash, 60000);
            c.adjustCash(-pen, 'Утечка исходного кода');
            MP.notify('Утечка кода!', 'Хакеры слили билд! Убыток: ' + MP.fmtMoney(pen));
        } else if (msg.action === 'black_pr') {
            if (c.currentGame) c.currentGame.hype = Math.max(0, (c.currentGame.hype || 0) - 35);
            MP.notify('Чёрный пиар!', 'Боты конкурентов обрушили хайп (-35 Hype)!');
        } else if (msg.action === 'ddos') {
            var loss = Math.min(c.cash, 45000);
            c.adjustCash(-loss, 'DDoS-атака');
            if (c.currentGame) c.currentGame.bugs = (c.currentGame.bugs || 0) + 20;
            MP.notify('DDoS-атака!', 'Потеряно ' + MP.fmtMoney(loss) + ' и +20 багов!');
        } else if (msg.action === 'console_ban') {
            c.adjustCash(-50000, 'Штраф за нарушение эксклюзива');
            MP.notify('Блокировка платформы!', msg.senderName + ' перекупил эксклюзив (-$50,000)!');
        } else if (msg.action === 'caught_spy') {
            c.adjustCash(-50000, 'Штраф контрразведке');
            MP.notify('Провал операции!', 'Вашего шпиона поймала студия ' + msg.senderName + ' (-$50,000)!');
        } else if (msg.action === 'crossover_deal') {
            c.adjustCash(msg.amount, 'Лицензия на кроссовер от ' + msg.senderName);
            MP.notify('Кроссовер-сделка!', 'Студия ' + msg.senderName + ' купила права на вашего героя (+$35,000)!');
        } else if (msg.action === 'crossover_release') {
            var fanBonus = Math.floor(2000 + Math.random() * 3000);
            c.fans += fanBonus;
            MP.notify('Успех кроссовера!', 'Вышла кроссовер-игра «' + msg.gameTitle + '» от ' + msg.senderName + '! Вы получили +' + fanBonus + ' новых фанатов!');
        } else if (msg.action === 'console_royalty') {
            c.adjustCash(msg.amount, 'Роялти за порт на ' + msg.consoleName);
            c.fans += 1000;
            MP.notify('Новый порт на вашей консоли!', msg.senderName + ' портировала «' + msg.gameTitle + '» на ' + msg.consoleName + ' (+$50,000 и +1000 фанатов)!');
        }
    };
})(window.MyMP);