# Kawonia — Kawiarnia Florystyczna (Mysłowice)

Flagowa strona internetowa dla kawiarni i kwiaciarni **Kawonia** przy ul. Mikołowskiej 5B w Mysłowicach, zintegrowana z **Firebase Hosting** i **Cloud Firestore** (projekt `kawonia-cc7ca`).

## Struktura strony i funkcje

- `/` (`index.html`) — Strona główna z pełnoekranowym zdjęciem w tle, statusem **Otwarte teraz**, podglądem stref Kawiarnia & Kwiaciarnia, interaktywną **Kartą stałego klienta**, godzinami otwarcia i galerią z lightboxem.
- `/aktualnosci/` — Sezonowa oferta i wydarzenia.
- `/o-nas/` — Historia miejsca oraz filary marki.
- `/kawiarnia/` — Menu kawy, napojów i słodkości z filtrami kategorii + interaktywna Karta stałego klienta.
- `/kwiaciarnia/` — Cennik florystyczny + **Konfigurator bukietu**, który przekazuje konfigurację prosto do formularza rezerwacji.
- `/galeria/` — Filtrowana galeria prawdziwych zdjęć z dostępnym lightboxem (`←` / `→` / `Esc`).
- `/kontakt/` — Dane kontaktowe (w tym `kawonia.myslowice@gmail.com`) z przyciskami szybkiego kopiowania, godziny otwarcia oraz interaktywna mapa Google.
- `/rezerwacja/` — Formularz rezerwacji stolika, bukietu lub florystyki zapisujący zgłoszenia bezpośrednio do kolekcji `reservations` w Firestore.

## Integracja z Firebase i CMS pod przyszły panel admina

Warstwa `js/firebase-cms.js` łączy stronę z projektem Firebase `kawonia-cc7ca` (Web App `1:1010882620926:web:e3cb228da7df04828264af`):

- **Live Sync (`onSnapshot`)**: Kolekcja `siteContent` (`global`, `home`, `aktualnosci`, `onas`, `kawiarnia`, `kwiaciarnia`, `galeria`, `kontakt`, `rezerwacja`) automatycznie aktualizuje teksty, menu, zdjęcia tła, galerię i baner sezonowy bez przebudowywania strony.
- **Bezpieczny fallback**: Jeśli baza Firestore nie jest jeszcze utworzona lub użytkownik jest offline, strona wyświetla pełną treść z HTML bez migotania.
- **Dane początkowe**: Szablon wszystkich dokumentów znajduje się w `data/seed-content.json`.
- **Reguły bezpieczeństwa**: Zdefiniowane w `firestore.rules` (publiczny odczyt `siteContent`, walidowany zapis nowych rezerwacji w `reservations`, odczyt rezerwacji i edycja treści wyłącznie dla administratorów).

### Jednorazowa aktywacja Firestore w konsoli (wymaga uprawnień Właściciela projektu)

Konto Edytora nie może utworzyć pierwszej instancji Firestore przez CLI (`403`). Aby włączyć bazę:
1. Otwórz [Firebase Console — kawonia-cc7ca](https://console.firebase.google.com/project/kawonia-cc7ca/firestore).
2. Kliknij **Utwórz bazę danych** (*Create database*).
3. Wybierz lokalizację **`europe-central2` (Warszawa)** i tryb produkcyjny.
4. Po utworzeniu bazy wdróż reguły i hosting:

```powershell
npx -y firebase-tools@latest deploy --only firestore:rules,hosting --project kawonia-cc7ca
```
