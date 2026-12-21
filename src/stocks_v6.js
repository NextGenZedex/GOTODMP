window.MyMP = window.MyMP || {};

(function (MP) {
    MP.stockMults = MP.stockMults || {}; // { playerId: 1.0 }

    MP.getStockPrice = function (targetId) {
        var base = MP.getActCost ? MP.getActCost('buy_share') : 80000;
        var m = MP.stockMults[targetId] || 1.0;
        return Math.floor(base * m);
    };

    MP.updateStockFromRelease = function (ownerId, score) {
        var sc = parseFloat(score) || 5.0;
        var cur = MP.stockMults[ownerId] || 1.0;
        if (sc >= 8.5) cur = Math.min(4.0, cur * 1.25);
        else if (sc >= 7.0) cur = Math.min(4.0, cur * 1.08);
        else if (sc < 5.0) cur = Math.max(0.4, cur * 0.80);
        MP.stockMults[ownerId] = Number(cur.toFixed(2));
        if (MP.renderPlayers) MP.renderPlayers();
    };

    MP.buyDynamicShare = function (targetId) {
        var c = GameManager.company;
        if (!c) return;
        if ((MP.state.shares[targetId] || 0) >= 100) return alert('Вы уже владеете 100% акций!');
        var price = MP.getStockPrice(targetId);
        if (c.cash < price) return alert('Нужно ' + MP.fmtMoney(price) + ' (текущий курс)!');

        c.adjustCash(-price, 'Покупка 10% акций по курсу');
        MP.state.shares[targetId] = (MP.state.shares[targetId] || 0) + 10;
        MP.send({ type: 'direct_action', targetId: targetId, action: 'share_bought', amount: price });
        MP.notify('Биржа акций', 'Куплено 10% за ' + MP.fmtMoney(price) + ' (доля: ' + MP.state.shares[targetId] + '%)');

        if (MP.state.shares[targetId] === 100) {
            MP.send({ type: 'v3_event', sub: 'hostile_takeover', targetId: targetId });
            MP.addChat('Биржа', 'Студия ' + c.name + ' совершила ВРАЖДЕБНОЕ ПОГЛОЩЕНИЕ (100%)!');
        }
        if (MP.renderPlayers) MP.renderPlayers();
    };

    MP.sellDynamicShare = function (targetId) {
        var c = GameManager.company;
        if (!c) return;
        var owned = MP.state.shares[targetId] || 0;
        if (owned < 10) return alert('У вас нет акций этой студии!');
        var price = Math.floor(MP.getStockPrice(targetId) * 0.95);
        MP.state.shares[targetId] = owned - 10;
        c.adjustCash(price, 'Продажа 10% акций на бирже');
        MP.notify('Продажа акций', 'Продано 10% за ' + MP.fmtMoney(price) + ' (осталось: ' + MP.state.shares[targetId] + '%)');
        if (MP.renderPlayers) MP.renderPlayers();
    };
})(window.MyMP);