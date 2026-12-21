window.MyMP = window.MyMP || {};

(function (MP) {
    function hookContextMenu() {
        if (typeof UI === 'undefined') return;
        var origShow = UI._showContextMenu || UI.showContextMenu;
        if (!origShow || origShow._gotodmpHooked) return;

        var wrapped = function (items, pos) {
            if (Array.isArray(items) && typeof GameManager !== 'undefined' && GameManager.company) {
                items.push({
                    label: 'Выпустить железо / ПК...',
                    action: function () {
                        if (MP.openDevicesTreeModal) MP.openDevicesTreeModal();
                    }
                });
            }
            return origShow.apply(this, arguments);
        };
        wrapped._gotodmpHooked = true;

        if (UI._showContextMenu) UI._showContextMenu = wrapped;
        else UI.showContextMenu = wrapped;
    }

    MP.openNativeHardwareModal = function () {
        var existing = document.getElementById('gdt-native-hw-modal');
        if (existing) existing.remove();

        var overlay = document.createElement('div');
        overlay.id = 'gdt-native-hw-modal';
        overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.55);z-index:999999;display:flex;align-items:center;justify-content:center;font-family:sans-serif;';

        var win = document.createElement('div');
        win.style.cssText = 'width:540px;max-height:85vh;background:#fdfdfd;border:4px solid #f5a623;border-radius:10px;box-shadow:0 10px 35px rgba(0,0,0,0.6);display:flex;flex-direction:column;overflow:hidden;color:#333;';

        win.innerHTML = [
            '<div style="background:#fff;padding:12px 18px;border-bottom:2px solid #eee;display:flex;justify-content:space-between;align-items:center;">',
            '  <span style="font-size:18px;font-weight:bold;color:#333;">Производство железа и комплектующих</span>',
            '  <button id="gdt-hw-close" style="background:#999;color:#fff;border:none;width:28px;height:28px;border-radius:50%;font-weight:bold;cursor:pointer;font-size:14px;">✕</button>',
            '</div>',
            '<div style="padding:14px 18px;overflow-y:auto;flex:1;">',
            '  <div style="background:#f5a623;color:#fff;font-weight:bold;padding:6px 10px;border-radius:4px;margin-bottom:8px;">1. Выберите тип устройства и изученную технологию</div>',
            '  <select id="nat-hw-type" style="width:100%;padding:8px;margin-bottom:8px;border:1px solid #ccc;border-radius:4px;font-size:13px;">',
            '    <option value="mon">Игровой монитор (ЭЛТ / TN / IPS / OLED / SuperOLED)</option>',
            '    <option value="gpu">Видеокарта GPU (2D / 3D Voodoo / GDDR6 / GDDR7)</option>',
            '    <option value="cpu">Процессор CPU (8-бит / 32-бит / 7нм / 1.4нм)</option>',
            '    <option value="ssd">Накопитель SSD/HDD (Дискета / HDD / NVMe / Оптический)</option>',
            '    <option value="mb">Материнская плата (ISA / PCI-E DDR4 / DDR6)</option>',
            '    <option value="pc">Игровой ПК (Десктоп / СВО / Крио-станция)</option>',
            '    <option value="hand">Портативная консоль (Монохром / OLED / SuperOLED)</option>',
            '    <option value="vr">VR-гарнитура (Проводной / Pancake OLED / Нейро)</option>',
            '  </select>',
            '  <select id="nat-hw-tech" style="width:100%;padding:8px;margin-bottom:8px;border:1px solid #ccc;border-radius:4px;font-size:13px;"></select>',
            '  <div style="font-size:11px;color:#666;margin-bottom:8px;">* Новые матрицы и чипы изучаются в родном окне «Исследования» за ОИ.</div>',
            '  <input id="nat-hw-name" placeholder="Введите название модели (например: UltraView SuperOLED)" style="width:100%;box-sizing:border-box;padding:8px;margin-bottom:10px;border:1px solid #ccc;border-radius:4px;font-size:13px;">',
            '  <button id="nat-hw-build" style="width:100%;padding:10px;background:#4caf50;color:#fff;border:none;border-radius:5px;font-size:14px;font-weight:bold;cursor:pointer;margin-bottom:14px;">Запустить серийное производство</button>',
            '  <div style="background:#f5a623;color:#fff;font-weight:bold;padding:6px 10px;border-radius:4px;margin-bottom:8px;">2. Мировой рынок комплектующих (Игроки и ИИ-гиганты)</div>',
            '  <div id="nat-hw-market-list" style="max-height:180px;overflow-y:auto;"></div>',
            '</div>'
        ].join('\n');

        overlay.appendChild(win);
        document.body.appendChild(overlay);
        document.getElementById('gdt-hw-close').onclick = function () { overlay.remove(); };

        var typeSel = document.getElementById('nat-hw-type');
        var techSel = document.getElementById('nat-hw-tech');

        function fillTechs() {
            techSel.innerHTML = '';
            var cat = MP.hwCatalog ? MP.hwCatalog[typeSel.value] : null;
            if (!cat) return;
            for (var i = 0; i < cat.techs.length; i++) {
                var t = cat.techs[i];
                var unlocked = (MP.unlockedTechs && MP.unlockedTechs.indexOf(t.id) !== -1);
                var opt = document.createElement('option');
                opt.value = t.id;
                opt.innerText = (unlocked ? '✔ ' : '🔒 [Изучите в Исследованиях] ') + t.name + ' (Доход x' + t.mult + ')';
                if (!unlocked) opt.disabled = true;
                techSel.appendChild(opt);
            }
        }
        typeSel.onchange = fillTechs;
        fillTechs();

        document.getElementById('nat-hw-build').onclick = function () {
            var nameVal = document.getElementById('nat-hw-name').value;
            if (MP.createHardware) MP.createHardware(typeSel.value, techSel.value, nameVal);
            renderNativeMarket();
        };

        function renderNativeMarket() {
            var mBox = document.getElementById('nat-hw-market-list');
            if (!mBox) return;
            var list = MP.marketHardware || [];
            if (list.length === 0) {
                mBox.innerHTML = '<div style="color:#777;padding:6px;">На рынке пока нет выпущенных комплектующих.</div>';
                return;
            }
            var safe = MP.esc || function (s) { return s; };
            mBox.innerHTML = list.map(function (item) {
                var isAi = (item.ownerId === 'AI');
                var isMe = (item.ownerId === MP.myId);
                var btns = '';
                if (isAi && item.brandRaw) {
                    btns = '<button data-act="buyout" data-brand="' + safe(item.brandRaw) + '" style="background:#e53935;color:#fff;border:none;padding:4px 8px;border-radius:4px;cursor:pointer;margin-top:4px;font-size:11px;">Выкупить ' + safe(item.brandRaw) + ' ($2.5M)</button>';
                } else if (!isMe && !isAi) {
                    btns = '<div style="margin-top:4px;">' +
                           '<button data-act="office" data-owner="' + item.ownerId + '" data-name="' + safe(item.name) + '" style="background:#2e7d32;color:#fff;border:none;padding:4px 8px;border-radius:4px;cursor:pointer;margin-right:4px;font-size:11px;">В офис ($40k)</button>' +
                           '<button data-act="sponsor" data-owner="' + item.ownerId + '" data-name="' + safe(item.name) + '" style="background:#1976d2;color:#fff;border:none;padding:4px 8px;border-radius:4px;cursor:pointer;font-size:11px;">Лого в игре (+$35k)</button>' +
                           '</div>';
                }
                return '<div style="background:#f4f4f4;border:1px solid #ddd;border-radius:5px;padding:7px;margin-bottom:5px;">' +
                       '<b>' + safe(item.type) + ': ' + safe(item.name) + '</b> <span style="float:right;color:#e65100;font-weight:bold;">Мощь: ' + item.power + '</span><br>' +
                       '<span style="color:#555;font-size:12px;">Производитель: ' + safe(item.company) + '</span><br>' + btns + '</div>';
            }).join('');

            var bList = mBox.querySelectorAll('button');
            for (var k = 0; k < bList.length; k++) {
                bList[k].onclick = function () {
                    var a = this.getAttribute('data-act');
                    if (a === 'buyout' && MP.buyoutAiCorp) MP.buyoutAiCorp(this.getAttribute('data-brand'));
                    else if (a === 'office' && MP.buyOfficeHardware) MP.buyOfficeHardware(this.getAttribute('data-owner'), this.getAttribute('data-name'));
                    else if (a === 'sponsor' && MP.sponsorHardware) MP.sponsorHardware(this.getAttribute('data-owner'), this.getAttribute('data-name'));
                };
            }
        }
        renderNativeMarket();
    };

    setInterval(hookContextMenu, 2000);
})(window.MyMP);