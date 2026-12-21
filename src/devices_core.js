window.MyMP = window.MyMP || {};

(function (MP) {
    MP.patchNativeResearch = function () {
        if (typeof Research === 'undefined' || typeof GameManager === 'undefined' || !GameManager.company) return;

        var c = GameManager.company;
        var curYear = MP.getGameYear ? MP.getGameYear() : 1979;
        var pools = [Research.BasicItems, Research.EngineItems, Research.SpecialItems];
        if (typeof Research.getAllItems === 'function') {
            try { pools.push(Research.getAllItems()); } catch (e) {}
        }

        var seen = {};
        for (var p = 0; p < pools.length; p++) {
            var arr = pools[p];
            if (!Array.isArray(arr)) continue;

            for (var i = 0; i < arr.length; i++) {
                var item = arr[i];
                if (!item || !item.id || seen[item.id]) continue;
                seen[item.id] = true;
                if (item.id === 'NewTopic' || item.id === 'CustomEngine' || item.id === 'Training') continue;

                if (!item._gotodmpPatched) {
                    item._gotodmpPatched = true;
                    item._origName = item.name;
                    item._origCost = item.pointsCost || 15;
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

                    (function (it) {
                        it.canResearch = function (company) {
                            if (it.id.indexOf('gotodmp_dev_') === 0) {
                                var rawDevId = it.id.replace('gotodmp_dev_', '');
                                return !(MP.unlockedDevNodes && MP.unlockedDevNodes.indexOf(rawDevId) !== -1);
                            }
                            var doneList = (company && company.researchCompleted) ? company.researchCompleted : [];
                            for (var k = 0; k < doneList.length; k++) {
                                if (doneList[k] && doneList[k].id === it.id) return false;
                            }
                            return true;
                        };
                    })(item);
                }

                var baseGroup = 'Игровые технологии';
                if (item.id.indexOf('gotodmp_dev_') === 0) {
                    baseGroup = 'PC Tycoon 2: Железо и ОС';
                } else if (item._origCat.indexOf('Общ') !== -1 || item._origCat === 'General' || item.category === 'General') {
                    baseGroup = 'Общее';
                }

                var cleanTitle = String(item._origName).replace(/\s*\[\d{4}\s*г\.\]/, '');

                if (curYear >= item._unlockYear) {
                    item.name = cleanTitle;
                    item.pointsCost = item._origCost;
                    item.categoryDisplayName = baseGroup;
                } else {
                    var yearsAhead = Math.max(1, item._unlockYear - curYear);
                    var mult = 2.0 + (yearsAhead * 0.5);
                    item.pointsCost = Math.floor(item._origCost * mult);
                    var tag = (item.id.indexOf('gotodmp_dev_') === 0) ? 'Железо' : 'Игры';
                    item.name = '🔮 [' + tag + ' | ' + item._unlockYear + ' г.] ' + cleanTitle + ' (Прорыв)';
                    item.categoryDisplayName = 'Технологии будущего (Раньше срока)';
                }
            }
        }
    };

    if (typeof UI !== 'undefined' && typeof UI.showResearchMenu === 'function' && !UI.showResearchMenu._gotodmpPatched) {
        var origResMenu = UI.showResearchMenu;
        UI.showResearchMenu = function () {
            MP.patchNativeResearch();
            return origResMenu.apply(this, arguments);
        };
        UI.showResearchMenu._gotodmpPatched = true;
    }

    setTimeout(MP.patchNativeResearch, 1500);
})(window.MyMP);