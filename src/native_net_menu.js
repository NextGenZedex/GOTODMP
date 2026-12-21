window.MyMP = window.MyMP || {};

(function (MP) {
    function injectMenuButton() {
        if (document.getElementById('gotodmp-native-menu-btn')) return;

        // Ищем оранжевую кнопку в меню паузы (по словам "Моды", "Рекорды" или "Настройки")
        var candidates = document.querySelectorAll('.orangeButton, .windowButton, button');
        for (var i = 0; i < candidates.length; i++) {
            var el = candidates[i];
            if (!el.textContent) continue;
            var txt = el.textContent.trim();
            // Проверяем, что это именно кнопка главного меню паузы (небольшой текст и подходящий размер)
            if ((txt === 'Моды' || txt === 'Mods' || txt === 'Рекорды' || txt === 'Highscores' || txt === 'Настройки' || txt === 'Settings') && el.offsetHeight >= 25 && el.offsetHeight <= 65 && el.offsetWidth >= 150) {
                var targetBtn = el;
                // Если текст лежит внутри дочернего элемента, поднимаемся к самой кнопке
                if (targetBtn.parentElement && targetBtn.parentElement.offsetHeight >= 30 && targetBtn.parentElement.offsetHeight <= 70 && targetBtn.parentElement.children.length === 1) {
                    targetBtn = targetBtn.parentElement;
                }

                var mpBtn = targetBtn.cloneNode(true);
                mpBtn.id = 'gotodmp-native-menu-btn';
                mpBtn.innerText = 'Мультиплеер (GOTODMP)';
                mpBtn.style.marginTop = '6px';
                mpBtn.style.marginBottom = '6px';
                mpBtn.onclick = function (e) {
                    e.preventDefault();
                    e.stopPropagation();
                    MP.openNativeNetworkModal();
                };

                if (targetBtn.parentNode) {
                    targetBtn.parentNode.insertBefore(mpBtn, targetBtn.nextSibling);
                }
                break;
            }
        }
    }

    MP.openNativeNetworkModal = function () {
        var existing = document.getElementById('gdt-native-net-modal');
        if (existing) existing.remove();

        var lastIp = 'localhost';
        try { if (localStorage.getItem('gotodmp_last_ip')) lastIp = localStorage.getItem('gotodmp_last_ip'); } catch (e) {}

        var statusText = (MP.socket && MP.socket.readyState === 1) ? '● В сети (Подключено)' : '● Офлайн';
        var statusColor = (MP.socket && MP.socket.readyState === 1) ? '#2e7d32' : '#d32f2f';

        var overlay = document.createElement('div');
        overlay.id = 'gdt-native-net-modal';
        overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.6);z-index:999999;display:flex;align-items:center;justify-content:center;font-family:sans-serif;';

        var win = document.createElement('div');
        win.style.cssText = 'width:480px;background:#fdfdfd;border:4px solid #f5a623;border-radius:10px;box-shadow:0 10px 35px rgba(0,0,0,0.65);overflow:hidden;color:#333;';

        win.innerHTML = [
            '<div style="background:#fff;padding:12px 18px;border-bottom:2px solid #eee;display:flex;justify-content:space-between;align-items:center;">',
            '  <div><span style="font-size:18px;font-weight:bold;color:#333;">Мультиплеер GOTODMP</span> <span id="nat-net-stat" style="font-size:12px;font-weight:bold;margin-left:8px;color:' + statusColor + ';">' + statusText + '</span></div>',
            '  <button id="gdt-net-close" style="background:#999;color:#fff;border:none;width:28px;height:28px;border-radius:50%;font-weight:bold;cursor:pointer;font-size:14px;">✕</button>',
            '</div>',
            '<div style="padding:16px 18px;">',
            '  <div style="background:#f5a623;color:#fff;font-weight:bold;padding:6px 10px;border-radius:4px;margin-bottom:8px;">1. Создать сервер (для Хоста)</div>',
            '  <button id="nat-btn-host" style="width:100%;padding:10px;background:#4caf50;color:#fff;border:none;border-radius:5px;font-size:14px;font-weight:bold;cursor:pointer;margin-bottom:14px;">Создать мир (Порт 8080)</button>',
            '  <div style="background:#f5a623;color:#fff;font-weight:bold;padding:6px 10px;border-radius:4px;margin-bottom:8px;">2. Подключиться к другу (Radmin VPN / Локальная сеть)</div>',
            '  <input id="nat-mp-ip" value="' + lastIp + '" placeholder="Введите IP друга (например: 26.xxx.xxx.xxx)" style="width:100%;box-sizing:border-box;padding:8px;margin-bottom:8px;border:1px solid #ccc;border-radius:4px;font-size:13px;">',
            '  <button id="nat-btn-join" style="width:100%;padding:10px;background:#2196f3;color:#fff;border:none;border-radius:5px;font-size:14px;font-weight:bold;cursor:pointer;margin-bottom:14px;">Войти в мир друга</button>',
            '  <div style="background:#f5a623;color:#fff;font-weight:bold;padding:6px 10px;border-radius:4px;margin-bottom:8px;">3. Настройки сессии</div>',
            '  <div style="display:flex;gap:8px;margin-bottom:10px;">',
            '    <button id="nat-btn-pause" style="flex:1;padding:8px;background:#ef6c00;color:#fff;border:none;border-radius:4px;font-weight:bold;cursor:pointer;">Синхр. Паузу</button>',
            '    <button id="nat-btn-unified" style="flex:1;padding:8px;background:#e53935;color:#fff;border:none;border-radius:4px;font-weight:bold;cursor:pointer;">Единый старт ($70k)</button></div><div style="margin-bottom:10px;"><button id="nat-btn-sendsave" style="width:100%;padding:8px;background:#6a1b9a;color:#fff;border:none;border-radius:4px;font-weight:bold;cursor:pointer;">Принудительно синхронизировать мир со всеми</button>',
            '  </div>',
            '  <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:13px;color:#444;">',
            '    <input type="checkbox" id="nat-chk-autopause" ' + (MP.autoPauseOnLeave !== false ? 'checked' : '') + ' style="width:16px;height:16px;">',
            '    <span>Автоматически ставить игру на паузу при вылете друга</span>',
            '  </label>',
            '</div>'
        ].join('\n');

        overlay.appendChild(win);
        document.body.appendChild(overlay);

        document.getElementById('gdt-net-close').onclick = function () { overlay.remove(); };

        document.getElementById('nat-btn-host').onclick = function () {
            if (MP.startHost) MP.startHost(8080);
            var st = document.getElementById('nat-net-stat');
            if (st) { st.innerText = '● Хост запущен (Порт 8080)'; st.style.color = '#2e7d32'; }
        };

        document.getElementById('nat-btn-join').onclick = function () {
            var valIp = document.getElementById('nat-mp-ip').value.trim() || 'localhost';
            try { localStorage.setItem('gotodmp_last_ip', valIp); } catch (e) {}
            if (MP.connect) MP.connect(valIp, 8080);
            overlay.remove();
        };

        document.getElementById('nat-btn-pause').onclick = function () {
            var p = typeof GameManager.isPaused === 'function' ? GameManager.isPaused() : false;
            MP.send({ type: 'global_event', event: 'sync_speed', paused: p });
        };

        document.getElementById('nat-btn-unified').onclick = function () {
            if (!MP.server) return alert('Запустить Единый старт может только создатель комнаты (Хост)!');
            if (!confirm('Начать Единый старт? Страховой фонд обнулится, а все игроки получат ровно $70,000!')) return;
            MP.send({ type: 'global_event', event: 'unified_start' });
        };

        var sBtn = document.getElementById('nat-btn-sendsave'); if (sBtn) sBtn.onclick = function() { if (MP.broadcastSaveSnapshot) MP.broadcastSaveSnapshot(); };
        document.getElementById('nat-chk-autopause').onchange = function () {
            MP.autoPauseOnLeave = this.checked;
        };
    };

    // Отслеживаем открытие меню паузы в реальном времени через MutationObserver
    var obs = new MutationObserver(function () { injectMenuButton(); });
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });
    setTimeout(function () {
        try {
            if (sessionStorage.getItem('gotodmp_world_synced') === '1' && localStorage.getItem('gotodmp_last_ip')) {
                var savedIp = localStorage.getItem('gotodmp_last_ip');
                if (savedIp && savedIp !== 'localhost' && MP.connect) {
                    MP.connect(savedIp, 8080);
                }
            }
        } catch (e) {}
    }, 2500);

    setInterval(injectMenuButton, 1500);
})(window.MyMP);