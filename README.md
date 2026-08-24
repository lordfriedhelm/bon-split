# Bon-Split

Kassenbon fotografieren, Positionen prüfen, fair zwischen zwei Personen aufteilen.

Läuft komplett auf dem Gerät — kein Upload, kein Server, kein Konto. Erkennung per
[ppu-paddle-ocr](https://github.com/PT-Perkasa-Pilar-Utama/ppu-paddle-ocr) (PaddleOCR),
Bon-Zuschnitt per [scanic](https://github.com/marquaye/scanic), Fallback-OCR über
[Tesseract.js](https://github.com/naptha/tesseract.js).

**App öffnen:** über die GitHub-Pages-Adresse dieses Repos, dann „Zum Startbildschirm
hinzufügen" — danach läuft sie wie eine normale App, auch offline.

## Dateien

- `index.html` — die komplette App, eine einzige Datei
- `sw.js` — Service Worker für Offline-Fähigkeit nach dem ersten Einsatz
- `test.html` — automatisierte Tests für die Bon-Parsing-Logik

## Entwickeln

Lokal testen: einen beliebigen statischen Server im Projektordner starten, z. B.

```bash
python -m http.server 5173
```

und `http://localhost:5173` öffnen.
