window.MyMP = window.MyMP || {};

(function (MP) {
    var fs = require('fs');
    var path = require('path');
    var trendSavePath = path.join('mods', 'GOTODMP', 'trend_backup.json');

    // 1. Исправление кривой кириллицы и вылезания длинных названий за рамки таблиц
    function injectTextFixes() {
        if (document.getElementById('gdt-vanilla-fixes-css')) return;
        var st = document.createElement('style');
        st.id = 'gdt-vanilla-fixes-css';
        st.innerHTML = [
            '.gameHistoryItem, .reportListItem, .salesContainer div, .notificationContent { word-wrap: break-word !important; overflow-wrap: break-word !important; }',
            '.listContainer .itemTitle, .engineName { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }'
        ].join('\n');
        document.head.appendChild(st);
    }

    // 2. Восстановление звука и музыки после сворачивания игры (Alt+Tab)
    window.addEventListener('focus', function () {
        try {
            if (typeof Sound !== 'undefined' && Sound.context && Sound.context.state === 'suspended') {
                Sound.context.resume();
            }
            if (typeof AudioContext !== 'undefined' && window.audioCtx && window.audioCtx.state === 'suspended') {
                window.audioCtx.resume();
            }
        } catch (e) {}
    });

    // 3. Очистка утечек памяти (старые прочитанные уведомления после 30+ года)
    function cleanMemoryLeaks() {
        try {
            if (typeof GameManager === 'undefined' || !GameManager.company) return;
            var c = GameManager.company;
            if (c.notifications && c.notifications.length > 40) {
                c.notifications.splice(0, c.notifications.length - 20);
            }
            if (c.archivedNotifications && c.archivedNotifications.length > 60) {
                c.archivedNotifications.splice(0, c.archivedNotifications.length - 30);
            }
        } catch (e) {}
    }

    // 4. Лечение зависших тренингов (на 99%) и застрявших сотрудников при переезде
    function checkStuckStaff() {
        try {
            if (typeof GameManager === 'undefined' || !GameManager.company || !GameManager.company.staff) return;
            var staffList = GameManager.company.staff;
            for (var i = 0; i < staffList.length; i++) {
                var s = staffList[i];
                // Если тренинг застрял почти на конце
                if (s.state === 'training' && s.trainingProgress && s.trainingProgress >= 0.98) {
                    s.trainingProgress = 1;
                    if (typeof s.finishTraining === 'function') s.finishTraining();
                    else s.state = 'idle';
                }
                // Если координаты сотрудника сбились при переезде офиса
                if (s.position && (isNaN(s.position.x) || isNaN(s.position.y))) {
                    s.position.x = 200 + (i * 40);
                    s.position.y = 200;
                }
            }
        } catch (e) {}
    }

    // 5. Сохранение и восстановление активного рыночного тренда между перезапусками
    function syncTrendBackup() {
        try {
            if (typeof GameManager === 'undefined' || !GameManager.company) return;
            var c = GameManager.company;
            if (c.activeTrend) {
                fs.writeFileSync(trendSavePath, JSON.stringify(c.activeTrend), 'utf8');
            } else if (fs.existsSync(trendSavePath)) {
                var savedTrend = JSON.parse(fs.readFileSync(trendSavePath, 'utf8'));
                if (savedTrend && savedTrend.endWeek && savedTrend.endWeek > c.currentWeek) {
                    c.activeTrend = savedTrend;
                }
            }
        } catch (e) {}
    }

    // Запуск всех исправлений
    setTimeout(injectTextFixes, 1000);
    setInterval(function () {
        cleanMemoryLeaks();
        checkStuckStaff();
        syncTrendBackup();
    }, 8000);

    console.log('[GDT MP] Патч исправления багов ванильной игры (game_fixes.js) активен!');
})(window.MyMP);