<p align="center">
  <img src="./docs/media/mr-robot-cover.png" alt="Mr. Robot — Warehouse Operations Workspace; ilustracja koncepcyjna nowoczesnego magazynu" width="1100" />
</p>

<h1 align="center">Operacje magazynowe. Jedno środowisko pracy.</h1>
<p align="center">Mr. Robot przekształca dozwolone raporty Excel i WMS w analizę wydajności, godzinowe plany obsady, kontrole stanów i raporty operacyjne. Działa jako instalowalna aplikacja PWA typu local-first z opcjonalnymi kontami i wspólną Obsada w chmurze.</p>

<p align="center"><a href="https://horkiroman4408-cyber.github.io/Mr.-Robot-App/"><b>Uruchom Mr. Robot</b></a> · <a href="#mr-start">Szybki start</a> · <a href="#mr-workspace">Moduły</a> · <a href="#mr-cloud">Konta w chmurze</a> · <a href="#mr-shared-obsada">Wspólna Obsada i współpraca</a> · <a href="#mr-architecture">Architektura</a> · <a href="#mr-documentation">Dokumentacja</a></p>
<p align="center"><a href="./README.md">English</a> · <b>Polski</b> · <a href="./README.ru.md">Русский</a></p>

<p align="center">
  <img alt="Version 4.2.2" src="./docs/media/badges/version.svg">
  <img alt="Installable PWA" src="./docs/media/badges/pwa.svg">
  <img alt="Local-first" src="./docs/media/badges/local-first.svg">
  <img alt="Four interface languages" src="./docs/media/badges/languages.svg">
</p>

<p align="center"><sub>Ilustracja koncepcyjna · nie jest zdjęciem rzeczywistego obiektu ani zrzutem ekranu aplikacji.</sub></p>

---

## Nowości w 4.2.2 · 2 stycznia 2027

- **Okres grafiku:** KPI → Bazy. Wybierz miesiąc i rok lub użyj strzałek. Bieżący okres jest widoczny na przycisku i dotyczy grafików SINSAY oraz MOHITO.
- **Karta pracownika → Procesy:** uprawnione konto w chmurze odczytuje opublikowane przydziały ze wspólnej Obsada, bez otwierania planowania i zapisu do bazy. Profil lokalny lub gość korzysta z danych lokalnych. Grafik pracownika wymaga pliku grafiku; przydział nie potwierdza obecności.
- **Interfejs:** kompaktowe źródło z odświeżaniem, wyśrodkowane puste stany i opis HUB uwzględniający lokalne raporty oraz współpracę.

---

<a name="mr-start"></a>

## Szybki start

1. **Otwórz** [aplikację](https://horkiroman4408-cyber.github.io/Mr.-Robot-App/) w przeglądarce. Wybierz konto w chmurze, profil lokalny lub tryb gościa. Instalacja jest opcjonalna.
2. **Wybierz** moduł i wczytaj dozwolony raport XLSX/CSV lub skorzystaj z opcjonalnego Bridge dla obsługiwanych raportów WMS. W Obsada otwórz bazę lokalną lub wspólną, jeżeli Twoje konto w chmurze uzyskało dostęp.
3. **Pracuj** z wynikami: ustaw filtry i normy, sprawdź szczegóły, zaplanuj przydziały, a następnie wyeksportuj lub wydrukuj dane tam, gdzie jest to dostępne.

> [!TIP]
> Aplikację można poznać bez podłączania WMS. Do demonstracji używaj plików anonimowych lub syntetycznych.

## Z myślą o codziennej pracy magazynu

Dane operacyjne rzadko znajdują się w jednym pliku: raporty KPI, harmonogramy zmian i eksporty WMS służą różnym celom. Mr. Robot zachowuje zasady obliczeń poszczególnych procesów i łączy je w jednym spójnym środowisku.

| Sytuacja | Praca w Mr. Robot | Wynik |
|:---|:---|:---|
| Zakończyła się zmiana | KPI → wybór procesu i zakresu → przegląd norm i wyników | Podsumowanie wydajności, rekordy, dostępny Excel i druk |
| Trzeba rozplanować pracowników | Obsada → data i zespoły → przydziały godzinowe | Stan osobowy, plan na jutro i analiza historii |
| Trzeba sprawdzić towar lub lokalizację | RS albo MP → porównanie SKU, półek, audytów lub zdarzeń STOCK | Wybrane rekordy, wyjątki i dane do skopiowania lub eksportu |
| Raport jest potrzebny ponownie | Ręczny import pliku lub pobranie obsługiwanego raportu przez Bridge | Powtarzalna analiza bez ręcznego odtwarzania formuł |

Celem nie jest zastąpienie WMS ani HR, lecz wygodniejsze wykorzystanie już dostępnych danych w codziennej pracy.

<a name="mr-workspace"></a>

## Moduły

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>KPI · Wydajność</h3>
      <p>Normy właściwe dla procesów, wyniki, wyszukiwanie pracowników, neutralne statystyki i wyjaśnienia obliczeń.</p>
      <p><b>Audyt · Scalanie · Rozkładanie · NADWE · VAS · Dec Oversell</b></p>
      <a href="./docs/WORKFLOWS.pl.md#mr-kpi">Poznaj KPI →</a>
    </td>
    <td width="50%" valign="top">
      <h3>Obsada · Planowanie</h3>
      <p>Przydziały godzinowe, równoległe zespoły, matryca kompetencji, propozycje procesów, plan na jutro i wymiana baz lokalnych lub wspólna baza w chmurze.</p>
      <p><b>Rozstawienie · Planowanie · Plan na jutro · Umiejętności · Analiza</b></p>
      <a href="./docs/WORKFLOWS.pl.md#mr-obsada">Poznaj Obsada →</a>
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>RS · Tote i audyty</h3>
      <p>Wyszukiwanie tote po SKU/EAN, analiza audytów RET i wskazywanie tote o małych ilościach do scalania według reguł.</p>
      <p><b>Tote Finder · Audyt Geek · Scalanie Geek</b></p>
      <a href="./docs/WORKFLOWS.pl.md#mr-rs">Poznaj RS →</a>
    </td>
    <td valign="top">
      <h3>MP · Lokalizacje</h3>
      <p>Analiza lokalizacji, zdarzeń w czasie, zamknięć półek, audytów, konsolidacji i eksportów.</p>
      <p><b>FORMATKA_59 · GODZINY_MDT · STOCK · Konsolidacja</b></p>
      <a href="./docs/WORKFLOWS.pl.md#mr-mp">Poznaj MP →</a>
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>Inne · Narzędzia codzienne</h3>
      <p>Analiza przestojów, tworzenie plików CSV LTT i lokalne generowanie kodów kreskowych Code 128.</p>
      <p><b>Analiza przestojów · ARTLTT · Kreseczki</b></p>
      <a href="./docs/WORKFLOWS.pl.md#mr-tools">Poznaj narzędzia →</a>
    </td>
    <td valign="top">
      <h3>Mr. Bot · Intelligence</h3>
      <p>Kontekstowe wskazówki, wyjaśnienia obsługiwanych obliczeń i animowany asystent aplikacji.</p>
      <p><b>Wiedza offline · PL / RU / EN / UK</b></p>
      <a href="./docs/WORKFLOWS.pl.md#mr-bot">Poznaj Mr. Bot →</a>
    </td>
  </tr>
</table>

### Istotne szczegóły

- **KPI:** NADWE i VAS korzystają z jednego raportu, ale mają niezależne filtry i normy. Dec Oversell uwzględnia wyłącznie rekordy DecScal, również czas z wierszy bez liczby sztuk.
- **Obsada:** kilka zespołów może mieć te same godziny zmiany, również po północy. Wymiana lokalnych baz XLSX pokazuje konflikty przed scaleniem.
- **Intelligence:** obsługiwane wartości są powiązane z kontekstem i regułami obliczeń. Mr. Bot korzysta z przygotowanej wiedzy offline, a nie z usługi AI w chmurze.

---

<a name="mr-cloud"></a>

## Mr. Robot · Konta w chmurze

Mr. Robot oferuje opcjonalne konta oparte na **Supabase Auth i PostgreSQL** oraz niezależnie autoryzowaną wspólną bazę Obsada.

| Konto w chmurze | Profil lokalny | Tryb gościa |
|:---|:---|:---|
| E-mail i hasło; potwierdzenie rejestracji kodem z wiadomości. | Bez e-maila i hasła; zapis na urządzeniu. | Praca bez zapisanego profilu. |
| Synchronizacja danych profilu, standardowego awatara, motywu i języka. | Preferencje pozostają w tej przeglądarce lub na urządzeniu. | Bez synchronizacji konta. |

- Zaloguj się na komputerze lub telefonie na to samo konto. Automatyczne logowanie jest opcjonalne.
- Hasło, e-mail, usunięcie konta i inne sesje są dostępne w **Ustawienia → Mój profil → Konto w chmurze**. Usunięcie zapisanego konta z urządzenia nie usuwa konta z chmury.
- **Mr. Robot Bridge** pokazuje stan połączenia Supabase osobno od OpenReports i Folder MrRobot.
- Urządzenia na liście to sesje przeglądarki/PWA i ostatnia aktywność, a nie dokładny status online.
- **Synchronizacja profilu obejmuje dane konta i preferencje.** Wspólna Obsada to oddzielna usługa z kontrolą dostępu. Inne raporty Excel, WMS, zdjęcia własne i pliki Bridge pozostają lokalne.
- MR. BOT zawiera instrukcje i odpowiedzi o kontach we wszystkich czterech językach interfejsu.

Logowanie i synchronizacja w chmurze wymagają internetu. Narzędzia lokalne nadal działają jak wcześniej; dostarczanie wiadomości zależy od dostawcy poczty.

---

<a name="mr-shared-obsada"></a>

## Wspólna Obsada i współpraca

Te same narzędzia planowania, historii, zespołów, kompetencji i obsady pracują z lokalnym plikiem XLSX lub wspólnym skoroszytem w chmurze. Tryby są niezależne.

- **Dostęp:** potwierdzone konto wymaga indywidualnej zgody. Właściciel w Mr. Robot Admin zarządza dostępem, użytkownikami, sesjami, ostatnią zmianą bazy i rejestrem zmian dostępu.
- **Wspólna baza:** uprawnieni użytkownicy otwierają ten sam wersjonowany XLSX. Zainicjuj plikiem tylko pustą bazę; nie importuj ponownie przy każdym logowaniu.
- **Synchronizacja:** atomowa publikacja rewizji, Realtime i awaryjne odpytywanie. Pełny XLSX pozostaje w prywatnym Storage; odbiorcy mogą korzystać z różnic bajtowych sprawdzanych SHA-256 lub pobrać cały plik. Konflikt zachowuje szkic i chroni przed cichym nadpisaniem.
- **Kontrola rewizji:** Identyczne przydziały zachowują datę zapisu; niezmienione bajty XLSX lub niezmieniony model aplikacji nie są publikowane ponownie. Rewizja to zatwierdzona publikacja skoroszytu, nie wersja aplikacji ani pojedyncza godzina.
- **Wydajność:** Odczyt wspólnego XLSX działa w Web Worker, jeśli jest dostępny; główny wątek obsługuje interfejs.
- **Odzyskiwanie:** 10 ostatnich zatwierdzonych wersji i dzienne punkty z ostatnich 7 dni; starsze wersje są sprzątane. Kopie lokalne i ręczne pozostają dostępne.
- **Historia wersji:** Ustawienia → Dane i kopie zapasowe → Wersje w chmurze; przycisk Historia zmian na karcie wspólnej bazy Obsada pokazuje zatwierdzone zmiany przydziałów. Dzwonek otwiera ostatnią aktywność współpracowników i powiadomienia systemowe, ze szczegółami zdarzeń i wyskakującymi kartami. Historia procesów jest w Analiza → Historia procesów. Uczestnicy mogą porównać dostępne wersje i pobrać XLSX. Właściciel może porównać z bieżącą wersją i przywrócić kopię jako nową rewizję. Niewysłany szkic lub konflikt blokuje przywracanie. Pliki przeglądarki, baza lokalna i kopie na dysku są oddzielne.
- **Powiadomienia i nawigacja:** Koledzy, dzwonek i profil są w prawym górnym rogu. Kliknij kartę lub baner, aby zobaczyć konkretne zdarzenie; kolejne identyczne godziny są grupowane. Odczyt zapisywany jest na urządzeniu. Wspólne centrum powiadomień obejmuje także komunikaty aplikacji: błędy, ostrzeżenia, import, eksport, kopiowanie i zapisy. Wyszukiwanie i filtry według typu, grupowanie powtórzeń, czyszczenie przeczytanych, wyjaśnienia przyczyn i zalecane działania. Lokalna historia przechowuje do 100 bezpiecznych zdarzeń przez 7 dni na profil; pełne komunikaty pozostają tylko w bieżącej sesji. Pełna historia zmian pozostaje w Obsada, a centrum pokazuje konkretne zdarzenia. Błędy wymagające poprawy pozostają widoczne w formularzach. Status i typ operacji powstają w module, nie na podstawie słów komunikatu. Wyniki raportów pokazują nazwę pliku i rzeczywiste liczniki; niezgodności audytu nie są błędami aplikacji. Szczegóły techniczne są dostępne przy błędach i ostrzeżeniach.
- **Koledzy:** członkowie widzą imię, awatar, status online, aktualny moduł i ostatnią aktywność. Ostatni sygnał pozostaje do 7 dni. Odświeżanie co ok. 30 sekund, offline po ok. 90 sekundach bez sygnału plus opóźnienie odświeżenia. Bez historii nawigacji i zawartości plików. Użytkownik otrzymuje informację o widoczności aktywności; brak przełącznika ukrywania.

Tryb wspólny wymaga internetu i dostępu do bazy. Narzędzia lokalne nadal pracują niezależnie. Dostęp nie nadaje uprawnień WMS.

<a name="mr-architecture"></a>

## Architektura

Aplikacja local-first z opcjonalną tożsamością w chmurze i wspólną bazą Obsada z kontrolą dostępu. Import ręczny działa niezależnie od Bridge.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/architecture-pl-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/architecture-pl.png">
    <img src="./docs/media/architecture-pl.png" width="1000" alt="Architektura Mr. Robot: WMS, import ręczny, lokalne przetwarzanie, Obsada, pamięć przeglądarki, eksport i wspólna Obsada i usługi Supabase.">
  </picture>
</p>

[Edytowalny schemat architektury (Mermaid)](./docs/WORKFLOWS.pl.md#mr-architecture-reference)

| Warstwa | Implementacja |
|:---|:---|
| Interfejs | Vue 3, HTML, CSS i JavaScript |
| Przetwarzanie danych | SheetJS dla arkuszy; Web Workers dla obsługiwanych parserów raportów |
| Pamięć lokalna | IndexedDB, preferencje lokalne i skonfigurowany folder XLSX Obsada |
| Tożsamość i synchronizacja profilu | Supabase Auth i PostgreSQL |
| Wspólna Obsada i współpraca | PostgreSQL (rewizje, dostęp, aktywność), prywatny Storage (wersje XLSX); różnice, Realtime i odpytywanie |
| Dystrybucja | GitHub Pages, Web App Manifest i Service Worker |
| Integracja | Oddzielne, opcjonalne rozszerzenie OpenReports Bridge |

[Przewodnik deweloperski (RU)](./DEVELOPMENT.md) · [Workery](./js/workers/) · [Kod Bridge](./extension/openreports-bridge/) · [Testy regresji](./tests/)

Schemat oddziela lokalne przetwarzanie raportów, Obsada w trybie lokalnym lub wspólnym i tożsamość w chmurze. Tylko autoryzowany wspólny skoroszyt trafia do prywatnego Storage; to nie jest synchronizacja WMS na żywo.

## Opcjonalne integracje

**OpenReports Bridge v0.3.29** (Edge / Chrome) pobiera obsługiwane raporty, do których użytkownik ma dostęp, do lokalnej analizy Excel. Nie przyznaje uprawnień WMS, nie przechowuje hasła logowania i nie zastępuje reguł procesów.

**Folder MrRobot** konfiguruje się osobno do kopii zapasowych i wymiany lokalnych baz Obsada. Nie jest to aktywna synchronizacja SharePoint.

[Pobierz Bridge v0.3.29](./downloads/OpenReports-Bridge-v0.3.29.zip) · [Konfiguracja i uprawnienia](./docs/WORKFLOWS.pl.md#mr-bridge)

---

## Instalacja

Aplikacja działa bezpośrednio w przeglądarce lub po zainstalowaniu jako PWA.

| Platforma | Instalacja |
|:---|:---|
| Windows / macOS | Edge lub Chrome → Zainstaluj aplikację |
| Android | Menu Chrome → Zainstaluj aplikację (jeśli dostępne) |
| iPhone / iPad | Safari → Udostępnij → Do ekranu początkowego |

Pierwsze uruchomienie wymaga połączenia z internetem. Zapisane narzędzia i dane lokalne mogą działać offline; nowe raporty WMS i aktualizacje wymagają sieci. Interfejs jest dostępny po polsku, rosyjsku, angielsku i ukraińsku oraz w sześciu motywach.

## Dane i prywatność

- Supabase obsługuje logowanie, preferencje, sesje, wybraną wspólną bazę Obsada i obecność zespołu. Pozostałe raporty i własne zdjęcia nie są wysyłane podczas synchronizacji profilu.

- Analiza arkuszy działa w przeglądarce; eksport oraz dozwolone integracje są świadomymi działaniami użytkownika.
- Lokalne raporty, preferencje i dane planowania mogą pozostawać w pamięci przeglądarki. Zachowuj kopie przed czyszczeniem danych lub wymianą baz.
- Dostęp do WMS i folderów lokalnych podlega posiadanym uprawnieniom.
- W publicznych zgłoszeniach używaj anonimowych przykładów. Nie publikuj prawdziwych danych pracowników ani poufnych raportów.
- Mr. Robot wspiera pracę operacyjną, ale nie jest oficjalnym systemem WMS, HR ani systemem płacowym.

<a name="mr-documentation"></a>

## Dokumentacja

| Materiał | Zawartość |
|:---|:---|
| [Przewodnik po procesach](./docs/WORKFLOWS.pl.md) | Pełny katalog modułów, zasady Obsada, raporty i Intelligence |
| [Konfiguracja Bridge](./docs/WORKFLOWS.pl.md#mr-bridge) | Połączenie, uprawnienia i folder lokalnej bazy |
| [Przewodnik deweloperski (RU)](./DEVELOPMENT.md) | Struktura kodu i utrzymanie aplikacji |
| [Historia zmian](./js/changelog.js) | Wersje i szczegóły wydań |
| [GitHub Issues](https://github.com/horkiroman4408-cyber/Mr.-Robot-App/issues) | Odtwarzalne zgłoszenia błędów i propozycje funkcji |

---

## Projekt, autor i prawa

Autorem projektu jest **Raman Horki**. Pomysły, informacje zwrotne i odtwarzalne zgłoszenia błędów można przekazywać przez [GitHub Issues](https://github.com/horkiroman4408-cyber/Mr.-Robot-App/issues).

**Licencja:** [Mr. Robot Personal & Workplace Use License](./LICENSE.en.md) ([Polski](./LICENSE.pl.md) · [Русский](./LICENSE.ru.md) · [Українська](./LICENSE.uk.md)). Oficjalna aplikacja jest bezpłatna do użytku osobistego i wewnętrznych zadań służbowych, również w innych organizacjach. Modyfikowanie oryginalnego kodu, również na potrzeby prywatne lub wewnętrzne, wymaga odrębnej zgody, z wyjątkiem uprawnień wynikających niezależnie z prawa lub licencji komponentów zewnętrznych. Publikowanie, sprzedaż i rozpowszechnianie innych wersji również wymaga odrębnych uprawnień lub zgody. **Nie jest to licencja open source.** Obowiązują odrębne [licencje komponentów zewnętrznych](./THIRD_PARTY_NOTICES.md), a zgoda dotyczy tylko materiałów, do których licencjodawca ma prawa.

---
<div align="center">
  <sub>© 2026 Raman Horki</sub>
</div>
