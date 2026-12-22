window.MyMP = window.MyMP || {};

window.MyMP.devicesTree = {
    'cpu': {
        name: 'Процессор (CPU)', baseCost: 130000, baseIncome: 38000,
        designs: ['Классик (PGA)', 'Безножковый (LGA)', 'Игровой с гравировкой', 'Квантовый кристалл'],
        slots: [
            { key: 'arch', title: 'Архитектура и техпроцесс', nodes: [
                { id: 'cpu_a1', name: '8-бит / 1000 нм', year: 1979, rp: 0, power: 2, tdp: 15, mult: 1.0 },
                { id: 'cpu_a2', name: '32-бит / 130 нм', year: 1987, rp: 25, power: 5, tdp: 45, mult: 1.4 },
                { id: 'cpu_a3', name: '64-бит / 14 нм (4 ядра)', year: 1995, rp: 55, power: 9, tdp: 85, mult: 1.9 },
                { id: 'cpu_a4', name: '3D-Кэш / 3 нм (16 ядер)', year: 2003, rp: 95, power: 14, tdp: 120, mult: 2.5 },
                { id: 'cpu_a5', name: 'Квантовый / 1.4 нм', year: 2011, rp: 150, power: 20, tdp: 150, mult: 3.3 }
            ]},
            { key: 'cache', title: 'Кэш-память', nodes: [
                { id: 'cpu_c1', name: 'Без L2 кэша', year: 1979, rp: 0, power: 1, tdp: 5, mult: 1.0 },
                { id: 'cpu_c2', name: 'L2 2 МБ / DDR3', year: 1991, rp: 25, power: 4, tdp: 15, mult: 1.35 },
                { id: 'cpu_c3', name: 'L3 64 МБ / DDR5', year: 2001, rp: 60, power: 8, tdp: 25, mult: 1.85 },
                { id: 'cpu_c4', name: 'L4 256 МБ / HBM', year: 2009, rp: 110, power: 13, tdp: 35, mult: 2.5 }
            ]}
        ]
    },
    'gpu': {
        name: 'Видеокарта (GPU)', baseCost: 145000, baseIncome: 42000,
        designs: ['Референс (Турбина)', 'Два кулера (Dual)', 'Три кулера + RGB', 'Водоблок (Liquid)'],
        slots: [
            { key: 'core', title: 'Графический чип', nodes: [
                { id: 'gpu_g1', name: '2D Ускоритель', year: 1979, rp: 0, power: 2, tdp: 20, mult: 1.0 },
                { id: 'gpu_g2', name: '3D-Ускоритель', year: 1988, rp: 25, power: 5, tdp: 55, mult: 1.45 },
                { id: 'gpu_g3', name: 'Шейдерные ядра', year: 1996, rp: 55, power: 9, tdp: 110, mult: 1.95 },
                { id: 'gpu_g4', name: 'RT-Ядра + Апскейл', year: 2004, rp: 100, power: 15, tdp: 180, mult: 2.6 },
                { id: 'gpu_g5', name: 'PathTracing + Нейро', year: 2012, rp: 155, power: 22, tdp: 240, mult: 3.4 }
            ]},
            { key: 'vram', title: 'Видеопамять', nodes: [
                { id: 'gpu_m1', name: 'SDRAM 16 МБ', year: 1979, rp: 0, power: 1, tdp: 5, mult: 1.0 },
                { id: 'gpu_m2', name: 'GDDR5 4 ГБ', year: 1993, rp: 30, power: 4, tdp: 20, mult: 1.4 },
                { id: 'gpu_m3', name: 'GDDR6X 16 ГБ', year: 2002, rp: 65, power: 9, tdp: 40, mult: 1.95 },
                { id: 'gpu_m4', name: 'GDDR7 / HBM3 48 ГБ', year: 2010, rp: 120, power: 14, tdp: 60, mult: 2.7 }
            ]}
        ]
    },
    'pc': {
        name: 'Готовый ПК', baseCost: 170000, baseIncome: 48000,
        designs: ['Белый офис', 'Чёрный ATX со стеклом', 'Ультрабук', 'Кастомный кибер-корпус'],
        slots: [
            { key: 'sys_cpu', title: 'Платформа и CPU', nodes: [
                { id: 'sys_c1', name: '8/16-бит блок', year: 1979, rp: 0, power: 2, tdp: 30, mult: 1.0 },
                { id: 'sys_c2', name: '4-ядерный игровой', year: 1992, rp: 30, power: 6, tdp: 80, mult: 1.5 },
                { id: 'sys_c3', name: '16-ядер + NVMe', year: 2002, rp: 70, power: 12, tdp: 140, mult: 2.2 },
                { id: 'sys_c4', name: 'Квантовая станция', year: 2010, rp: 130, power: 18, tdp: 200, mult: 3.0 }
            ]},
            { key: 'sys_cool', title: 'Охлаждение', nodes: [
                { id: 'sys_k1', name: 'Обычный кулер', year: 1979, rp: 0, power: 1, tdp: 0, mult: 1.0 },
                { id: 'sys_k2', name: 'Башня теплотрубки', year: 1994, rp: 25, power: 4, tdp: 0, mult: 1.35 },
                { id: 'sys_k3', name: 'СВО + Жидкий металл', year: 2003, rp: 65, power: 8, tdp: 0, mult: 1.9 },
                { id: 'sys_k4', name: 'Крио-охлаждение', year: 2011, rp: 115, power: 13, tdp: 0, mult: 2.5 }
            ]}
        ]
    },
    'phone': {
        name: 'Смартфон', baseCost: 110000, baseIncome: 34000,
        designs: ['Кнопочный моноблок', 'Сенсорный слайдер', 'Безрамочный флагман', 'Складной (Foldable)'],
        slots: [
            { key: 'ph_scr', title: 'Матрица экрана', nodes: [
                { id: 'ph_s1', name: 'Монохром LCD', year: 1979, rp: 0, power: 1, tdp: 5, mult: 1.0 },
                { id: 'ph_s2', name: 'IPS 120Hz', year: 1995, rp: 25, power: 4, tdp: 10, mult: 1.4 },
                { id: 'ph_s3', name: 'AMOLED 144Hz', year: 2004, rp: 60, power: 9, tdp: 15, mult: 2.0 },
                { id: 'ph_s4', name: 'SuperOLED Гибкий', year: 2011, rp: 115, power: 14, tdp: 20, mult: 2.8 }
            ]},
            { key: 'ph_soc', title: 'Мобильный чип', nodes: [
                { id: 'ph_c1', name: '1-ядерный чип', year: 1979, rp: 0, power: 1, tdp: 5, mult: 1.0 },
                { id: 'ph_c2', name: '4-ядерный 14нм', year: 1997, rp: 30, power: 5, tdp: 10, mult: 1.45 },
                { id: 'ph_c3', name: '8-ядерный 3нм', year: 2006, rp: 70, power: 10, tdp: 15, mult: 2.1 },
                { id: 'ph_c4', name: 'Нейро-процессор 1.4нм', year: 2013, rp: 125, power: 16, tdp: 20, mult: 2.9 }
            ]}
        ]
    },
    'mon': {
        name: 'Монитор', baseCost: 95000, baseIncome: 27000,
        designs: ['ЭЛТ (4:3)', 'Тонкий (16:9)', 'Изогнутый UltraWide', 'Голографический'],
        slots: [
            { key: 'mn_mat', title: 'Матрица', nodes: [
                { id: 'mn_1', name: 'ЭЛТ / CRT', year: 1979, rp: 0, power: 1, tdp: 40, mult: 1.0 },
                { id: 'mn_2', name: 'TN 144Hz', year: 1988, rp: 20, power: 3, tdp: 30, mult: 1.3 },
                { id: 'mn_3', name: 'Fast IPS 240Hz', year: 1996, rp: 50, power: 7, tdp: 35, mult: 1.8 },
                { id: 'mn_4', name: 'OLED 360Hz', year: 2004, rp: 90, power: 12, tdp: 40, mult: 2.4 },
                { id: 'mn_5', name: 'SuperOLED / MicroLED', year: 2012, rp: 145, power: 18, tdp: 45, mult: 3.2 }
            ]}
        ]
    }
};