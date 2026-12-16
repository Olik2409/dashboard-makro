# Czy krzywa Phillipsa działa w Polsce?

Dashboard makroekonomiczny: inflacja HICP i stopa bezrobocia w Polsce w latach 2004-2026 na tle strefy euro.

Projekt zaliczeniowy z przedmiotu Computer Science (Akademia Leona Koźmińskiego), wariant 1: Dashboard makroekonomiczny.

- **Działająca strona:** https://olik2409.github.io/dashboard-makro/
- **Strona testowa dostępu do API:** https://olik2409.github.io/dashboard-makro/test-api.html
- **Autorzy:** Oliwier Kochanowicz (54819), Emilia Skowrońska (54830), Roksana Skowrońska (54831)

## Pytanie badawcze

Klasyczna krzywa Phillipsa zakłada ujemną zależność między bezrobociem a inflacją. Dashboard sprawdza, czy taka zależność występuje w polskich danych miesięcznych i jak zmienia się w zależności od wybranego okresu.

Wynik zależy od okresu, co jest główną obserwacją projektu:

| Okres | Korelacja Pearsona (bezrobocie, inflacja) | Wniosek |
|---|---|---|
| 2004-2026 | r = -0,31 (n = 274) | znak zgodny z teorią, zależność słaba |
| 2004-2019 | r = +0,22 (n = 192) | brak krzywej Phillipsa |
| 2021-2023 | r = -0,70 (n = 36) | silna zależność ujemna w okresie szoku inflacyjnego |

Wartości pochodzą z danych Eurostatu pobranych 16.12.2026 i mogą się zmienić po publikacji nowego miesiąca lub rewizji danych.

## Co pokazuje dashboard

1. Kafelki z ostatnią wartością inflacji, bezrobocia i wskaźnika nędzy w Polsce oraz zmianą rok do roku.
2. Wykres liniowy inflacji HICP: Polska i strefa euro.
3. Wykres liniowy stopy bezrobocia: Polska i strefa euro.
4. Wykres punktowy krzywej Phillipsa dla Polski (oś X: bezrobocie, oś Y: inflacja, kolor: rok).
5. Wykres wskaźnika nędzy (inflacja + bezrobocie): Polska i strefa euro.
6. Wspólny filtr okresu, który przelicza wszystkie wykresy, miary i interpretację.
7. Sekcję „Sprawdź obliczenie” ze wzorami i podstawionymi liczbami.
8. Osobne komunikaty dla ładowania, pustego zakresu (lata 2000-2003, sprzed początku pobieranych danych) i błędu API (z przyciskiem „Spróbuj ponownie”).
9. Tryb zapasowy „Wczytaj własny plik” (CSV, XLS, XLSX), czyli prototyp z Zadania 1.

## Źródła danych

Publiczne API Eurostatu (Statistics API, format JSON-stat 2.0). Nie wymaga klucza i zwraca nagłówek `Access-Control-Allow-Origin: *`, więc żądania wykonuje bezpośrednio przeglądarka.

| Wskaźnik | Zbiór | Definicja | Jednostka | Częstotliwość |
|---|---|---|---|---|
| Inflacja HICP | `prc_hicp_minr` | zmiana indeksu HICP względem tego samego miesiąca poprzedniego roku (`unit=RCH_A`, `coicop18=TOTAL`) | % | miesięczna |
| Stopa bezrobocia | `une_rt_m` | bezrobotni jako odsetek ludności aktywnej zawodowo, dane wyrównane sezonowo (`s_adj=SA`, `unit=PC_ACT`) | % | miesięczna |

Obszary: `PL` (Polska) i `EA21` (strefa euro, 21 państw).

Adresy żądań:

```
https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/prc_hicp_minr?format=JSON&lang=EN&unit=RCH_A&coicop18=TOTAL&geo=PL&geo=EA21&sinceTimePeriod=2004-01
https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/une_rt_m?format=JSON&lang=EN&s_adj=SA&age=TOTAL&sex=T&unit=PC_ACT&geo=PL&geo=EA21&sinceTimePeriod=2004-01
```

Uwaga metodologiczna: stopa bezrobocia Eurostatu (definicja BAEL) jest niższa niż stopa bezrobocia rejestrowanego GUS. To inna definicja, a nie błąd danych.

Plik `dane/dane_polska.csv` zawiera te same dwie serie dla Polski (pobrane z Eurostatu 10.12.2026, zgodność z API sprawdzona ponownie 16.12.2026) w formacie prototypu: `data, wskaznik, wartosc, jednostka`. Plik `dane/proba.csv` to fikcyjna próbka z instrukcji.

## Obliczenia po stronie klienta

Wszystkie miary liczy przeglądarka w module `src/calc/indicators.ts` (czyste funkcje, bez dostępu do sieci i interfejsu).

| Miara | Wzór | Przykład sprawdzony ręcznie |
|---|---|---|
| Zmiana rok do roku w punktach procentowych | wartość(t) − wartość(ten sam miesiąc rok wcześniej) | inflacja PL: 3,7% (2026-10) − 2,8% (2025-10) = +0,9 pp |
| Wskaźnik nędzy | inflacja(t) + bezrobocie(t) | PL 2026-10: 3,7 + 3,6 = 7,3 pkt |
| Korelacja Pearsona | r = Σ(xᵢ − x̄)(yᵢ − ȳ) / √(Σ(xᵢ − x̄)² · Σ(yᵢ − ȳ)²) | 2004-2026: −1299,44 / 4258,26 = −0,31 |

Stopy porównujemy w punktach procentowych, a nie w procentach, bo obie serie są już wyrażone w %.

## Kluczowy fragment kodu

Odczyt obserwacji z formatu JSON-stat w `src/api/eurostat.ts` (funkcja `parseJsonStatResponse`). API zwraca wartości jako płaski słownik, a nie tabelę. Pozycję obserwacji wyznacza wzór:

```
indeks = pozycja_geo × liczba_okresów + pozycja_okresu
```

Brak klucza w słowniku oznacza brak danych i zostaje brakiem (`null`), a nie zerem.

Jak sprawdziliśmy poprawność:

1. Test w Postmanie (żądania 3 i 4): pojedyncza obserwacja z API dla lutego 2023 r. równa się wartości z arkusza (inflacja 17,2%, bezrobocie 2,7%).
2. Te same wartości widać na wdrożonej stronie w zakładce „Tabela danych”.
3. Testy jednostkowe obliczeń: `npm test` (8 testów, w tym przykład z instrukcji: stopa rosnąca z 5% do 6% to zmiana o 1 pp).

## Uruchomienie lokalne

Wymagany Node.js 22.18 lub nowszy.

```bash
npm install --legacy-peer-deps
npm run dev      # podgląd pod adresem http://localhost:3000
npm test         # testy obliczeń
npm run build    # buduje stronę do folderu docs/
```

Publikacja: GitHub Pages serwuje folder `docs/` z gałęzi `main`. Po zmianie kodu wystarczy `npm run build`, commit i push.

## Scenariusz demonstracji

**Typowa ścieżka**

1. Otwórz stronę. Dane pobierają się z API (widać stan ładowania, potem wykresy).
2. Ustaw filtr na 2021-2023. Korelacja zmienia się z −0,31 na −0,70, zmienia się też interpretacja i sekcja „Sprawdź obliczenie”.
3. Ustaw filtr na 2004-2019. Korelacja jest dodatnia (+0,22), więc krzywa Phillipsa w tym okresie nie działa.
4. Kliknij „Resetuj zakres”. W sekcji „Sprawdź obliczenie” pokaż zmianę r/r inflacji i porównaj z ręcznym obliczeniem.

**Pusty zakres**

1. Ustaw filtr na 2000-2003 (najpierw „Do”: 2003, potem „Od”: 2000).
2. Zamiast wykresów pojawia się komunikat „Brak danych w wybranym zakresie” z przyciskiem „Przywróć pełny zakres”. Dashboard pobiera dane od stycznia 2004 r.

**Przypadek błędu**

1. Otwórz narzędzia deweloperskie (F12), zakładka Network.
2. Kliknij prawym przyciskiem żądanie do `ec.europa.eu` i wybierz „Block request domain”.
3. Kliknij „Odśwież API”. Pojawia się komunikat o błędzie połączenia z przyciskiem „Spróbuj ponownie”.
4. Odblokuj domenę i kliknij „Spróbuj ponownie”. Dashboard wraca do działania.

**Prototyp (Zadanie 1)**

1. Kliknij „Wczytaj własny plik” i wskaż `dane/proba.csv`.
2. Dla 2025 r. inflacja wynosi 4%, bezrobocie 5%. Dla bezrobocia w 2024 r. brakuje punktu.
3. Po ustawieniu zakresu 2024-2025 rok 2023 znika.
4. Po zmianie jednej wartości w pliku i ponownym wczytaniu wykres się zmienia.
5. Plik bez kolumny `jednostka` daje komunikat „Brak wymaganej kolumny: jednostka”.

## Struktura repozytorium

```
src/api/eurostat.ts        pobieranie danych i przekształcenie JSON-stat do pól prototypu
src/calc/indicators.ts     obliczenia: zmiana r/r, wskaźnik nędzy, korelacja, interpretacja
src/charts/                wykresy i filtr okresu
src/components/            kafelki, komunikaty, sekcja „Sprawdź obliczenie”
src/importer/              import CSV, XLS, XLSX (prototyp z Zadania 1)
tests/                     testy jednostkowe obliczeń
dane/                      arkusz z danymi i próbka testowa
postman/                   kolekcja Postmana z opisami i testami
public/test-api.html       strona testowa dostępu do API z GitHub Pages
docs/                      zbudowana strona serwowana przez GitHub Pages
```

## Kolekcja Postmana

Plik `postman/Dashboard_makro_Eurostat.postman_collection.json`. Zawiera 5 żądań z opisami parametrów i pól odpowiedzi, zapisane przykładowe odpowiedzi oraz 23 testy: status HTTP, nagłówek CORS, struktura JSON-stat, typ i zakres wartości, zgodność z arkuszem oraz zachowanie przy błędnym zapytaniu (404).

Uruchomienie: Postman > Import > wskaż plik > Run collection.

## Historia pracy

1. Prototyp zbudowany w Google AI Studio (Build) z promptu startowego, przetestowany na próbce i zapisany w Git (pierwszy commit).
2. Żądania do API przygotowane i przetestowane w Postmanie.
3. Integracja z API wykonana w tym samym projekcie Google AI Studio z promptu integracyjnego (drugi commit).
4. Poprawki, testy jednostkowe i publikacja na GitHub Pages.

Przy projektowaniu i kodowaniu korzystaliśmy z narzędzi AI (Google AI Studio, Claude), zgodnie z zasadami projektu. Repozytorium nie zawiera żadnych kluczy ani haseł, bo API Eurostatu ich nie wymaga.
