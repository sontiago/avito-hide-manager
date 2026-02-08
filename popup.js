// ====================================================
// Avito Hide Manager - Popups Script
// ----------------------------------------------------
// Версия: 1.0.0
// Автор: Sergey Furmanov
// Описание: Управление настройками расширения Avito Hide Manager: добавление слов, режим серого цвета, экспорт/импорт.
// ====================================================

const storage = chrome.storage.sync;

const STORAGE_KEYS = {
    WORDS: 'block_words',
    HIDDEN: 'hidden_items',
    MODE: 'gray_mode',
    REASONS: 'hide_reasons'
};

// ==================== DOM Elements ====================
const elements = {
    textarea: document.getElementById('words'),
    grayMode: document.getElementById('grayMode'),
    saveBtn: document.getElementById('save'),
    clearBtn: document.getElementById('clear'),
    exportBtn: document.getElementById('export'),
    importBtn: document.getElementById('import'),
    fileInput: document.getElementById('file'),
    hiddenCount: document.getElementById('hiddenCount'),
    wordsCount: document.getElementById('wordsCount'),
    regexHelp: document.getElementById('regexHelp'),
    aboutLink: document.getElementById('aboutLink')
};

// ==================== Utilities ====================
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 10px;
        right: 10px;
        padding: 8px 12px;
        border-radius: 4px;
        font-size: 12px;
        background: ${type === 'success' ? '#4caf50' : '#f44336'};
        color: white;
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;

    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 2000);
}

function updateStats() {
    chrome.storage.sync.get([STORAGE_KEYS.HIDDEN, STORAGE_KEYS.WORDS], (data) => {
        const hiddenItems = data[STORAGE_KEYS.HIDDEN] || [];
        const words = data[STORAGE_KEYS.WORDS] || [];

        elements.hiddenCount.textContent = hiddenItems.length;
        elements.wordsCount.textContent = words.length;
    });
}

function validateWords(words) {
    const invalid = [];

    words.forEach((word, index) => {
        if (word.startsWith('/') && word.lastIndexOf('/') > 0) {
            try {
                const lastSlash = word.lastIndexOf('/');
                const body = word.slice(1, lastSlash);
                const flags = word.slice(lastSlash + 1);
                new RegExp(body, flags); // Test regex
            } catch (e) {
                invalid.push(`Line ${index + 1}: Invalid regex "${word}"`);
            }
        }
    });

    return invalid;
}

// ==================== Storage Operations ====================
async function loadSettings() {
    try {
        const data = await chrome.storage.sync.get([
            STORAGE_KEYS.WORDS,
            STORAGE_KEYS.MODE
        ]);

        elements.textarea.value = (data[STORAGE_KEYS.WORDS] || []).join('\n');
        elements.grayMode.checked = !!data[STORAGE_KEYS.MODE];

        updateStats();
    } catch (error) {
        console.error('[Avito Hide] Failed to load settings:', error);
        showNotification('Ошибка загрузки настроек', 'error');
    }
}

async function saveSettings() {
    try {
        const rawWords = elements.textarea.value
            .split('\n')
            .map(w => w.trim())
            .filter(Boolean);

        const errors = validateWords(rawWords);
        if (errors.length > 0) {
            alert('Ошибки в regex:\n' + errors.join('\n'));
            return;
        }

        await chrome.storage.sync.set({
            [STORAGE_KEYS.WORDS]: rawWords
        });

        updateStats();
        showNotification('Настройки сохранены');
    } catch (error) {
        console.error('[Avito Hide Manager] Failed to save settings:', error);
        showNotification('Ошибка сохранения', 'error');
    }
}

async function clearHidden() {
    if (!confirm('Очистить все скрытые объявления?')) return;

    try {
        await chrome.storage.sync.remove([STORAGE_KEYS.HIDDEN, STORAGE_KEYS.REASONS]);
        updateStats();
        showNotification('Скрытые объявления очищены');
    } catch (error) {
        console.error('[Avito Hide Manager] Failed to clear hidden:', error);
        showNotification('Ошибка очистки', 'error');
    }
}

async function toggleGrayMode(enabled) {
    try {
        await chrome.storage.sync.set({
            [STORAGE_KEYS.MODE]: enabled
        });
    } catch (error) {
        console.error('[Avito Hide Manager] Failed to toggle mode:', error);
    }
}

// ==================== Import/Export ====================
async function exportSettings() {
    try {
        const data = await chrome.storage.sync.get(null);
        const blob = new Blob([JSON.stringify(data, null, 2)], {
            type: 'application/json'
        });

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `avito-hide-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);

        showNotification('Настройки экспортированы');
    } catch (error) {
        console.error('[Avito Hide Manager] Export failed:', error);
        showNotification('Ошибка экспорта', 'error');
    }
}

async function importSettings(file) {
    if (!file) return;

    try {
        const text = await file.text();
        const data = JSON.parse(text);

        // ✅ Валидация импорта
        if (data[STORAGE_KEYS.WORDS]) {
            const errors = validateWords(data[STORAGE_KEYS.WORDS]);
            if (errors.length > 0) {
                alert('Файл содержит ошибки:\n' + errors.join('\n'));
                return;
            }
        }

        await chrome.storage.sync.set(data);
        await loadSettings();
        showNotification('Настройки импортированы');
    } catch (error) {
        console.error('[Avito Hide Manager] Import failed:', error);
        showNotification('Ошибка импорта: неверный файл', 'error');
    }
}

// ==================== Event Listeners ====================
elements.saveBtn.addEventListener('click', saveSettings);
elements.clearBtn.addEventListener('click', clearHidden);
elements.exportBtn.addEventListener('click', exportSettings);
elements.importBtn.addEventListener('click', () => elements.fileInput.click());
elements.grayMode.addEventListener('change', (e) => toggleGrayMode(e.target.checked));
elements.fileInput.addEventListener('change', (e) => {
    if (e.target.files[0]) {
        importSettings(e.target.files[0]);
    }
});

elements.regexHelp.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({
        url: 'https://regex101.com/?flavor=javascript'
    });
});

elements.aboutLink.addEventListener('click', (e) => {
    e.preventDefault();
    alert(`Avito Hide Manager v1.0.0

Расширение для умного скрытия объявлений на Avito.

Возможности:
• Скрытие объявлений по клику
• Автоматическое скрытие по словам и RegExp
• Режим "серый вместо удаления"
• Причины скрытия
• Экспорт/импорт настроек

GitHub: github.com/sontiago/avito-hide-manager`);
});

elements.textarea.addEventListener('blur', saveSettings);

chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync') {
        updateStats();
    }
});

// ==================== Initialization ====================
loadSettings();