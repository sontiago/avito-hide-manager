// ====================================================
// Avito Hide Manager - Content Script
// ----------------------------------------------------
// Версия: 1.0.0
// Автор: Sergey Furmanov
// Описание: Скрывает объявления на Avito по клику и по заданным словам/регексам.
//           Поддерживает серый режим и показывает причины скрытия.
// ====================================================

const storage = chrome.storage.sync;

// ==================== Constants ====================
const STORAGE_KEYS = {
    HIDDEN: 'hidden_items',
    WORDS: 'block_words',
    MODE: 'gray_mode',
    REASONS: 'hide_reasons'
};

const SELECTORS = {
    ITEM: '[data-marker="item"][data-item-id]',
    CATALOG: '[data-marker="catalog-serp"]',
    HIDE_BTN: '.avito-hide-btn',
    RESTORE_BTN: '.avito-restore-btn',
    BTN_CONTAINER: '.avito-hide-box',
    BADGE: '.avito-hide-badge'
};

const STYLES = {
    GRAY: {
        opacity: '0.35',
        filter: 'grayscale(1)'
    },
    CONTAINER: `
        margin-top: 8px;
        padding-top: 6px;
        border-top: 1px dashed #e0e0e0;
        display: flex;
        flex-direction: column;
        gap: 6px;
        position: relative;
        z-index: 10;
    `,
    BUTTON: (bg, border) => `
        padding: 6px;
        font-size: 12px;
        cursor: pointer;
        background: ${bg};
        border: 1px solid ${border};
        border-radius: 6px;
        transition: opacity 0.2s;
    `,
    BADGE: `
        font-size: 11px;
        color: #555;
        background: #f3f3f3;
        padding: 4px 6px;
        border-radius: 4px;
    `
};

// ==================== State Management ====================
class AppState {
    constructor() {
        this.hidden = new Set();
        this.words = [];
        this.grayMode = false;
        this.compiledPatterns = [];
        this.isLoading = false;
        this.processedItems = new WeakSet();
        this.reasons = {}; // { itemId: reason }
    }

    async load() {
        if (this.isLoading) return;
        this.isLoading = true;

        try {
            const data = await chrome.storage.sync.get([
                STORAGE_KEYS.HIDDEN,
                STORAGE_KEYS.WORDS,
                STORAGE_KEYS.MODE,
                STORAGE_KEYS.REASONS
            ]);

            this.hidden = new Set(data[STORAGE_KEYS.HIDDEN] || []);
            this.words = data[STORAGE_KEYS.WORDS] || [];
            this.grayMode = !!data[STORAGE_KEYS.MODE];
            this.reasons = data[STORAGE_KEYS.REASONS] || {};
            this.compilePatterns();
        } catch (error) {
            console.error('[Avito Hide Manager] Failed to load state:', error);
        } finally {
            this.isLoading = false;
        }
    }

    compilePatterns() {
        this.compiledPatterns = this.words.map(pattern => {
            if (pattern.startsWith('/') && pattern.lastIndexOf('/') > 0) {
                try {
                    const lastSlash = pattern.lastIndexOf('/');
                    const body = pattern.slice(1, lastSlash);
                    const flags = pattern.slice(lastSlash + 1);
                    return { type: 'regex', value: new RegExp(body, flags), original: pattern };
                } catch (e) {
                    console.warn('[Avito Hide Manager] Invalid regex:', pattern, e);
                    return null;
                }
            }
            return { type: 'string', value: pattern.toLowerCase(), original: pattern };
        }).filter(Boolean);
    }

    async saveHidden() {
        try {
            await chrome.storage.sync.set({
                [STORAGE_KEYS.HIDDEN]: [...this.hidden],
                [STORAGE_KEYS.REASONS]: this.reasons
            });
        } catch (error) {
            console.error('[Avito Hide] Failed to save hidden items:', error);
        }
    }

    setHideReason(id, reason) {
        this.reasons[id] = reason;
    }

    getHideReason(id) {
        return this.reasons[id] || null;
    }

    matchBlocked(text) {
        const lowerText = text.toLowerCase();

        for (const pattern of this.compiledPatterns) {
            if (pattern.type === 'regex') {
                if (pattern.value.test(text)) {
                    return pattern.original;
                }
            } else {
                if (lowerText.includes(pattern.value)) {
                    return pattern.original;
                }
            }
        }
        return null;
    }
}

const state = new AppState();

// ==================== DOM Utilities ====================
function applyStyles(element, styles) {
    Object.assign(element.style, styles);
}

function grayItem(item) {
    applyStyles(item, STYLES.GRAY);
}

function restoreItem(item) {
    applyStyles(item, { opacity: '', filter: '' });
}

function getBtnContainer(item) {
    let box = item.querySelector(SELECTORS.BTN_CONTAINER);
    if (box) return box;

    box = document.createElement('div');
    box.className = 'avito-hide-box';
    box.style.cssText = STYLES.CONTAINER;
    item.appendChild(box);
    return box;
}

// ==================== UI Components ====================
function createButton(text, colorScheme, onClick) {
    const btn = document.createElement('button');
    btn.textContent = text;
    btn.style.cssText = STYLES.BUTTON(...colorScheme);
    btn.onclick = onClick;

    btn.onmouseenter = () => btn.style.opacity = '0.8';
    btn.onmouseleave = () => btn.style.opacity = '1';

    return btn;
}

function addBadge(item, reason) {
    const box = getBtnContainer(item);

    // Удаляем старый бейдж если есть
    const oldBadge = box.querySelector(SELECTORS.BADGE);
    if (oldBadge) {
        oldBadge.remove();
    }

    const badge = document.createElement('div');
    badge.className = 'avito-hide-badge';
    badge.textContent = `🏷 ${reason}`;
    badge.style.cssText = STYLES.BADGE;
    box.prepend(badge);
}

function injectHideButton(item, id) {
    const box = getBtnContainer(item);
    if (state.hidden.has(id) || box.querySelector(SELECTORS.HIDE_BTN)) {
        return;
    }

    const btn = createButton('🚫 Не показывать', ['#ffecec', '#ffb3b3'], async () => {
        // Запрашиваем причину у пользователя
        const reason = prompt('Причина скрытия (необязательно):') || 'По клику';

        state.hidden.add(id);
        state.setHideReason(id, reason);
        await state.saveHidden();

        // Удаляем кнопку "Не показывать"
        btn.remove();

        // Применяем стиль
        state.grayMode ? grayItem(item) : item.remove();

        // Показываем бейдж с причиной
        addBadge(item, reason);

        // Добавляем кнопку "Вернуть"
        injectRestoreButton(item, id);
    });

    btn.className = 'avito-hide-btn';
    box.appendChild(btn);
}

function injectRestoreButton(item, id) {
    const box = getBtnContainer(item);

    // Удаляем старую кнопку "Вернуть" если есть
    const oldBtn = box.querySelector(SELECTORS.RESTORE_BTN);
    if (oldBtn) {
        oldBtn.remove();
    }

    const btn = createButton('👁 Вернуть', ['#eef6ff', '#9cc7ff'], async () => {
        state.hidden.delete(id);
        delete state.reasons[id]; // Удаляем причину
        await state.saveHidden();

        restoreItem(item);
        box.remove();
    });

    btn.className = 'avito-restore-btn';
    box.appendChild(btn);
}

// ==================== Core Logic ====================
function processItem(item) {
    const id = item.dataset.itemId;
    if (!id) return;

    // Пропускаем уже обработанные items
    if (state.processedItems.has(item)) {
        return;
    }
    state.processedItems.add(item);

    const text = item.innerText || '';

    // Обработка уже скрытых
    if (state.hidden.has(id)) {
        state.grayMode ? grayItem(item) : item.remove();

        // Показываем причину если есть
        const reason = state.getHideReason(id);
        if (reason) {
            addBadge(item, reason);
        }

        injectRestoreButton(item, id);
        return;
    }

    // Проверка на блокировку по словам
    const blockedReason = state.matchBlocked(text);
    if (blockedReason) {
        state.hidden.add(id);
        state.setHideReason(id, `Автоскрытие: ${blockedReason}`);
        state.saveHidden();

        const box = getBtnContainer(item);
        const hideBtn = box.querySelector(SELECTORS.HIDE_BTN);
        if (hideBtn) {
            hideBtn.remove();
        }

        state.grayMode ? grayItem(item) : item.remove();

        addBadge(item, `Автоскрытие: ${blockedReason}`);
        injectRestoreButton(item, id);
        return;
    }

    // Инжект кнопки скрытия
    injectHideButton(item, id);
}

function processAllItems() {
    const items = document.querySelectorAll(SELECTORS.ITEM);
    items.forEach(processItem);
}

// ==================== Debounce Utility ====================
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// ==================== Smart Observer ====================
let mainObserver = null;
const debouncedProcess = debounce(processAllItems, 200);

function startObserving() {
    if (mainObserver) {
        mainObserver.disconnect();
    }

    mainObserver = new MutationObserver((mutations) => {
        // ✅ Проверяем, есть ли новые items
        let hasNewItems = false;

        for (const mutation of mutations) {
            for (const node of mutation.addedNodes) {
                if (node.nodeType !== 1) continue;

                // Проверяем сам элемент и его детей
                if (node.matches?.(SELECTORS.ITEM) || node.querySelector?.(SELECTORS.ITEM)) {
                    hasNewItems = true;
                    break;
                }
            }
            if (hasNewItems) break;
        }

        if (hasNewItems) {
            debouncedProcess();
        }
    });

    // Наблюдаем за body, т.к. Avito может заменить весь контейнер
    mainObserver.observe(document.body, {
        childList: true,
        subtree: true
    });
}

// ==================== Initialization ====================
async function init() {
    await state.load();
    processAllItems();
    startObserving();
}

// ==================== Settings Sync ====================
chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;

    if (changes[STORAGE_KEYS.WORDS] || changes[STORAGE_KEYS.MODE] || changes[STORAGE_KEYS.HIDDEN]) {
        // Сбрасываем кеш обработанных items
        state.processedItems = new WeakSet();

        state.load().then(() => {
            processAllItems();
        });
    }
});

// ==================== SPA Navigation Tracking ====================
let lastUrl = location.href;

const urlObserver = new MutationObserver(() => {
    const currentUrl = location.href;
    if (currentUrl !== lastUrl) {
        lastUrl = currentUrl;

        // При смене URL сбрасываем кеш
        state.processedItems = new WeakSet();
    }
});

// Отслеживаем изменение title (меняется при SPA навигации)
const titleElement = document.querySelector('head > title');
if (titleElement) {
    urlObserver.observe(titleElement, {
        subtree: true,
        characterData: true,
        childList: true
    });
}

// Start
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}