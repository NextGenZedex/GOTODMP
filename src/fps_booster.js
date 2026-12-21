window.MyMP = window.MyMP || {};

(function (MP) {
    var lastPatchedYear = -1;

    MP.patchNativeResearch = function () {
        if (typeof Research === 'undefined' || typeof Research.getAllItems !== 'function') return;
        if (typeof GameManager === 'undefined' || !GameManager.company) return;

        var c = GameManager.company;
        var curYear = MP.getGameYear ? MP.getGameYear() : 1979;
        var all = Research.getAllItems();
        if (curYear === lastPatchedYear && all._gotodmpLastCount === all.length) return;
        lastPatchedYear = curYear;
        all._gotodmpLastCount = all.length;

        for (var i = 0; i < all.length; i++) {
            var item = all[i];
            if (!item || !item.id) continue;
            if (item.id === 'NewTopic' || item.id === 'CustomEngine' || item.id === 'Training') continue;

            if (!item._gotodmpPatched) {
                item._gotodmpPatched = true;
                item._origName = item.name;
                item._origCost = item.pointsCost || 15;
                item._origCanResearch = item.canResearch || function () { return true; };
                item._origCat = item.categoryDisplayName || item.category || '';

                var unlockYear = 1979;
                var matchYear = String(item._origName).match(/\[(\d{4})\s*г\.\]/);
                if (matchYear) {
                    unlockYear = parseInt(matchYear[1], 10);
                } else if (item.releaseWeek) {
                    unlockYear = 1979 + Math.floor(item.releaseWeek / 48);
                } else {
                    var lvl = item.techLevel || item.v || 1;
                    unlockYear = 1979 + Math.max(0, (lvl - 1) * 3);
                }
                item._unlockYear = unlockYear;

                // Разрешаем видеть и изучать любую ещё не открытую технологию сразу
                (function (it) {
                    it.canResearch = function (company) {
                        if (it.id.indexOf('gotodmp_dev_') === 0) {
                            var rawDevId = it.id.replace('gotodmp_dev_', '');
                            if (MP.unlockedDevNodes && MP.unlockedDevNodes.indexOf(rawDevId) !== -1) return false;
                            return true;
                        }
                        var doneList = (company && company.researchCompleted) ? company.researchCompleted : [];
                        for (var k = 0; k < doneList.length; k++) {
                            if (doneList[k].id === it.id) return false;
                        }
                        return true;
                    };
                })(item);
            }

            var baseGroup = 'Игровые технологии (Движок)';
            if (item.id.indexOf('gotodmp_dev_') === 0) {
                baseGroup = 'PC Tycoon 2: Комплектующие и ОС';
            } else if (item._origCat.indexOf('Общ') !== -1 || item._origCat === 'General' || item.category === 'General') {
                baseGroup = 'Общее и Бизнес';
            }

            var cleanTitle = String(item._origName).replace(/\s*\[\d{4}\s*г\.\]/, '');

            if (curYear >= item._unlockYear) {
                // Технология своего времени — стандартная цена
                item.name = cleanTitle;
                item.pointsCost = item._origCost;
                item.categoryDisplayName = baseGroup;
            } else {
                // Технология будущего — видна сразу, но изучение заранее стоит в 2.5 - 6 раз дороже!
                var yearsAhead = Math.max(1, item._unlockYear - curYear);
                var mult = 2.0 + (yearsAhead * 0.5);
                var hugeCost = Math.floor(item._origCost * mult);
                var tag = (item.id.indexOf('gotodmp_dev_') === 0) ? 'Железо' : 'Игры';
                item.name = '🔮 [' + tag + ' | ' + item._unlockYear + ' г.] ' + cleanTitle + ' (Прорыв)';
                item.pointsCost = hugeCost;
                item.categoryDisplayName = 'Технологии будущего (Раньше срока — дорого)';
            }
        }
    };

    setTimeout(MP.patchNativeResearch, 1000);
})(window.MyMP);