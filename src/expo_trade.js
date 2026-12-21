window.MyMP = window.MyMP || {};

(function (MP) {
    MP.activeExpo = null;         // { hostId, hostName, title, boothPrice, endsAt }
    MP.pendingTrade = null;       // Входящее предложение обмена
    MP.coopPauseLock = false;     // Режим умной паузы при открытии окон
    var lastLocalBusy = false;

    // 1. Организовать игровую выставку (GDT Expo)
    MP.hostGameExpo = function (expoTitle) {
        var c = GameManager.company;
        if (!c) return;
        if (MP.activeExpo) return alert('Выставка уже проходит!');
        if (c.cash < 150000) return alert('Аренда павильона GDT Expo стоит $150,000!');

        var name = (expoTitle || '').trim() || (c.name + ' Game Expo');
        c.adjustCash(-150000, 'Организация выставки «' + name + '»');
        if (c.currentGame) c.currentGame.hype = (c.currentGame.hype || 0) + 50;

        MP.send({
            type: 'v8_expo_trade',
            sub: 'expo_start',
            title: name,
            boothPrice: 40000
        });
        MP.notify('Выставка открыта!', '«' + name + '» стартовала! Ваша игра получила +50 Hype.');
    };

    // 2. Купить стенд на выставке для своей невышедшей игры
    MP.joinGameExpo = function () {
        var c = GameManager.company;
        if (!c || !MP.activeExpo) return;
        if (!c.currentGame) return alert('Начните разработку игры, чтобы показать её на стенде!');
        var price = MP.activeExpo.boothPrice || 40000;
        if (c.cash < price) return alert('Стенд стоит ' + MP.fmtMoney(price) + '!');

        c.adjustCash(-price, 'Стенд на выставке «' + MP.activeExpo.title + '»');
        var hypeGain = 40 + Math.floor(Math.random() * 30);
        c.currentGame.hype = (c.currentGame.hype || 0) + hypeGain;
        c.fans += 1500;

        MP.send({
            type: 'direct_action',
            targetId: MP.activeExpo.hostId,
            action: 'v8_expo_booth_sold',
            amount: price,
            gameTitle: c.currentGame.title,
            expoTitle: MP.activeExpo.title
        });
        MP.notify('Успех на выставке!', 'Демо «' + c.currentGame.title + '» принесло +' + hypeGain + ' Hype и +1500 фанатов!');
    };

    // 3. Прямые торги 1 на 1 (Trade Window): отправка предложения обмена
    MP.sendTradeOffer = function (targetId, giveCash, giveSharePct, wantCash, wantSharePct) {
        var c = GameManager.company;
        if (!c) return;
        var gCash = Math.max(0, parseInt(giveCash, 10) || 0);
        var gShare = Math.max(0, Math.min(100, parseInt(giveSharePct, 10) || 0));
        var wCash = Math.max(0, parseInt(wantCash, 10) || 0);
        var wShare = Math.max(0, Math.min(100, parseInt(wantSharePct, 10) || 0));

        if (c.cash < gCash) return alert('У вас недостаточно денег для обмена!');
        if (gShare > 0 && (MP.state.shares[targetId] || 0) < gShare) return alert('У вас нет столько акций этой студии для возврата!');

        MP.send({
            type: 'direct_action',
            targetId: targetId,
            action: 'v8_trade_offer',
            giveCash: gCash,
            giveShare: gShare,
            wantCash: wCash,
            wantShare: wShare
        });
        MP.notify('Предложение отправлено', 'Ожидаем ответа партнёра на сделку...');
    };

    // 4. Умная синхронизация паузы (если игрок открыл окно создания игры или R&D)
    MP.checkCoopPauseLock = function () {
        if (!MP.coopPauseLock || typeof GameManager === 'undefined' || !GameManager.company) return;
        var modalOpen = Boolean(
            document.getElementById('gotodmp-tree-modal') ||
            document.getElementById('gdt-native-hw-modal') ||
            (document.getElementById('gameConceptWindow') && document.getElementById('gameConceptWindow').offsetParent !== null)
        );
        if (modalOpen !== lastLocalBusy) {
            lastLocalBusy = modalOpen;
            MP.send({ type: 'v8_expo_trade', sub: 'busy_pause', busy: modalOpen });
        }
    };

    MP.handleExpoTradeMsg = function (msg) {
        if (msg.sub === 'expo_start') {
            MP.activeExpo = {
                hostId: msg.senderId,
                hostName: msg.senderName,
                title: msg.title,
                boothPrice: msg.boothPrice,
                endsAt: Date.now() + 45000
            };
            MP.addChat('GDT EXPO', msg.senderName + ' открыла выставку «' + msg.title + '»! Аренда стенда: ' + MP.fmtMoney(msg.boothPrice) + ' (45 сек)');
            MP.notify('Игровая выставка!', 'Открыта «' + msg.title + '» — займите стенд во вкладке Рынок!');
            if (MP.renderMarket) MP.renderMarket();

            setTimeout(function () {
                if (MP.activeExpo && MP.activeExpo.hostId === msg.senderId) {
                    MP.addChat('GDT EXPO', 'Выставка «' + MP.activeExpo.title + '» завершила работу.');
                    MP.activeExpo = null;
                    if (MP.renderMarket) MP.renderMarket();
                }
            }, 45000);
        } else if (msg.sub === 'busy_pause' && MP.coopPauseLock && msg.senderId !== MP.myId) {
            var isP = (typeof GameManager.isPaused === 'function') ? GameManager.isPaused() : Boolean(GameManager.paused);
            if (msg.busy && !isP && typeof GameManager.togglePause === 'function') {
                GameManager.togglePause();
                MP.notify('Умная пауза', msg.senderName + ' выбирает параметры игры — время на паузе.');
            } else if (!msg.busy && isP && typeof GameManager.togglePause === 'function') {
                GameManager.togglePause();
                MP.notify('Умная пауза', msg.senderName + ' закончил настройку — время продолжается!');
            }
        }
    };
})(window.MyMP);