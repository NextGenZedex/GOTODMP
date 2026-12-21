window.MyMP = window.MyMP || {};

(function (MP) {
    MP.lang = 'ru';
    try {
        var saved = localStorage.getItem('gotodmp_lang');
        if (saved === 'en' || saved === 'ru') MP.lang = saved;
    } catch (e) {}

    MP.dict = {
        ru: {
            offline: '● Офлайн',
            online: '● В сети (Подключено)',
            hostActive: '● Хост активен (Порт 8080)',
            menuBtn: '⚡ Мультиплеер (GOTODMP)',
            secHost: '1. Создать комнату (Для Хоста)',
            btnHost: '🚀 Создать мир (Порт 8080)',
            secJoin: '2. Подключиться к другу (Radmin VPN / LAN)',
            ipPlaceholder: 'IP друга (например: 26.81.216.30)',
            btnJoin: '🌐 Войти в мир друга',
            secSession: '3. Управление сессией',
            btnPause: '⏸️ Синхр. Паузу',
            btnUnified: '⚖️ Единый старт ($70k)',
            btnSyncWorld: '🔄 Синхронизировать мир со всеми',
            chkAutoPause: 'Автоматически ставить паузу при выходе друга',
            tabPlayers: 'Студии',
            tabMarket: 'Рынок',
            tabCyber: 'Защита',
            tabTop: 'Топ',
            tabChat: 'Чат',
            noPlayers: 'Нет студий в сети',
            bankTitle: 'Страховой фонд:',
            bankPut: 'Внести $25,000',
            bankTake: 'Взять $25,000',
            chatPlaceholder: 'Написать в чат...'
        },
        en: {
            offline: '● Offline',
            online: '● Online (Connected)',
            hostActive: '● Host Active (Port 8080)',
            menuBtn: '⚡ Multiplayer (GOTODMP)',
            secHost: '1. Create Room (For Host)',
            btnHost: '🚀 Create World (Port 8080)',
            secJoin: '2. Join a Friend (Radmin VPN / LAN)',
            ipPlaceholder: 'Friend IP (e.g. 26.81.216.30)',
            btnJoin: '🌐 Join Friend World',
            secSession: '3. Session Settings',
            btnPause: '⏸️ Sync Pause',
            btnUnified: '⚖️ Unified Start ($70k)',
            btnSyncWorld: '🔄 Sync World With Everyone',
            chkAutoPause: 'Auto-pause game when a friend disconnects',
            tabPlayers: 'Studios',
            tabMarket: 'Market',
            tabCyber: 'Security',
            tabTop: 'Top',
            tabChat: 'Chat',
            noPlayers: 'No studios online',
            bankTitle: 'Insurance Fund:',
            bankPut: 'Deposit $25,000',
            bankTake: 'Withdraw $25,000',
            chatPlaceholder: 'Type a message...'
        }
    };

    MP.t = function (key) {
        var pack = MP.dict[MP.lang] || MP.dict.ru;
        return pack[key] || MP.dict.ru[key] || key;
    };

    MP.toggleLang = function () {
        MP.lang = (MP.lang === 'ru') ? 'en' : 'ru';
        try { localStorage.setItem('gotodmp_lang', MP.lang); } catch (e) {}
        if (MP.applyLanguage) MP.applyLanguage();
        if (document.getElementById('gdt-native-net-modal') && MP.openNativeNetworkModal) {
            MP.openNativeNetworkModal();
        }
    };
})(window.MyMP);