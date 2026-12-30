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
| `artifact.type` | `attack` для урона, `defense` для блока, `heal` для лечения, `energy` для энергии в первый ход каждого боя или `lifesteal` для кражи HP при ударе |
| `artifact.bonus` | Положительное целое число. Задаёт прибавку к основному эффекту карты, начальной энергии боя или предел кражи HP за удар |

Указывайте имена файлов без пути. Допустимы PNG, JPEG, JPG и WebP. Расширение и регистр должны совпадать с именем на диске. У всех героев общая стартовая колода.

У [плётки Анюты](../assets/characters/anyuta/hero.json) тип `lifesteal` и бонус 2. Каждый удар, включая дополнительный эффект карты, восстанавливает до 2 HP. Лечение ограничено потерей HP врага после блока и недостающим здоровьем героя. На урон карты кража HP не влияет.

## Анимация

Режим `basic` использует целую фигуру для ожидания, выпада, защиты, лечения, реакции на удар, победы и поражения. Варианты `tanya` и `igor` привязаны к конкретным контурам рук и предметов на рисунках 2048 × 2048. Их маски и оси в [`actors.ts`](../src/ui/actors.ts) и [`actors.css`](../src/styles/actors.css) заданы в масштабе 1:3. Для индивидуального движения оружия понадобятся собственные маски и точки вращения.

В режиме `polina` маски фигуры, руки и совы заданы в масштабе 1:2. При атаке сова отделяется от плеча. Взмахи крыльев и траектория полёта описаны в [`owl.ts`](../src/ui/owl.ts).

В режиме `anyuta` маски туловища, руки и рукояти также заданы в масштабе 1:2. [`whip.ts`](../src/ui/whip.ts) рассчитывает положение плётки от кисти до цели. Если удар восстановил HP, к герою летит сердце.

## Иконка совы

[Иконка Полины](../assets/characters/polina/artifact.png) создана встроенным ImageGen по [иконке секатора](../assets/characters/tanya/artifact.png) и [портрету Полины](../assets/characters/polina/portrait.png). Запрос приведён ниже.

> Use case: style-transfer. Create one square fantasy game inventory icon. Image 1 is the frame and painting style reference. Keep the dark teal textured background, gold circular rim close to the edges, gold corner leaves and bold black contours. Replace the shears entirely with the white barn owl from Image 2, the subject reference. Show only the owl in a close three-quarter portrait, head facing the viewer, wings folded. Emphasize its white heart-shaped face, glossy dark eyes, ivory beak and cream, tawny and silver feathers. Warm hand-painted gouache highlights, crisp ink outline, clear silhouette at 40 pixels. Owl fills 80% of the square. No person, hands, shears, branch, letters, numbers or watermark.

## Иконка плётки

[Иконка Анюты](../assets/characters/anyuta/artifact.png) создана встроенным ImageGen по [иконке секатора](../assets/characters/tanya/artifact.png) и [боевой фигуре Анюты](../assets/characters/anyuta/battle.png). Запрос приведён ниже.

> Use case: style-transfer. Create a single square fantasy game inventory icon. Image 1 provides the frame and painting style. Preserve its deep teal textured background, bright gold circular rim close to the edges, gold corner leaves and bold dark contours. Replace the shears completely with the coiled brown braided leather thorn whip held by the heroine in image 2. Show just the whip: a sturdy diamond-braided handle slanting up from bottom left, simple bronze butt cap with a wrist loop, a thick, tapered chestnut leather lash forming two clear round coils, a few small triangular thorns on the braid, and a slim forked leather tassel curling to the lower right. The handle sits in front of the coils. Give the braiding warm honey highlights, deep brown shadows and a crisp silhouette against the teal. Painterly gouache and ink, matching the existing icon. One continuous whip filling about 80 percent of the square and legible at 40 pixels. No people, hands, other objects, plants, shears, writing, numbers or watermark.
