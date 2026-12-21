window.MyMP = window.MyMP || {};

(function (MP) {
    MP.worldEvent = null;     // { id, title, type, endsWeek }
    MP.activeAuction = null;  // { id, genre, currentBid, leaderId, leaderName, endsAt }

    var eventPool = [
        { type: 'chip_shortage', title: 'Дефицит полупроводников! Доход от железа x2, но запуск нового в 2 раза дороже (16 нед.)' },
        { type: 'gaming_boom', title: 'Мировой игровой бум! +30% к выручке всех новых игр (16 нед.)' },
        { type: 'indie_wave', title: 'Волна инди-хитов! +25 RP всем студиям за инновации (мгновенно)' }
    ];

    // 1. Хост запускает случайное мировое событие каждые 72 недели (1.5 игровых года)
    MP.worldEventsTick = function () {
        if (typeof GameManager === 'undefined' || !GameManager.company) return;
        var c = GameManager.company;
        var w = c.currentWeek || 1;

        if (MP.worldEvent && w >= MP.worldEvent.endsWeek) {
            MP.addChat('Мир', 'Событие «' + MP.worldEvent.title + '» завершилось.');
            MP.worldEvent = null;
        }

        if (MP.server && (w % 72) === 24) {
            var ev = eventPool[Math.floor(Math.random() * eventPool.length)];
            MP.send({
                type: 'v7_world_event',
                sub: 'start_event',
                evType: ev.type,
                title: ev.title,
                endsWeek: w + 16
            });
        }
    };

    // 2. Запуск 30-секундного аукциона за патент на жанр
    MP.startPatentAuction = function (genreName) {
        var c = GameManager.company;
        if (!c) return;
        var g = genreName || (c.currentGame && c.currentGame.genre ? c.currentGame.genre.name : 'Action');
        if (MP.activeAuction) return alert('Аукцион уже идёт!');
        if (c.cash < 60000) return alert('Стартовая ставка на аукционе — $60,000!');

        MP.send({
            type: 'v7_world_event',
            sub: 'auction_start',
            genre: g,
            bid: 60000,
            leaderId: MP.myId,
            leaderName: c.name
        });
    };

    MP.placeAuctionBid = function () {
        var c = GameManager.company;
        if (!c || !MP.activeAuction) return;
        var nextBid = MP.activeAuction.currentBid + 20000;
        if (c.cash < nextBid) return alert('Нужно ' + MP.fmtMoney(nextBid) + ' для перебития ставки!');
        MP.send({
            type: 'v7_world_event',
            sub: 'auction_bid',
            bid: nextBid,
            leaderId: MP.myId,
            leaderName: c.name
        });
    };

    MP.handleWorldEventMsg = function (msg) {
        var c = (typeof GameManager !== 'undefined') ? GameManager.company : null;
        if (msg.sub === 'start_event') {
            MP.worldEvent = { type: msg.evType, title: msg.title, endsWeek: msg.endsWeek };
            MP.addChat('МИРОВОЕ СОБЫТИЕ', msg.title);
            MP.notify('Мировое событие!', msg.title);
            if (msg.evType === 'indie_wave' && c) {
                c.researchPoints += 25;
            }
        } else if (msg.sub === 'auction_start') {
            MP.activeAuction = {
                genre: msg.genre,
                currentBid: msg.bid,
                leaderId: msg.leaderId,
                leaderName: msg.leaderName,
                endsAt: Date.now() + 30000
            };
            MP.addChat('АУКЦИОН', msg.leaderName + ' открыл торги за патент на жанр «' + msg.genre + '»! Ставка: ' + MP.fmtMoney(msg.bid) + ' (30 сек)');
            MP.notify('Аукцион патента!', 'Торги за жанр «' + msg.genre + '» — 30 секунд!');
            if (MP.renderMarket) MP.renderMarket();

            setTimeout(function () {
                if (!MP.activeAuction) return;
                var win = MP.activeAuction;
                MP.activeAuction = null;
                MP.state.patentOwner = win.leaderId;
                MP.addChat('АУКЦИОН', 'Патент на «' + win.genre + '» выиграла студия ' + win.leaderName + ' за ' + MP.fmtMoney(win.currentBid) + '!');
                if (win.leaderId === MP.myId && GameManager && GameManager.company) {
                    GameManager.company.adjustCash(-win.currentBid, 'Победа в аукционе патента');
                    MP.notify('Патент ваш!', 'Вы выиграли патент за ' + MP.fmtMoney(win.currentBid));
                }
                if (MP.renderMarket) MP.renderMarket();
            }, 30500);
        } else if (msg.sub === 'auction_bid' && MP.activeAuction) {
            MP.activeAuction.currentBid = msg.bid;
            MP.activeAuction.leaderId = msg.leaderId;
            MP.activeAuction.leaderName = msg.leaderName;
            MP.addChat('АУКЦИОН', msg.leaderName + ' перебил ставку: ' + MP.fmtMoney(msg.bid) + '!');
            if (MP.renderMarket) MP.renderMarket();
        }
    };
})(window.MyMP);