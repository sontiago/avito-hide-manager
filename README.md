#  Avito Hide Manager 👁🚫

<div align="center">

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Chrome](https://img.shields.io/badge/chrome-v88+-red.svg)

**Расширение для Chrome / Chromium-браузеров,
которое помогает скрывать и визуально приглушать
ненужные объявления на Avito.**

[Установить](#установка) • [Возможности](#возможности) • [Документация](#документация) • [Поддержка](#поддержка)

<img src="docs/screenshots/popup.jpg" alt="Popup" width="300">

</div>

---

## ✨ Возможности

### 🎯 Основные функции

- **🚫 Ручное скрытие** — кнопка "Не показывать" на каждом объявлении
- **🧠 Автоматическое скрытие** — по ключевым словам и RegExp паттернам
- **👁 Режим "серый"** — вместо удаления объявления становятся полупрозрачными
- **🏷 Причины скрытия** — запоминайте почему скрыли каждое объявление
- **🔁 Восстановление** — верните скрытое объявление одним кликом
- **⚡ Динамическая подгрузка** — работает при бесконечном скролле
- **☁️ Синхронизация** — настройки сохраняются между устройствами
- **📦 Экспорт/Импорт** — бэкап и перенос настроек


---

## 📸 Скриншоты

### Popup
<img src="docs/screenshots/popup.jpg" alt="Popup" width="200">

### Скрытые объявления
<img src="docs/screenshots/hidden-items.jpg" alt="Hidden Items" width="400">

### Автоскрытие по фильтру
<img src="docs/screenshots/auto-hide.jpg" alt="Auto Hide" width="400">

---

## 🚀 Установка

### Вариант 1: Из исходников 
```bash
# 1. Клонировать репозиторий
git clone https://github.com/sontiago/avito-hide-manager.git
cd avito-hide-manager

# 2. Открыть chrome://extensions

# 3. Включить "Режим разработчика"

# 4. Нажать "Загрузить распакованное расширение"

# 5. Выбрать папку проекта
```

### Вариант 2: Скачать Release
1. Скачайте [последний релиз](https://github.com/sontiago/avito-hide-manager/releases)
2. Распакуйте архив
3. Откройте `chrome://extensions`
4. Включите **"Режим разработчика"**
5. Нажмите **"Загрузить распакованное"**
6. Выберите папку с расширением

---

## 📖 Быстрый старт

### 1. Откройте popup расширения
<img src="icons/icon-128.png" alt="Icon" width="50">

### 2. Добавьте фильтры
```
iphone
samsung
/(б\/у|бу)/i
```

### 3. Настройте режим отображения
- ☑️ **Серый вместо удаления** — объявления становятся полупрозрачными
- ☐ **Удалять** — объявления удаляются из списка

### 4. Откройте Avito
Скрытые объявления будут помечены автоматически!

---

## 🎓 Использование

### Простые фильтры

Добавьте слова, которые хотите скрыть (по одному на строку):

```
iphone
samsung
обмен
срочно
```

### RegExp фильтры

Используйте регулярные выражения для сложных паттернов:

```regex
/iphone/i                    # Игнорировать регистр
/iphone\s+(14|15|16)/i      # Только iPhone 14, 15, 16
/(б\/у|бу|б\s*у)/i          # Б/У товары
/[1-3]\d{4}\s*₽/            # Цены от 10000₽ до 39999₽
/(бит|разбит|треснут)/i     # Битые устройства
```

**📚 [Полное руководство по RegExp](docs/REGEX_GUIDE.md)**

### Ручное скрытие

1. Найдите объявление на Avito
2. Нажмите **"🚫 Не показывать"**
3. Введите причину (опционально)
4. Объявление скрыто!

### Восстановление

1. На скрытом объявлении нажмите **"👁 Вернуть"**
2. Объявление восстановлено!

---

## ⚙️ Настройки

### Режим отображения

**👁 Серый вместо удаления**
- ✅ Включено: объявления становятся полупрозрачными
- ❌ Выключено: объявления удаляются из списка

### Экспорт/Импорт

**Экспорт настроек:**
```
Popup → ⬇ Экспорт → Сохраняется JSON файл
```

**Импорт настроек:**
```
Popup → ⬆ Импорт → Выберите JSON файл
```

**Формат файла:**
```json
{
  "hidden_items": ["123456", "789012"],
  "block_words": ["iphone", "/samsung/i"],
  "gray_mode": true,
  "hide_reasons": {
    "123456": "Автоскрытие: iphone",
    "789012": "Слишком дорого"
  }
}
```

### Очистка данных

```
Popup → 🧹 Очистить скрытые → Подтверждение → Очищено
```

Удаляет:
- Все скрытые объявления
- Все причины скрытия

**НЕ удаляет:**
- Фильтры (слова/RegExp)
- Настройки режима

---

## 🛠 Технические детали

### Архитектура

```
avito-hide-manager/
├── manifest.json          # Конфигурация расширения
├── content.js            # Основная логика (обработка DOM)
├── popup.html            # UI настроек
├── popup.js              # Логика popup
└── docs/                 # Документация
    ├── REGEX_GUIDE.md    # Руководство по RegExp
    └── screenshots/      # Скриншоты
```

### Технологии

- **Manifest V3** — современный API Chrome Extensions
- **Vanilla JavaScript** — без зависимостей
- **Chrome Storage API** — синхронизация между устройствами
- **MutationObserver** — отслеживание динамических изменений DOM
- **RegExp** — мощные паттерны фильтрации

---

## 📚 Документация

### Для пользователей
- [Руководство по RegExp](docs/REGEX_GUIDE.md) — 50+ примеров регулярных выражений

---

## 🐛 Известные ограничения

1. **RegExp в sync storage**
   - Ограничение Chrome: 8KB на ключ
   - Решение: не более 100 фильтров

2. **Avito меняет структуру DOM**
   - Селекторы могут устареть
   - Решение: используем `data-marker` атрибуты

3. **Скрытые items видны в cache**
   - При Ctrl+F5 могут появиться снова
   - Решение: подождите 1-2 секунды

---

## 🤝 Поддержка

### Нашли баг?
[Создайте Issue](https://github.com/sontiago/avito-hide-manager/issues/new?template=bug_report.md)

### Есть идея?
[Предложите Feature](https://github.com/sontiago/avito-hide-manager/issues/new?template=feature_request.md)

### Контакты

- **GitHub Discussions:** [Обсуждения](https://github.com/sontiago/avito-hide-manager/discussions)

---

## 📊 Статистика проекта

![GitHub stars](https://img.shields.io/github/stars/sontiago/avito-hide-manager?style=social)
![GitHub forks](https://img.shields.io/github/forks/sontiago/avito-hide-manager?style=social)
![GitHub issues](https://img.shields.io/github/issues/sontiago/avito-hide-manager)
![GitHub pull requests](https://img.shields.io/github/issues-pr/sontiago/avito-hide-manager)

---

## 📜 Лицензия

MIT License - смотрите [LICENSE](LICENSE) для деталей.

```
Copyright (c) 2026 Sergey Furmanov

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction...
```

---

## ⭐ Star History

[![Star History Chart](https://api.star-history.com/svg?repos=sontiago/avito-hide-manager&type=Date)](https://star-history.com/#sontiago/avito-hide-manager&Date)

---

<div align="center">

**Сделано с ❤️**

[⬆ Наверх](#-avito-hide)

</div>
