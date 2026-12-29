# Mr. Robot · Przewodnik po procesach

[← Wróć do opisu produktu](../README.pl.md) · [English](./WORKFLOWS.md) · [Polski](./WORKFLOWS.pl.md) · [Русский](./WORKFLOWS.ru.md)

Szczegółowy opis modułów, zasad planowania, konfiguracji Bridge, instalacji, architektury i przetwarzania danych. Funkcje i formaty eksportu zależą od wybranego modułu.

---

## Moduły

<a name="mr-kpi"></a>

### 01 / KPI · Wydajność i pracownicy

Analiza wydajności bez codziennego odtwarzania formuł w Excelu. Poszczególne procesy zachowują własne reguły obliczeń i progi norm.

| Narzędzie | Zastosowanie |
|:---|:---|
| **Audyt** | Wskaźniki KPI i analiza INFO dla audytów |
| **Scalanie / Pick** | Wyniki procesowe, normy i porównania pracowników |
| **Rozkładanie** | Wydajność rozkładania i klasyfikacje procesowe |
| **NADWE / VAS** | Liczba sztuk, czas w godzinach i sztuki na godzinę osobno dla obu procesów |
| **Dec Oversell** | Tylko DecScal: suma sztuk, godzin oraz sztuk/h |
| **Statistics** | Wykonanie normy, średnia i mediana, sumy sztuk i czasu, neutralne grupy według normy |
| **Pracownicy** | Baza pracowników, rejestr szkoleń, profil i grafik z wczytanych plików |

W zależności od widoku można filtrować grupy, zmiany i daty, zapamiętywać normy, otwierać profile pracowników oraz eksportować lub drukować wyniki. **Mr. Bot / Intelligence** objaśnia obsługiwane wskaźniki i reguły bezpośrednio w aplikacji.

<a name="mr-obsada"></a>

### 02 / Obsada · Planowanie ludzi i procesów

**Obsada** ma dwa niezależne tryby: lokalny XLSX z kontrolowaną wymianą lub wspólny skoroszyt w chmurze z kontrolą dostępu. STAN / SharePoint nie jest częścią aktywnego przepływu.

Te same narzędzia planowania, historii, zespołów, kompetencji i obsady pracują z lokalnym plikiem XLSX lub wspólnym skoroszytem w chmurze. Tryby są niezależne.

- **Dostęp:** potwierdzone konto wymaga indywidualnej zgody. Właściciel w Mr. Robot Admin zarządza dostępem, użytkownikami, sesjami, ostatnią zmianą bazy i rejestrem zmian dostępu.
- **Wspólna baza:** uprawnieni użytkownicy otwierają ten sam wersjonowany XLSX. Zainicjuj plikiem tylko pustą bazę; nie importuj ponownie przy każdym logowaniu.
- **Synchronizacja:** atomowa publikacja rewizji, Realtime i awaryjne odpytywanie. Pełny XLSX pozostaje w prywatnym Storage; odbiorcy mogą korzystać z różnic bajtowych sprawdzanych SHA-256 lub pobrać cały plik. Konflikt zachowuje szkic i chroni przed cichym nadpisaniem.
- **Odzyskiwanie:** 10 ostatnich zatwierdzonych wersji i dzienne punkty z ostatnich 7 dni; starsze wersje są sprzątane. Kopie lokalne i ręczne pozostają dostępne.
- **Koledzy:** członkowie widzą imię, awatar, status online, aktualny moduł i ostatnią aktywność. Ostatni sygnał pozostaje do 7 dni. Odświeżanie co ok. 30 sekund, offline po ok. 90 sekundach bez sygnału plus opóźnienie odświeżenia. Bez historii nawigacji i zawartości plików. Użytkownik otrzymuje informację o widoczności aktywności; brak przełącznika ukrywania.

Tryb wspólny wymaga internetu i dostępu do bazy. Narzędzia lokalne nadal pracują niezależnie. Dostęp nie nadaje uprawnień WMS.

| Widok | Do czego służy |
|:---|:---|
| **Rozstawienie** | Podgląd przydziałów dla wybranej daty i godziny, również przy nakładających się zespołach |
| **Planowanie** | Przydziały godzinowe, zespoły, grafiki, spóźnienia i wcześniejsze wyjścia |
| **Plan na jutro** | Lista na kolejny dzień z podziałem na zespoły i nieobecności; Excel oraz druk |
| **Umiejętności** | Porównanie znajomości procesów w dzisiejszych zespołach, wybranym zespole lub wszystkich grafikach; eksport Excel |
| **Historia** | Podgląd zapisów lokalnych i importowanych oraz rozbieżności |
| **Intelligence** | Porównywanie godzin i dni pracy między pracownikami, zespołami i procesami |

**Planowanie w praktyce**

- Zmiany mogą zachodzić na siebie i przechodzić przez północ. Pracownik może zmieniać proces w trakcie zmiany.
- Zapisane zespoły i osoby funkcyjne są zarządzane niezależnie od poszczególnych przydziałów godzinowych.
- Kilka niezależnych zespołów może mieć **identyczne godziny zmiany**. Każdy zachowuje osobną nazwę i skład, a przydziały godzinowe nadal należą do konkretnych pracowników i przedziałów czasu.
- W lokalnym planie można korygować godziny, które już minęły; historia uwzględnia zakończone okresy pracy.
- Plan na jutro respektuje wybranych pracowników i procesy. Zawiera osobne sekcje dla wybranych zespołów oraz `WOLNY` / `URLOP`, jeśli je uwzględniono.

**Planowanie z uwzględnieniem kompetencji**

W Umiejętności wybierz procesy i skład do porównania. Stan Zna / Nie zna wynika z historii zakończonej pracy i można go poprawić ręcznie. W Planowaniu wybór pracownika pokazuje maksymalnie trzy szybkie propozycje procesów na podstawie poprzedniego przydziału, historii i kompetencji. Rozwiń Pozostałe procesy, aby zobaczyć resztę. Kliknięcie propozycji wykonuje zwykły ręczny przydział.

**Intelligence w praktyce**

Wybierz **tydzień, miesiąc lub własny zakres dat**, a potem pracowników lub zapisane zespoły. Możesz filtrować **jeden lub kilka procesów**: karty pokazują tylko wybrane procesy, sumują ich godziny i liczą dzień pracy na dwóch procesach tylko raz. **Ostatnia / Poprzednia** pokazują natomiast dwa ostatnie zakończone dni pracy ze *wszystkimi* procesami, niezależnie od filtra analizy. Statusy nieobecności pozostają osobnymi wskaźnikami.

**Bezpieczna wymiana baz lokalnych**

Funkcje **Przekaż koledze / Odbierz od kolegi** służą do wymiany plików XLSX. Podgląd wskazuje nowe wpisy i konflikty. Możesz zachować własny wpis, wybrać wpis kolegi osobno lub użyć **Dane kolegi dla wszystkich** i poprawić pojedyncze decyzje. Przed scaleniem aplikacja próbuje zapisać kopię bieżącej bazy i odebranego pliku w folderach `Backup` oraz `Import`. Wymagany jest dostęp do skonfigurowanego katalogu. W razie utraty uprawnień połącz katalog ponownie. Sprawdzaj rozbieżności między historią importowaną a planem lokalnym.

> [!IMPORTANT]
> Baza lokalna i wyeksportowane pliki XLSX to osobne kopie danych. Twórz kopie bezpieczeństwa przed scaleniem i aktualizuj aplikację u obu współpracowników przed wymianą bazy zawierającej kilka zespołów z tym samym grafikiem.

<a name="mr-rs"></a>

### 03 / RS · Tote, SKU i audyty

Przekształcaj duże bazy MP/RS w użyteczne listy lokalizacji i wyniki kontroli.

- **Tote Finder:** dopasowanie MP/RS według obsługiwanych danych SKU/EAN i lokalizacji, wyszukiwanie tote oraz ilości.
- **AUDYT GEEK / RET:** analiza wierszy Stocktake, wyjątków i wyników audytu według kategorii.
- **Scalanie Geek:** grupowanie SKU i identyfikacja tote z małą ilością sztuk przy ustawianych progach.
- **Wyniki operacyjne:** filtry, zaznaczanie rekordów, tabele do kopiowania oraz dostępne eksporty XLSX.

<a name="mr-mp"></a>

### 04 / MP · Lokalizacje i stany

Narzędzia do kontroli lokalizacji, zamknięć półek i procesów magazynowych.

| Narzędzie | Zakres |
|:---|:---|
| **AL_AUDYT** | Wyniki audytu i klasyfikacja INFO |
| **FORMATKA_59** | Osobny proces kontroli jakości |
| **GODZINY_MDT** | Analiza MDT i lokalizacji według godzin |
| **STOCK** | Zamknięcia półek, wybrane godziny, operatorzy i powtórzenia |
| **Scalanie** | Wybór lokalizacji i eksport wyników |
| **Konsolidacja** | Wyszukiwanie lokalizacji do potencjalnej konsolidacji |

Filtry obejmują odpowiednie `MP1 / MP2 / MP3`, zależnie od narzędzia. Nie wszystkie moduły stosują te same zasady: np. **FORMATKA_59** ma własną logikę dotyczącą MP2. Aplikacja nie narzuca jednej reguły na wszystkie raporty.

<a name="mr-tools"></a>

### 05 / Inne · Narzędzia codzienne

| Narzędzie | Zastosowanie |
|:---|:---|
| **Analiza przestojów** | Analiza kwalifikujących się przerw i danych pracowników |
| **ARTLTT** | Przygotowanie plików LTT CSV z nazw artykułów |
| **Kreseczki** | Lokalny generator i druk kodów kreskowych Code 128 |

<a name="mr-bot"></a>

## Mr. Bot · Asystent aplikacji

Mr. Bot to **wbudowany, animowany asystent** Mr. Robot, a nie oddzielna usługa internetowa. Pomaga korzystać z funkcji aplikacji, objaśnia pojęcia magazynowe i zasady raportów, korzystając z lokalnych dialogów i dokumentacji w językach **PL, RU, EN i UK**.

| Element | Działanie |
|:---|:---|
| **Zapytaj Mr. Bota** | Odpowiedzi na obsługiwane pytania o moduły, import raportów, filtry i codzienną pracę |
| **Baza wiedzy i instrukcje** | Objaśnienia udokumentowanych obliczeń, procesów i sposobu korzystania z narzędzi |
| **Animowany asystent** | Reakcje wizualne na ładowanie, przetwarzanie, sukces, kopiowanie czy błędy |
| **Funkcje Intelligence** | Kontekstowe objaśnienia w obsługiwanych widokach KPI, RS, MP i STOCK; Obsada Intelligence osobno podsumowuje historię pracy |

> [!NOTE]
> Odpowiedzi Mr. Bota offline opierają się na przygotowanej wiedzy i regułach dialogu. **Nie jest to chatbot AI działający w chmurze**, nie przegląda samodzielnie systemów firmowych i nie tworzy nowych wyników bez wczytanych danych.

<a name="mr-bridge"></a>

## Integracje · Mr. Robot Bridge

Bridge to **opcjonalne rozszerzenie Edge / Chrome**, aktualnie w wersji **0.3.29** w tym repozytorium. OpenReports pobiera uprawnione raporty WMS do lokalnej analizy Excel, a folder lokalnej bazy Obsada konfiguruje się osobno w ustawieniach Mr. Robot.

| Połączenie | Co robi | Czego **nie** robi |
|:---|:---|:---|
| **OpenReports** | Uruchamia obsługiwane raporty WMS i pobiera XLSX do lokalnej analizy | Nie omija uprawnień WMS, nie przechowuje hasła i nie zastępuje obliczeń modułów |
| **Folder MrRobot** | Lokalny folder do kopii bezpieczeństwa i wymiany bazy Obsada | Nie jest połączeniem SharePoint ani dostępem do OpenReports |

<a name="mr-architecture-reference"></a>

```mermaid
flowchart TB
 subgraph Sources["ŹRÓDŁA DANYCH"]
  wms["Dozwolone raporty WMS"] --> bridge["Opcjonalny Bridge"]
  manual["Import XLSX / CSV"]
  folder["Folder MrRobot · lokalny XLSX"]
 end
 subgraph PWA["Browser / PWA · Vue 3 · Service Worker"]
  subgraph Local["PRZESTRZEŃ LOKALNA"]
   process["Przetwarzanie · SheetJS / workers"] --> reports["KPI · RS · MP · Inne"]
   obsada["Obsada · planowanie / historia"] <--> browser["Pamięć lokalna · szkice"]
   process <--> browser
   bot["MR. BOT · offline"]
  end
  profile["Synchronizacja profilu"]
  shared["Wspólna Obsada · różnica / cały plik"]
  shared <--> obsada
 end
 bridge --> process
 manual --> process
 folder <--> obsada
 subgraph Cloud["SUPABASE · opcjonalna chmura"]
  auth["Auth · konta / sesje"]
  pg["PostgreSQL · dostęp / rewizje / obecność"]
  storage["Prywatny Storage · wersje XLSX"]
 end
 profile <--> auth
 profile <--> pg
 shared <--> pg
 shared <--> storage
 reports --> output["Excel / CSV / druk"]
 obsada --> output
```

Schemat oddziela lokalne przetwarzanie raportów, Obsada w trybie lokalnym lub wspólnym i tożsamość w chmurze. Tylko autoryzowany wspólny skoroszyt trafia do prywatnego Storage; to nie jest synchronizacja WMS na żywo.

**Konfiguracja rozszerzenia**

1. Pobierz [archiwum Bridge v0.3.29](../downloads/OpenReports-Bridge-v0.3.29.zip) i rozpakuj je.
2. Otwórz `edge://extensions` lub `chrome://extensions`, włącz **Tryb dewelopera**, wybierz **Załaduj rozpakowane** i wskaż folder zawierający `manifest.json`.
3. W Mr. Robot przejdź do **Ustawienia → Bridge** i skonfiguruj dostęp oraz foldery pobierania.
4. W razie potrzeby w Ustawienia → Bridge wybierz osobno **Folder MrRobot** do zapisu i wymiany lokalnej bazy Obsada.

**Kod rozszerzenia:** [extension/openreports-bridge/](../extension/openreports-bridge/) · **Wersja:** `0.3.29` · **Uwaga:** rozpakowane rozszerzenie aktualizuje się ręcznie, a polityka firmowa może ograniczać jego instalację.

## Instalacja

**[Otwórz działającą aplikację](https://horkiroman4408-cyber.github.io/Mr.-Robot-App/)** lub zainstaluj ją jako PWA:

| Platforma | Instalacja |
|:---|:---|
| **Windows / macOS** | Edge / Chrome → opcja **Zainstaluj aplikację** |
| **Android** | Menu Chrome → **Zainstaluj aplikację** (jeśli dostępne) |
| **iPhone** | Safari → **Udostępnij** → **Do ekranu początkowego** |

Pierwsze otwarcie wymaga internetu do zapisania zasobów PWA. Następnie wcześniej zapisane narzędzia i dane lokalne mogą działać offline. **Nowe raporty WMS i aktualizacje aplikacji nadal wymagają sieci.** Dane w przeglądarce nie zastępują bezpiecznej kopii pliku XLSX.

## Architektura · Local-first

Mr. Robot łączy **Vue 3**, analizę XLSX przez **SheetJS**, procesy **Web Workers**, trwałą pamięć **IndexedDB** i instalowalną powłokę **Service Worker**. Bridge pozostaje niezależny od obliczeń lokalnych.

```text
Mr.-Robot-App/
├── index.html                         Interfejs Vue
├── css/                               Style aplikacji i modułów
├── js/
│   ├── app.js                         Główny stan aplikacji
│   ├── obsada-planner.js              Obsada, baza lokalna, eksport XLSX
│   ├── obsada-team-intelligence.js    Podsumowania godzin i dni pracy
│   ├── obsada-merge.js                Reguły scalania baz
│   ├── obsada-unified-history.js      Historia po uzgodnieniu źródeł
│   ├── changelog.js                   „Co nowego”
│   └── workers/                       Obsługa raportów w tle
├── extension/openreports-bridge/      Opcjonalne rozszerzenie
├── downloads/                         Archiwa wydań
├── tests/                             Testy projektu
├── manifest.webmanifest               Metadane PWA
└── sw.js                              Pamięć offline i aktualizacje
```


## Dane, prywatność i ograniczenia

- Pliki Excel są analizowane w przeglądarce. Eksport lub połączenie z uprawnionym systemem następuje w wyniku wybranego działania.
- Dane lokalne mogą być zapisane w IndexedDB i uprawnionym folderze. Wyczyszczenie pamięci przeglądarki lub utrata dostępu może ograniczyć ich dostępność; wykonuj kopie zapasowe.
- Bridge wymaga uprawnień do systemów źródłowych. Mr. Robot nie nadaje dodatkowego dostępu.
- Do publicznych zgłoszeń dodawaj wyłącznie zanonimizowane przykłady. **Nie publikuj** rzeczywistych danych pracowników ani poufnych raportów firmy.
- Aplikacja wspiera pracę operacyjną, ale nie zastępuje oficjalnych systemów WMS, HR ani rozliczeń płacowych.

[← Wróć do opisu produktu](../README.pl.md)
