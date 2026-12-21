window.MyMP = window.MyMP || {};

(function (MP) {
    function hookGameConceptWindow() {
        var headers = document.querySelectorAll('#gameConceptWindow, .windowTitle, h1, h2, h3');
        for (var i = 0; i < headers.length; i++) {
            var el = headers[i];
            var tTrim = el.textContent ? el.textContent.trim() : ''; if ((el.id === 'gameConceptWindow') || (el.children.length === 0 && (tTrim === 'Концепт игры' || tTrim === 'Game Concept'))) {
                var win = el.parentElement;
                while (win && win.offsetWidth < 350 && win.parentElement) {
                    win = win.parentElement;
                }
                if (!win || win.querySelector('#gotodmp-concept-switcher')) return;

                var nativeWrap = document.createElement('div');
                nativeWrap.id = 'gotodmp-native-game-wrap';
                while (win.firstChild) {
                    nativeWrap.appendChild(win.firstChild);
                }

                var switcher = document.createElement('div');
                switcher.id = 'gotodmp-concept-switcher';
                switcher.style.cssText = 'display:flex;gap:6px;padding:8px 14px;background:#fff3e0;border-bottom:2px solid #f5a623;justify-content:center;align-items:center;';
                switcher.innerHTML = [
                    '<button id="sw-mode-game" style="padding:6px 12px;background:#f5a623;color:#fff;border:none;border-radius:5px;font-weight:bold;cursor:pointer;font-size:12px;">Игра</button>',
                    '<button id="sw-mode-dev" style="padding:6px 12px;background:#e0e0e0;color:#333;border:none;border-radius:5px;font-weight:bold;cursor:pointer;font-size:12px;">PC Tycoon (Железо)</button>',
                    '<button id="sw-open-tree" style="padding:6px 12px;background:#1565c0;color:#fff;border:none;border-radius:5px;font-weight:bold;cursor:pointer;font-size:12px;">Дерево R&D</button>'
                ].join('');

                var devBuilderWrap = document.createElement('div');
                devBuilderWrap.id = 'gotodmp-dev-builder-wrap';
                devBuilderWrap.style.cssText = 'display:none;padding:12px 18px;color:#333;font-family:sans-serif;max-height:76vh;overflow-y:auto;';

                win.appendChild(switcher);
                win.appendChild(nativeWrap);
                win.appendChild(devBuilderWrap);

                var btnGame = document.getElementById('sw-mode-game');
                var btnDev = document.getElementById('sw-mode-dev');
                var btnTree = document.getElementById('sw-open-tree');

                btnGame.onclick = function () {
                    nativeWrap.style.display = 'block';
                    devBuilderWrap.style.display = 'none';
                    btnGame.style.background = '#f5a623'; btnGame.style.color = '#fff';
                    btnDev.style.background = '#e0e0e0'; btnDev.style.color = '#333';
                };

                btnDev.onclick = function () {
                    nativeWrap.style.display = 'none';
                    devBuilderWrap.style.display = 'block';
                    btnDev.style.background = '#f5a623'; btnDev.style.color = '#fff';
                    btnGame.style.background = '#e0e0e0'; btnGame.style.color = '#333';
                    if (MP.refreshDeviceBuilder) MP.refreshDeviceBuilder();
                };

                btnTree.onclick = function () {
                    if (MP.openDevicesTreeModal) MP.openDevicesTreeModal();
                };
                MP.refreshDeviceBuilder = function () {
                    var box = document.getElementById('gotodmp-dev-builder-wrap');
                    if (!box || !MP.devicesTree) return;
                    var curKey = box.getAttribute('data-devkey') || 'cpu';
                    var dev = MP.devicesTree[curKey];

                    var optsHtml = '';
                    for (var k in MP.devicesTree) {
                        optsHtml += '<option value="' + k + '" ' + (k === curKey ? 'selected' : '') + '>' + MP.devicesTree[k].name + '</option>';
                    }

                    var designOpts = '';
                    for (var d = 0; d < dev.designs.length; d++) {
                        designOpts += '<option value="' + d + '">' + dev.designs[d] + '</option>';
                    }

                    var slotsHtml = '';
                    for (var s = 0; s < dev.slots.length; s++) {
                        var slot = dev.slots[s];
                        var nodeOpts = '';
                        for (var n = 0; n < slot.nodes.length; n++) {
                            var nd = slot.nodes[n];
                            var unl = (MP.unlockedDevNodes && MP.unlockedDevNodes.indexOf(nd.id) !== -1);
                            nodeOpts += '<option value="' + nd.id + '" ' + (!unl ? 'disabled' : '') + '>' + (unl ? '✔ ' : '🔒 ') + nd.name + ' (+' + nd.power + ' pts)</option>';
                        }
                        slotsHtml += '<div style="margin-bottom:7px;"><div style="font-size:11px;font-weight:bold;color:#444;">' + slot.title + ':</div><select class="dev-slot-sel" data-slot="' + slot.key + '" style="width:100%;padding:6px;border:1px solid #bbb;border-radius:4px;font-size:12px;">' + nodeOpts + '</select></div>';
                    }

                    box.innerHTML = [
                        '<div style="display:flex;gap:8px;margin-bottom:8px;">',
                        '  <input id="dev-title-inp" placeholder="Модель (напр. Core i9-9900K)" style="flex:2;padding:7px;border:1px solid #bbb;border-radius:4px;font-size:13px;">',
                        '  <select id="dev-cat-sel" style="flex:1;padding:7px;border:1px solid #1976d2;background:#e3f2fd;border-radius:4px;font-weight:bold;font-size:12px;">' + optsHtml + '</select>',
                        '</div>',
                        '<div style="margin-bottom:8px;"><div style="font-size:11px;font-weight:bold;color:#444;">Дизайн и корпус:</div><select id="dev-design-sel" style="width:100%;padding:6px;border:1px solid #bbb;border-radius:4px;font-size:12px;">' + designOpts + '</select></div>',
                        slotsHtml,
                        '<div style="background:#f5f5f5;padding:8px;border-radius:6px;border:1px solid #ddd;margin:8px 0;">',
                        '  <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;"><span>Разгон (+OC): <b id="dev-oc-val">0%</b></span><span>Цена: <b id="dev-price-val">$500</b></span></div>',
                        '  <div style="display:flex;gap:10px;"><input id="dev-oc-range" type="range" min="0" max="50" value="0" style="flex:1;"><input id="dev-price-range" type="range" min="150" max="2500" step="50" value="500" style="flex:1;"></div>',
                        '  <div id="dev-live-stats" style="margin-top:6px;font-size:12px;color:#1b5e20;font-weight:bold;text-align:center;"></div>',
                        '</div>',
                        '<button id="dev-launch-btn" style="width:100%;padding:10px;background:#2e7d32;color:#fff;border:none;border-radius:5px;font-size:14px;font-weight:bold;cursor:pointer;">Запустить производство и тест</button>'
                    ].join('\n');

                    function updateLivePreview() {
                        var oc = parseInt(document.getElementById('dev-oc-range').value, 10);
                        var pr = parseInt(document.getElementById('dev-price-range').value, 10);
                        var dIdx = parseInt(document.getElementById('dev-design-sel').value, 10);
                        document.getElementById('dev-oc-val').innerText = '+' + oc + '%';
                        document.getElementById('dev-price-val').innerText = '$' + pr;

                        var pwr = 0, tdp = 0, mult = 1.0;
                        var sels = box.querySelectorAll('.dev-slot-sel');
                        for (var x = 0; x < sels.length; x++) {
                            var sKey = sels[x].getAttribute('data-slot');
                            var nId = sels[x].value;
                            for (var s = 0; s < dev.slots.length; s++) {
                                if (dev.slots[s].key === sKey) {
                                    for (var n = 0; n < dev.slots[s].nodes.length; n++) {
                                        if (dev.slots[s].nodes[n].id === nId) {
                                            pwr += dev.slots[s].nodes[n].power;
                                            tdp += (dev.slots[s].nodes[n].tdp || 10);
                                            mult += (dev.slots[s].nodes[n].mult - 1.0);
                                        }
                                    }
                                }
                            }
                        }
                        pwr = Math.floor(pwr * (1 + oc / 100));
                        tdp = Math.floor(tdp * (1 + (oc * 1.4) / 100));
                        var eraM = MP.getEraMult ? MP.getEraMult() : 1.0; var cost = Math.floor(dev.baseCost * (1 + (mult - 1) * 0.45) * (1 + dIdx * 0.08) * eraM);
                        document.getElementById('dev-live-stats').innerText = 'Мощь: ' + pwr + ' pts | TDP: ' + tdp + 'W | Бюджет: ' + MP.fmtMoney(cost);
                    }

                    document.getElementById('dev-cat-sel').onchange = function () { box.setAttribute('data-devkey', this.value); MP.refreshDeviceBuilder(); };
                    document.getElementById('dev-oc-range').oninput = updateLivePreview;
                    document.getElementById('dev-price-range').oninput = updateLivePreview;
                    document.getElementById('dev-design-sel').onchange = updateLivePreview;
                    var allSels = box.querySelectorAll('.dev-slot-sel');
                    for (var z = 0; z < allSels.length; z++) allSels[z].onchange = updateLivePreview;
                    updateLivePreview();

                    document.getElementById('dev-launch-btn').onclick = function () {
                        var chosen = {};
                        var sels = box.querySelectorAll('.dev-slot-sel');
                        for (var x = 0; x < sels.length; x++) chosen[sels[x].getAttribute('data-slot')] = sels[x].value;
                        if (MP.buildCustomDevice) MP.buildCustomDevice(curKey, chosen, document.getElementById('dev-title-inp').value, parseInt(document.getElementById('dev-design-sel').value, 10), document.getElementById('dev-oc-range').value, document.getElementById('dev-price-range').value);
                    };
                };
                break;
            }
        }
    }
    MP.openDevicesTreeModal = function () {
        var old = document.getElementById('gotodmp-tree-modal');
        if (old) old.remove();

        var overlay = document.createElement('div');
        overlay.id = 'gotodmp-tree-modal';
        overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.75);z-index:1000000;display:flex;align-items:center;justify-content:center;font-family:sans-serif;';

        var modal = document.createElement('div');
        modal.style.cssText = 'width:860px;max-width:96vw;max-height:90vh;background:#121722;border:3px solid #f5a623;border-radius:10px;color:#fff;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 15px 40px rgba(0,0,0,0.85);';

        modal.innerHTML = [
            '<div style="padding:12px 18px;background:#0d111a;border-bottom:1px solid #2d3748;display:flex;justify-content:space-between;align-items:center;">',
            '  <div><b style="font-size:17px;color:#f5a623;">Дерево технологий PC Tycoon 2</b> <span id="tree-cur-year" style="margin-left:10px;color:#90caf9;font-size:13px;"></span></div>',
            '  <button id="tree-close-btn" style="background:#e53935;color:#fff;border:none;width:28px;height:28px;border-radius:50%;font-weight:bold;cursor:pointer;">X</button>',
            '</div>',
            '<div id="tree-tabs-bar" style="display:flex;background:#171d2b;border-bottom:1px solid #2d3748;padding:6px;gap:6px;overflow-x:auto;"></div>',
            '<div id="tree-canvas-body" style="padding:16px;overflow-y:auto;flex:1;"></div>'
        ].join('\n');

        overlay.appendChild(modal);
        document.body.appendChild(overlay);
        document.getElementById('tree-close-btn').onclick = function () { overlay.remove(); };

        var activeCat = 'cpu';
        var tabsBar = document.getElementById('tree-tabs-bar');
        for (var k in MP.devicesTree) {
            (function (key) {
                var b = document.createElement('button');
                b.innerText = MP.devicesTree[key].name;
                b.style.cssText = 'padding:6px 12px;border:none;border-radius:5px;cursor:pointer;font-weight:bold;font-size:12px;background:' + (key === activeCat ? '#f5a623' : '#263042') + ';color:#fff;';
                b.onclick = function () {
                    activeCat = key;
                    var allB = tabsBar.querySelectorAll('button');
                    for (var z = 0; z < allB.length; z++) allB[z].style.background = '#263042';
                    b.style.background = '#f5a623';
                    MP.renderDevicesTreeModal();
                };
                tabsBar.appendChild(b);
            })(k);
        }
        MP.renderDevicesTreeModal = function () {
            var body = document.getElementById('tree-canvas-body');
            var yrEl = document.getElementById('tree-cur-year');
            if (!body) return;
            var curYear = MP.getGameYear ? MP.getGameYear() : 1979;
            if (yrEl) yrel.textContent = 'Текущий год: ' + curYear + ' г.';

            var dev = MP.devicesTree[activeCat];
            var html = '';

            for (var s = 0; s < dev.slots.length; s++) {
                var slot = dev.slots[s];
                html += '<div style="margin-bottom:18px;background:#1a2130;padding:12px;border-radius:8px;border:1px solid #2d3748;">';
                html += '<div style="font-weight:bold;color:#90caf9;margin-bottom:10px;font-size:13px;">Ветка: ' + slot.title + '</div>';
                html += '<div style="display:flex;align-items:center;gap:8px;overflow-x:auto;padding-bottom:6px;">';

                for (var n = 0; n < slot.nodes.length; n++) {
                    var nd = slot.nodes[n];
                    var unlocked = (MP.unlockedDevNodes && MP.unlockedDevNodes.indexOf(nd.id) !== -1);
                    var costInfo = MP.getDevNodeCost ? MP.getDevNodeCost(nd) : { rp: nd.rp, ahead: 0 };
                    var isFuture = (costInfo.ahead > 0);

                    var borderCol = unlocked ? '#4caf50' : (isFuture ? '#ef5350' : '#42a5f5');
                    var bgCol = unlocked ? '#1b3320' : '#101520';

                    html += '<div style="min-width:155px;background:' + bgCol + ';border:2px solid ' + borderCol + ';border-radius:7px;padding:8px;text-align:center;">';
                    html += '<div style="font-weight:bold;font-size:12px;margin-bottom:4px;">' + nd.name + '</div>';
                    html += '<div style="font-size:11px;color:#b0bec5;margin-bottom:6px;">Год: <b>' + nd.year + ' г.</b> | +' + nd.power + ' pts</div>';

                    if (unlocked) {
                        html += '<div style="color:#66bb6a;font-size:11px;font-weight:bold;">✔ Изучено</div>';
                    } else {
                        var btnBg = isFuture ? '#e53935' : '#2e7d32';
                        var btnTxt = isFuture ? ('Прорыв: ' + costInfo.rp + ' ОИ') : ('Изучить: ' + costInfo.rp + ' ОИ');
                        html += '<button data-nodeid="' + nd.id + '" style="background:' + btnBg + ';color:#fff;border:none;padding:5px 8px;border-radius:4px;cursor:pointer;font-size:11px;font-weight:bold;width:100%;">' + btnTxt + '</button>';
                    }
                    html += '</div>';

                    if (n < slot.nodes.length - 1) {
                        html += '<div style="color:#f5a623;font-size:18px;font-weight:bold;">➔</div>';
                    }
                }
                html += '</div></div>';
            }

            body.innerHTML = html;
            var nBtns = body.querySelectorAll('button');
            for (var bIdx = 0; bIdx < nBtns.length; bIdx++) {
                nBtns[bIdx].onclick = function () {
                    if (MP.unlockDevNode) MP.unlockDevNode(this.getAttribute('data-nodeid'));
                };
            }
        };

        MP.renderDevicesTreeModal();
    };

    var obs = new MutationObserver(function () { hookGameConceptWindow(); });
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });
    setInterval(hookGameConceptWindow, 1500);
})(window.MyMP);