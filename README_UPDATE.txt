Mr. Robot v3.29.0 — KPI Pro (21.12.2026)
================================================
Aktualizacja punktowa dla v3.28.2, main:
357f8841c8c3fd9c2d827960e7465d6d451ecb7e

Rozpakuj ZIP i zastąp pliki w odpowiadających ścieżkach repozytorium.
Nie usuwaj pozostałych plików aplikacji ani danych przeglądarki.
GitHub nie rozpakowuje przesłanych ZIP automatycznie.
Nie wykonano commitów ani push.

Zmiany:
- Kompaktowy nagłówek KPI, zakładki, menu Bazy (SINSAY/MOHITO),
  jeden wskaźnik Bridge, mniejsze pola importu, zapamiętana zakładka.
- NADWE i VAS: osobne zakładki, filtry, sortowanie, normy i eksport.
  Jeden wspólny import i pamięć pliku NADWE/VAS; zachowano eksport łączony.
- Dec Oversell: raport Decanting_ECM_KPI.xlsx, tylko PROCESS = DecScal.
  Wszystkie godziny i TSU, również wiersze z pustą liczbą sztuk.
  Wydajność = suma sztuk / suma godzin na użytkownika. Norma 250 szt./h.
  Brak czasu = brak wyniku normy. Osobne statystyki, XLSX i Intelligence.
- Mr. Bot, changelog, README oraz cache PWA zaktualizowane.
- Import Dec Oversell ręczny. Rozszerzenie Bridge bez zmian.

Sprawdzenie:
- Przykładowy raport: 10 loginów, 18 wierszy DecScal,
  7990 szt., 38,15 h, 324 TSU.
- Testy syntetyczne: parser, rozdzielenie NADWE/VAS, normy,
  filtry, eksport XLSX, statystyki, Intelligence, kompilacja Vue i VNodes.
- Z 65 istniejących testów: 25 poprawnych, 39 już wcześniej niepoprawnych,
  1 już wcześniej przekraczający limit czasu; identyczne wyniki przed i po.
- Brak pełnego testu wizualnego w przeglądarce, rzeczywistego IndexedDB
  oraz połączenia z produkcyjnym OpenReports Bridge.

Po aktualizacji otwórz KPI i sprawdź import, przywracanie zapisanych
raportów, 4 motywy, menu Bazy, Bridge i eksport przed użyciem produkcyjnym.

RU: архив содержит только изменённые файлы. База — v3.28.2.
Не удаляй остальные файлы и данные браузера. Dec Oversell: 250 шт./ч,
только DecScal, включая время и TSU строк с пустым количеством.
В браузере и с реальным OpenReports Bridge требуется финальная проверка.
