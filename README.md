# ValutaGo — Веб-приложение конвертер валют

Минималистичное и адаптивное веб-приложение на чистом **HTML5, CSS3 и Vanilla JavaScript** (без сторонних библиотек) с использованием **ExchangeRate-API**.

## Ссылки на проект
- **Живой сайт (GitHub Pages):** [Открыть ValutaGo](https://makinem.github.io/ValutaGo/)
- **Дизайн-макет (Figma):** [Открыть макет в Figma](https://www.figma.com/design/NvNsAcvOAseesc7or3K5AZ/Untitled?node-id=0-1&p=f&t=Z496u3FUyiDBJcxp-0)
- **Презентация:** [Открыть презентацию (PDF)](https://drive.google.com/file/d/1-iTlUbrJvNxzICy0WHRsUDs86NKIUDXD/view?usp=drive_link)

## Основные возможности
- **Конвертация валют:** перевод введённой суммы по актуальному курсу через API.
- **История конвертаций (`localStorage`):** сохранение, удаление по одной или полная очистка.
- **Избранные валюты:** выводятся первыми в списках.
- **Сравнение валют:** одна сумма сразу в нескольких валютах.
- **График курса:** изменение за 7 или 30 дней.
- **Работа при сбое сети:** показывается последний сохранённый курс.

## Используемые технологии и API
- **Frontend:** HTML5, CSS3 (Grid, Flexbox, CSS Variables), Vanilla JavaScript (`async/await`, `fetch`, `localStorage`, `Intl`), SVG
- **Курсы валют:** [Frankfurter API](https://frankfurter.dev) (без API-ключа, есть история курсов)

## Структура проекта
```
currency-converter/
├── index.html    # HTML-разметка страницы
├── style.css     # Дизайн и адаптивная вёрстка
├── script.js     # Логика, запрос к API и localStorage
└── README.md     # Документация проекта
```

## Установка и запуск
1. Клонируйте репозиторий:
   ```bash
   git clone <your-github-repo-url>
   cd <repository-folder>
   ```
2. Откройте `index.html` в браузере (или запустите через **Live Server** в VS Code).
3. API-ключи и установка зависимостей не требуются. Нужен интернет.
