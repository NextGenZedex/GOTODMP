window.MyMP = window.MyMP || {};

(function (MP) {
    MP.digitalStores = MP.digitalStores || [];     // [{ id, ownerId, company, name, cutPct, advance }]
    MP.activeStoreDeal = null;                     // { storeId, ownerId, storeName, cutPct }
    MP.activeRemasterDeal = null;                  // { origTitle, origOwnerId, origCompany }

    // 1. Открыть свой цифровой магазин / подписку
    MP.createDigitalStore = function (storeName, cutPercent) {
        var c = GameManager.company;
        if (!c) return;
        var title = (storeName || '').trim();
        if (!title) return alert('Введите название цифрового магазина!');
        if (c.cash < 120000) return alert('Открытие платформы цифровой дистрибуции стоит $120,000!');

        var cut = (parseInt(cutPercent, 10) === 15) ? 15 : 25;
        var adv = (cut === 15) ? 35000 : 65000;

        c.adjustCash(-120000, 'Запуск цифрового магазина «' + title + '»');
        var storeObj = {
            id: 'store_' + MP.myId,
            ownerId: MP.myId,
            company: c.name,
            name: title,
            cutPct: cut,
            advance: adv
        };
        MP.send({ type: 'v71_store_open', store: storeObj });
        MP.notify('Магазин открыт!', '«' + title + '» запущен (комиссия ' + cut + '%, аванс авторам ' + MP.fmtMoney(adv) + ')!');
    };

    // 2. Выпустить свою текущую игру в магазине друга (получить аванс и бонус продаж)
    MP.signStoreDeal = function (storeId) {
        var c = GameManager.company;
        if (!c) return;
        if (!c.currentGame) return alert('Сначала начните разработку игры!');
        var st = null;
        for (var i = 0; i < MP.digitalStores.length; i++) {
            if (MP.digitalStores[i].id === storeId) { st = MP.digitalStores[i]; break; }
        }
        if (!st) return;
        if (st.ownerId === MP.myId) return alert('Это ваш собственный магазин!');
        if (MP.activeStoreDeal) return alert('У вас уже заключён контракт с магазином!');

        c.adjustCash(st.advance, 'Аванс за эксклюзив в «' + st.name + '»');
        c.currentGame.hype = (c.currentGame.hype || 0) + 25;
        MP.activeStoreDeal = {
            storeId: st.id,
            ownerId: st.ownerId,
            storeName: st.name,
            cutPct: st.cutPct
        };
        MP.send({
            type: 'direct_action',
            targetId: st.ownerId,
            action: 'v71_store_advance_paid',
            amount: st.advance,
            storeName: st.name,
            gameTitle: c.currentGame.title
        });
        MP.notify('Контракт с магазином!', 'Получен аванс ' + MP.fmtMoney(st.advance) + ' и +25 Hype от «' + st.name + '»!');
    };

    // 3. Купить права на ремастер / сиквел хита из Зала славы
    MP.buyRemasterRights = function (gameIndex) {
        var c = GameManager.company;
        if (!c) return;
        var g = MP.topGames ? MP.topGames[gameIndex] : null;
        if (!g) return;
        if (g.ownerId === MP.myId) return alert('Это ваша собственная игра — вы можете делать сиквел бесплатно!');
        if (MP.activeRemasterDeal) return alert('У вас уже куплена лицензия на ремастер!');
        if (c.cash < 55000) return alert('Лицензия на ремастер стоит $55,000!');

        c.adjustCash(-55000, 'Права на ремастер «' + g.title + '»');
        MP.activeRemasterDeal = {
            origTitle: g.title,
            origOwnerId: g.ownerId,
            origCompany: g.company
        };
        if (c.currentGame) {
            c.currentGame.hype = (c.currentGame.hype || 0) + 45;
            c.currentGame.designPoints = (c.currentGame.designPoints || 0) + 20;
        }
        MP.send({
            type: 'direct_action',
            targetId: g.ownerId,
            action: 'v71_remaster_bought',
            amount: 55000,
            origTitle: g.title
        });
        MP.notify('Права на ремастер куплены!', 'Франшиза «' + g.title + '» даёт +45 Hype и +20 Дизайна!');
    };

    // 4. Расчёт выплат магазину и автору оригинала после релиза
    MP.processStoreAndRemasterRelease = function (gameTitle, revenue) {
        if (!GameManager || !GameManager.company) return;
        var c = GameManager.company;

        if (MP.activeStoreDeal) {
            var sd = MP.activeStoreDeal;
            MP.activeStoreDeal = null;
            var boost = Math.floor(revenue * 0.20);
            var storeCut = Math.floor((revenue + boost) * (sd.cutPct / 100));
            c.adjustCash(boost - storeCut, 'Цифровые продажи в «' + sd.storeName + '»');
            MP.send({
                type: 'direct_action',
                targetId: sd.ownerId,
                action: 'v71_store_royalty',
                amount: storeCut,
                storeName: sd.storeName,
                gameTitle: gameTitle
            });
            MP.notify('Продажи в «' + sd.storeName + '»', 'Доп. охват: +' + MP.fmtMoney(boost) + ', комиссия магазина: -' + MP.fmtMoney(storeCut));
        }

        if (MP.activeRemasterDeal) {
            var rd = MP.activeRemasterDeal;
            MP.activeRemasterDeal = null;
            var roy = Math.floor(revenue * 0.10);
            if (roy > 0) {
                c.adjustCash(-roy, 'Роялти за ремастер «' + rd.origTitle + '»');
                MP.send({
                    type: 'direct_action',
                    targetId: rd.origOwnerId,
                    action: 'v71_remaster_royalty',
                    amount: roy,
                    origTitle: rd.origTitle,
                    newTitle: gameTitle
                });
                MP.notify('Роялти за ремастер', 'Автору «' + rd.origTitle + '» перечислено ' + MP.fmtMoney(roy) + ' (10%)');
            }
        }
    };
})(window.MyMP);