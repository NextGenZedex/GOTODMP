window.MyMP = window.MyMP || {};

(function (MP) {
    var tr = function (k) { return MP.t ? MP.t(k) : k; };

    function injectMenuButton() {
        if (document.getElementById('gotodmp-native-menu-btn')) return;
        var candidates = document.querySelectorAll('.orangeButton, .windowButton, button');
        for (var i = 0; i < candidates.length; i++) {
            var el = candidates[i];
            if (!el.textContent) continue;
            var txt = el.textContent.trim();
            if ((txt === 'Моды' || txt === 'Mods' || txt === 'Рекорды' || txt === 'Highscores' || txt === 'Настройки' || txt === 'Settings') && el.offsetHeight >= 25 && el.offsetHeight <= 65 && el.offsetWidth >= 150) {
                var targetBtn = el;
                if (targetBtn.parentElement && targetBtn.parentElement.offsetHeight >= 30 && targetBtn.parentElement.offsetHeight <= 70 && targetBtn.parentElement.children.length === 1) {
                    targetBtn = targetBtn.parentElement;
                }
                var mpBtn = targetBtn.cloneNode(true);
                mpBtn.id = 'gotodmp-native-menu-btn';
                mpBtn.textContent = tr('menuBtn');
                mpBtn.style.marginTop = '6px';
                mpBtn.style.marginBottom = '6px';
                mpBtn.onclick = function (e) { e.preventDefault(); e.stopPropagation(); MP.openNativeNetworkModal(); };
                if (targetBtn.parentNode) targetBtn.parentNode.insertBefore(mpBtn, targetBtn.nextSibling);
                break;
            }
        }
    }
    MP.openNativeNetworkModal = function () {
        var existing = document.getElementById('gdt-native-net-modal');
        if (existing) existing.remove();
        var lastIp = 'localhost';
        try { if (localStorage.getItem('gotodmp_last_ip')) lastIp = localStorage.getItem('gotodmp_last_ip'); } catch (e) {}

        var isOnline = (MP.socket && MP.socket.readyState === 1);
        var isHost = Boolean(MP.server);
        var statusText = isHost ? tr('hostActive') : (isOnline ? tr('online') : tr('offline'));
        var statusColor = (isHost || isOnline) ? '#66bb6a' : '#ef5350';

        var overlay = document.createElement('div');
        overlay.id = 'gdt-native-net-modal';
        overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(8,11,18,0.78);backdrop-filter:blur(4px);z-index:999999;display:flex;align-items:center;justify-content:center;font-family:"Segoe UI",system-ui,sans-serif;';

        var win = document.createElement('div');
        win.style.cssText = 'width:470px;max-width:94vw;background:linear-gradient(160deg,#121722,#1b2333);border:1px solid rgba(100,181,246,0.35);border-radius:14px;box-shadow:0 20px 50px rgba(0,0,0,0.85);overflow:hidden;color:#f0f4f8;';

        win.innerHTML = [
            '<div style="background:linear-gradient(90deg,#171e2c,#222d42);padding:14px 18px;border-bottom:1px solid rgba(255,255,255,0.08);display:flex;justify-content:space-between;align-items:center;">',
            '  <div><span style="font-size:16px;font-weight:bold;color:#64b5f6;">⚡ GOTODMP <span style="color:#fff;">v8.0</span></span> <span id="nat-net-stat" style="font-size:12px;font-weight:600;margin-left:8px;color:' + statusColor + ';">' + statusText + '</span></div>',
            '  <div><button id="gdt-net-lang" style="background:#263247;color:#90caf9;border:1px solid #374763;padding:4px 8px;border-radius:6px;font-weight:bold;cursor:pointer;font-size:11px;margin-right:6px;">🌐 ' + (MP.lang || 'ru').toUpperCase() + '</button><button id="gdt-net-close" style="background:rgba(255,255,255,0.1);color:#cfd8dc;border:none;width:28px;height:28px;border-radius:50%;font-weight:bold;cursor:pointer;font-size:13px;">✕</button></div>',
            '</div>',
            '<div style="padding:16px 18px;display:flex;flex-direction:column;gap:12px;">',
            '  <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:12px;">',
            '    <div style="font-size:11px;text-transform:uppercase;color:#90caf9;font-weight:bold;margin-bottom:8px;">' + tr('secHost') + '</div>',
            '    <button id="nat-btn-host" style="width:100%;padding:10px;background:linear-gradient(90deg,#2e7d32,#43a047);color:#fff;border:none;border-radius:7px;font-size:13px;font-weight:bold;cursor:pointer;">' + tr('btnHost') + '</button>',
            '  </div>',
            '  <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:12px;">',
            '    <div style="font-size:11px;text-transform:uppercase;color:#90caf9;font-weight:bold;margin-bottom:8px;">' + tr('secJoin') + '</div>',
            '    <div style="display:flex;gap:6px;margin-bottom:8px;"><input id="nat-mp-ip" value="' + lastIp + '" placeholder="' + tr('ipPlaceholder') + '" style="flex:1;padding:9px 10px;background:#0b0f17;border:1px solid #323e54;color:#fff;border-radius:7px;font-size:13px;"><button id="nat-btn-copyip" style="padding:0 12px;background:#263247;color:#90caf9;border:1px solid #374763;border-radius:7px;cursor:pointer;">📋</button></div>',
            '    <button id="nat-btn-join" style="width:100%;padding:10px;background:linear-gradient(90deg,#1565c0,#1e88e5);color:#fff;border:none;border-radius:7px;font-size:13px;font-weight:bold;cursor:pointer;">' + tr('btnJoin') + '</button>',
            '  </div>',
            '  <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:12px;">',
            '    <div style="font-size:11px;text-transform:uppercase;color:#90caf9;font-weight:bold;margin-bottom:8px;">' + tr('secSession') + '</div>',
            '    <div style="display:flex;gap:8px;margin-bottom:8px;"><button id="nat-btn-pause" style="flex:1;padding:8px;background:#ef6c00;color:#fff;border:none;border-radius:7px;font-size:12px;font-weight:bold;cursor:pointer;">' + tr('btnPause') + '</button><button id="nat-btn-unified" style="flex:1;padding:8px;background:#c62828;color:#fff;border:none;border-radius:7px;font-size:12px;font-weight:bold;cursor:pointer;">' + tr('btnUnified') + '</button></div>',
            '    <button id="nat-btn-sendsave" style="width:100%;padding:8px;background:linear-gradient(90deg,#6a1b9a,#8e24aa);color:#fff;border:none;border-radius:7px;font-size:12px;font-weight:bold;cursor:pointer;margin-bottom:10px;">' + tr('btnSyncWorld') + '</button>',
            '    <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12px;color:#cfd8dc;"><input type="checkbox" id="nat-chk-autopause" ' + (MP.autoPauseOnLeave !== false ? 'checked' : '') + '><span>' + tr('chkAutoPause') + '</span></label>',
            '  </div>',
            '</div>'
        ].join('\n');
        overlay.appendChild(win);
        document.body.appendChild(overlay);
        overlay.onclick = function (e) { if (e.target === overlay) overlay.remove(); };
        document.getElementById('gdt-net-close').onclick = function () { overlay.remove(); };
        document.getElementById('gdt-net-lang').onclick = function () { if (MP.toggleLang) MP.toggleLang(); };
        document.getElementById('nat-btn-copyip').onclick = function () { var i = document.getElementById('nat-mp-ip'); if (i) { i.select(); try { document.execCommand('copy'); } catch (e) {} } };
        document.getElementById('nat-btn-host').onclick = function () { if (MP.startHost) MP.startHost(8080); var s = document.getElementById('nat-net-stat'); if (s) { s.textContent = tr('hostActive'); s.style.color = '#66bb6a'; } };
        document.getElementById('nat-btn-join').onclick = function () { var v = document.getElementById('nat-mp-ip').value.trim() || 'localhost'; try { localStorage.setItem('gotodmp_last_ip', v); } catch (e) {} if (MP.connect) MP.connect(v, 8080); overlay.remove(); };
        document.getElementById('nat-btn-pause').onclick = function () { var p = typeof GameManager.isPaused === 'function' ? GameManager.isPaused() : false; MP.send({ type: 'global_event', event: 'sync_speed', paused: p }); };
        document.getElementById('nat-btn-unified').onclick = function () { if (!MP.server) return alert('Host only!'); MP.send({ type: 'global_event', event: 'unified_start' }); };
        var sBtn = document.getElementById('nat-btn-sendsave'); if (sBtn) sBtn.onclick = function () { if (MP.broadcastSaveSnapshot) MP.broadcastSaveSnapshot(); };
        document.getElementById('nat-chk-autopause').onchange = function () { MP.autoPauseOnLeave = this.checked; };
    };

        if (typeof UI !== 'undefined' && typeof UI.togglePauseMenu === 'function' && !UI.togglePauseMenu._gotodmpHooked) {
        var origPause = UI.togglePauseMenu;
        UI.togglePauseMenu = function () {
            var res = origPause.apply(this, arguments);
            setTimeout(injectMenuButton, 50);
            return res;
        };
        UI.togglePauseMenu._gotodmpHooked = true;
    }
    setTimeout(injectMenuButton, 1500);
})(window.MyMP);