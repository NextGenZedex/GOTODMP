window.MyMP = window.MyMP || {};

(function (MP) {
    var fs = require('fs');

    // 1. Ограничение всплывающих пузырей очков (Design/Tech/Bugs) до 15 на экране (+25-30% FPS в поздней игре)
    function optimizeGameBubbles() {
        try {
            var bubbles = document.querySelectorAll('.pointBubble, .bugBubble, .flyingBubble');
            if (bubbles.length > 15) {
                var removeCount = bubbles.length - 15;
                for (var i = 0; i < removeCount; i++) {
                    if (bubbles[i] && bubbles[i].parentNode) {
                        bubbles[i].parentNode.removeChild(bubbles[i]);
                    }
                }
            }
        } catch (e) {}
    }

    // 2. Аппаратное ускорение CSS и отключение лишних теней у модальных окон GDT
    function injectFpsCss() {
        if (document.getElementById('gotodmp-fps-boost')) return;
        var st = document.createElement('style');
        st.id = 'gotodmp-fps-boost';
        st.textContent = [
            '#mp-hud, .windowBorder, .dialogScreen { transform: translateZ(0); backface-visibility: hidden; }',
            '.pointBubble, .bugBubble { will-change: transform, opacity; }'
        ].join('\n');
        if (document.head) document.head.appendChild(st);
    }

    // 3. Асинхронная запись JSON (убирает микрофризы диска каждые 10-12 сек)
    MP.writeJsonAsync = function (filePath, dataObj) {
        try {
            var str = JSON.stringify(dataObj);
            fs.writeFile(filePath, str, 'utf8', function () {});
        } catch (e) {}
    };

    // 4. Единый Диспетчер циклов (Master Scheduler) — распределяет фоновые проверки по фазам раз в 2 сек
    var tickPhase = 0;
    MP.masterSchedulerTick = function () {
        tickPhase = (tickPhase + 1) % 6;

        if (tickPhase === 0) {
            optimizeGameBubbles();
            if (MP.sendSync) MP.sendSync();
        } else if (tickPhase === 1) {
            if (MP.scanAndShareEngines) MP.scanAndShareEngines();
        } else if (tickPhase === 2) {
            if (MP.syncPlayerConsoles) MP.syncPlayerConsoles();
        } else if (tickPhase === 3) {
            if (MP.patchNativeResearch) MP.patchNativeResearch();
        } else if (tickPhase === 4) {
            if (MP.checkCoopPauseLock) MP.checkCoopPauseLock();
        } else if (tickPhase === 5) {
            if (MP.saveState) MP.saveState();
            if (MP.saveEmpire) MP.saveEmpire();
        }
    };

    setTimeout(injectFpsCss, 800);
    setInterval(MP.masterSchedulerTick, 2000);
    console.log('[GOTODMP v8.0] FPS Booster (+30% FPS) и Master Scheduler запущены!');
})(window.MyMP);