# Как добавить героя

Пример ниже создаёт Миру, которая получает +2 к лечению от артефакта «Лунная роса». Команды выполняются из корня проекта.

1. Установите [зависимости для разработки](../README.md#сборка-без-docker) и запустите `npm run characters -- --new mira`. Команда скопирует [шаблон](hero.example.json) в `assets/characters/mira/hero.json`. Она не перезаписывает существующую папку.
2. Отредактируйте JSON и положите три изображения рядом с ним. Подготовить их помогут [промпты](prompts.md).
3. Выполните `npm test`. Сборка проверит папки героев и включит каталог в браузерный скрипт. Отдельно проверить каталог можно командой `npm run characters -- --check`.
4. Откройте `dist/index.html` или пересоберите игру командой `docker compose up --build --wait` и обновите страницу. Выберите нового героя. Проверьте портрет, артефакт и расположение ног на поле. Для Миры «Ромашка» должна восстанавливать 7 здоровья, «Шип розы» по-прежнему наносит 8 урона.
5. Сохраните в Git папку героя. После изменения JSON или удаления папки повторяйте шаги 3–4. Содержимое `dist/` создаётся заново при каждой сборке.

Можно создать папку вручную. Её имя служит постоянным идентификатором. Начните со строчной латинской буквы, далее допустимы строчные латинские буквы, цифры и дефис. Каждая папка в `assets/characters` считается отдельным героем.

## Поля hero.json

| Поле | Что указать |
|---|---|
| `name` | Имя в игре |
| `order` | Меньшие значения выводятся раньше. По умолчанию 100 |
| `maxHp` | Начальное и максимальное здоровье. По умолчанию 32 |
| `animation` | По умолчанию `basic`. Для новой фигуры оставьте этот вариант |
| `portrait` | Файл портрета 3:4, например `portrait.jpg` |
| `sprite` | Прозрачная фигура 1:1, например `battle.png` |
| `portraitOffset` | Вертикальная позиция портрета от 0 до 100 при обрезке. 0 показывает верх. По умолчанию 12 |
| `color` | Цвет нижнего края портрета в формате `#RRGGBB` |
| `artifact.name` | Название стартового артефакта |
| `artifact.icon` | Квадратная иконка, например `artifact.png` |
| `artifact.type` | `attack` для урона, `defense` для блока, `heal` для лечения или `energy` для энергии в первый ход каждого боя |
| `artifact.bonus` | Положительное целое число, прибавляемое к основному эффекту подходящей карты или к начальной энергии боя |

Указывайте имена файлов без пути. Допустимы PNG, JPEG, JPG и WebP. Расширение и регистр должны совпадать с именем на диске. У всех героев общая стартовая колода.

## Анимация

Режим `basic` использует целую фигуру для ожидания, выпада, защиты, лечения, реакции на удар, победы и поражения. Варианты `tanya` и `igor` привязаны к конкретным контурам рук и предметов на рисунках 2048 × 2048. Их маски и оси в [`actors.ts`](../src/ui/actors.ts) и [`actors.css`](../src/styles/actors.css) заданы в масштабе 1:3. Для индивидуального движения оружия понадобятся собственные маски и точки вращения.

В режиме `polina` маски фигуры, руки и совы заданы в масштабе 1:2. При атаке сова отделяется от плеча. Взмахи крыльев и траектория полёта описаны в [`owl.ts`](../src/ui/owl.ts).

## Иконка совы

[Иконка Полины](../assets/characters/polina/artifact.png) создана встроенным ImageGen по [иконке секатора](../assets/characters/tanya/artifact.png) и [портрету Полины](../assets/characters/polina/portrait.png). Запрос приведён ниже.

> Use case: style-transfer. Create one square fantasy game inventory icon. Image 1 is the frame and painting style reference. Keep the dark teal textured background, gold circular rim close to the edges, gold corner leaves and bold black contours. Replace the shears entirely with the white barn owl from Image 2, the subject reference. Show only the owl in a close three-quarter portrait, head facing the viewer, wings folded. Emphasize its white heart-shaped face, glossy dark eyes, ivory beak and cream, tawny and silver feathers. Warm hand-painted gouache highlights, crisp ink outline, clear silhouette at 40 pixels. Owl fills 80% of the square. No person, hands, shears, branch, letters, numbers or watermark.
