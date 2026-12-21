Mr. Robot v3.29.1 — KPI UI & Statistics Fix (21.12.2026)
=======================================================
Aktualizacja punktowa dla zainstalowanej wersji v3.29.0.
Rozpakuj ZIP i zastąp pliki w odpowiadających ścieżkach GitHub.
Zachowaj pozostałe pliki i dane przeglądarki. Nie usuwaj bazy.
Nie wykonano commitów ani push.

Zmiany:
- Kompaktowy, spójny nagłówek KPI, zakładki, menu Bazy, importy,
  jednolity wskaźnik Bridge i kompaktowe filtry/normy.
- Kontrast daty: dedykowane kolory i color-scheme w czterech motywach.
- Naprawiono brak statystyk przy samodzielnym raporcie Dec Oversell.
- Wspólny panel statystyk dla sześciu procesów; oddzielne filtry.
  Rekordy dzielone według normy (w normie / poniżej normy / brak wyniku),
  alfabetycznie według loginu. Bez rankingów osób.
- Dec Oversell bez TSU w interfejsie, obliczeniach i eksporcie.
  Wciąż wszystkie godziny DecScal, także wiersze z pustą liczbą sztuk.
  Norma domyślna 250 szt./h.
- Mr. Bot, changelog, README oraz cache PWA zaktualizowane.

Testy:
- Rzeczywisty przykładowy raport: 10 loginów, 18 wierszy DecScal,
  7990 szt., 38,15 h, identycznie jak poprzednio.
- Testy syntetyczne: parser, rozdzielenie NADWE/VAS, normy, filtry,
  eksport, Intelligence, kompilacja Vue, renderowanie VNode statystyk
  dla każdego procesu i przy wyłącznie Dec Oversell.
- Kontrast koloru daty z tłem: 14.45:1 light, 14.85:1 dark,
  14.30:1 graphite, 10.66:1 ivory (wartości CSS).
- Stare testy: 25 poprawnych, 39 już wcześniej niepoprawnych, 1
  wcześniej przekraczający limit; identyczne wyniki przed i po.
- Pełny wizualny test przeglądarki nie był dostępny; produkcyjny
  Bridge i rzeczywisty IndexedDB wymagają weryfikacji po publikacji.

RU: архив содержит изменённые файлы для v3.29.0. Остальные файлы
и данные браузера сохраняются. TSU убран; норма 250 шт./ч остаётся.
Статистика: нейтральные категории по норме вместо рейтингов.
После обновления проверь четыре темы, дату, импорт и Bridge.
