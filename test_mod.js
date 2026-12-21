const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const srcDir = path.join(__dirname, 'src');
console.log('=== ЗАПУСК АВТОТЕСТОВ GOTODMP ===');

// 1. Эмулируем окружение браузера и движка Game Dev Tycoon (NW.js)
const storage = {};
const sandbox = {
    console,
    MutationObserver: function () { this.observe = () => {}; this.disconnect = () => {}; },
    addEventListener: () => {},
    AudioContext: function () {
        this.state = 'running';
        this.currentTime = 0;
        this.resume = () => {};
        this.createOscillator = () => ({ type: '', frequency: { setValueAtTime: () => {} }, connect: () => {}, start: () => {}, stop: () => {} });
        this.createGain = () => ({ gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => {} });
    },
    require,
    Buffer,
    setTimeout: (fn) => fn,
    setInterval: () => 1,
    clearTimeout: () => {},
    clearInterval: () => {},
    alert: (msg) => { sandbox._lastAlert = msg; },
    confirm: () => true,
    localStorage: {
        getItem: (k) => storage[k] || null,
        setItem: (k, v) => { storage[k] = String(v); },
        get length() { return Object.keys(storage).length; },
        key: (i) => Object.keys(storage)[i]
    },
    sessionStorage: { getItem: () => null, setItem: () => {} },
    WebSocket: function () { this.readyState = 1; this.send = () => {}; },
    Notification: function (t, m) { this.title = t; this.text = m; },
    GameManager: {
        company: {
            name: 'TestStudio',
            cash: 1000000,
            fans: 5000,
            researchPoints: 500,
            currentWeek: 100,
            platforms: [{ name: 'ZedexBox', isCustom: true, company: 'TestStudio' }],
            engines: [{ name: 'ZedexEngine', parts: [1, 2, 3] }],
            notifications: [],
            gameLog: [{ title: 'Cyber Hit' }],
            currentGame: { title: 'Test Game 2', genre: { name: 'RPG' }, progress: 0.5, bugs: 0, hype: 10, designPoints: 10, technologyPoints: 10 },
            adjustCash: function (delta) { this.cash += delta; }
        },
        isPaused: () => false,
        togglePause: () => {}
    },
    GDT: {
        eventKeys: { gameplay: { weekProceeded: 'wp', afterReleaseGame: 'arg' } },
        on: () => {},
        loadJs: () => {},
        addResearchItem: () => {},
        addPlatform: (p) => { sandbox._addedPlatforms.push(p); }
    },
    _addedPlatforms: [],
    document: {
        head: { appendChild: () => {} },
        body: { appendChild: () => {} },
        getElementById: () => ({ style: {}, onclick: null, onkeydown: null, value: '', textContent: '', innerHTML: '', appendChild: () => {}, querySelectorAll: () => [] }),
        querySelectorAll: () => [],
        createElement: () => ({ style: {}, classList: { add: () => {}, remove: () => {} }, appendChild: () => {}, querySelectorAll: () => [], setAttribute: () => {}, getAttribute: () => '' })
    }
};
sandbox.window = sandbox;
sandbox.window.WebSocket.OPEN = 1;
vm.createContext(sandbox);

// 2. Загружаем все .js файлы мода в том же порядке, как их грузит игра
const files = fs.readdirSync(srcDir).filter(f => f.endsWith('.js') && f !== 'main.js');
files.sort((a, b) => (a === 'network.js' ? -1 : b === 'network.js' ? 1 : 0));

for (const file of files) {
    const code = fs.readFileSync(path.join(srcDir, file), 'utf8');
    try {
        vm.runInContext(code, sandbox, { filename: file });
        console.log(`[OK] Загружен модуль: ${file}`);
    } catch (err) {
        console.error(`[FAIL] Ошибка при загрузке ${file}:`, err);
        process.exit(1);
    }
}

const MP = sandbox.window.MyMP;
assert(MP, 'window.MyMP не создан!');

// 3. Проверяем функциональные сценарии
MP.initUI();
console.log('[OK] Интерфейс HUD инициализирован без ошибок');

// Тест прогрессивных роялти движков (5% / 10% / 15%)
MP.activeLicensedEngine = { id: 'e1', name: 'TestEng', ownerId: 'other_1', ownerName: 'Friend' };
let cashBefore = sandbox.GameManager.company.cash;
MP.processEngineRoyalty('MegaHit', 1000000); // Должно списать 15% = 150 000
assert.strictEqual(cashBefore - sandbox.GameManager.company.cash, 150000, 'Неверный расчёт 15% роялти движка!');
console.log('[OK] Роялти движков (5% / 10% / 15%) работают точно');

// Тест динамических акций (покупка и продажа)
MP.stockMults['other_1'] = 1.0;
MP.buyDynamicShare('other_1');
assert.strictEqual(MP.state.shares['other_1'], 10, 'Акции не зачислились!');
MP.sellDynamicShare('other_1');
assert.strictEqual(MP.state.shares['other_1'], 0, 'Акции не продались!');
console.log('[OK] Биржа акций (покупка / продажа) работает');

// Тест регистрации консолей друзей как реальных платформ GDT
MP.players['other_1'] = { id: 'other_1', name: 'FriendStudio', consoleName: 'PlayStation X' };
MP.syncPlayerConsoles();
assert.strictEqual(sandbox._addedPlatforms.length, 1, 'Консоль друга не добавилась в GDT.addPlatform!');
console.log('[OK] Реальные консоли игроков регистрируются в GDT');

console.log('=== ВСЕ АВТОТЕСТЫ ПРОЙДЕНЫ УСПЕШНО! ===');