/*
 * Bon-Split Service Worker.
 *
 * Warum diese Datei trotz "eine einzige Datei" existiert: ein Service Worker
 * kann nicht inline im HTML oder aus einer Blob-URL registriert werden -
 * Chrome verweigert das ausdrücklich ("URL protocol ... is not supported"),
 * das wurde vor dem Schreiben dieser Datei live geprüft. Eine minimale zweite
 * Datei ist der einzige Weg zu echter Offline-Fähigkeit; index.html bleibt
 * die einzige Datei, die man weitergeben muss - sw.js liegt daneben auf dem
 * Server und wird beim ersten (Online-)Besuch automatisch nachgeladen.
 *
 * Strategie ist bewusst zweigeteilt (live auf GitHub Pages als nötig erkannt,
 * nachdem ein reines Cache-first ein frisch gepushtes Update tagelang
 * verschluckt hätte):
 *
 *  - Eigene Dateien (index.html, sw.js selbst wird vom Browser separat
 *    geprüft): Netz zuerst. Ist online, kommt jedes Update sofort an, sobald
 *    es online geht - kein "der Cache blockiert die eigene neue Version".
 *    Nur wenn das Netz nicht erreichbar ist, springt der zuletzt bekannte
 *    Stand aus dem Cache ein - das liefert die geforderte Offline-Fähigkeit.
 *  - Externe Bausteine (Tesseract, ppu-paddle-ocr, onnxruntime-web, die
 *    PaddleOCR-Modelldateien, scanic): Cache zuerst. Ihre URLs sind fest auf
 *    eine Version gepinnt (z. B. "@6.4.1") und ändern unter derselben Adresse
 *    nie ihren Inhalt - hier lohnt sich schnelles, echtes Offline-Caching
 *    ohne jedes Mal erneut nachzufragen.
 *
 * Keine feste Liste vorab zu cachender URLs nötig: was beim ersten Einsatz
 * einmal erfolgreich geladen wurde, bleibt für jeden weiteren Aufruf offline
 * verfügbar.
 */

// Version erhöhen, wenn sich die eingebundenen externen Bibliotheksversionen
// ändern - das legt automatisch einen frischen Cache an, der alte wird beim
// Aktivieren aufgeräumt. Für index.html selbst ist das dank Netz-zuerst nicht
// mehr nötig, für den alten (bereits ausgelieferten) v1-Cache aber schon.
const CACHE_NAME = "bonsplit-cache-v2";

self.addEventListener("install", function (event) {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(
        names
          .filter(function (name) { return name !== CACHE_NAME; })
          .map(function (name) { return caches.delete(name); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;

  const isOwnFile = new URL(request.url).origin === self.location.origin;

  if (isOwnFile) {
    // Eigene Datei (index.html & Co.): Netz zuerst, damit ein frischer Push
    // sofort ankommt, sobald online - genau das hat die reine Cache-first-
    // Variante live auf GitHub Pages verhindert. Nur ohne Netz zählt der
    // zuletzt gecachte Stand.
    event.respondWith(
      fetch(request)
        .then(function (response) {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
          }
          return response;
        })
        .catch(function () {
          return caches.match(request);
        })
    );
    return;
  }

  // Externe Bausteine (OCR-Bibliotheken, Modelldateien): fest auf eine
  // Version gepinnte URLs, die sich unter derselben Adresse nie ändern -
  // hier bleibt Cache-first richtig (schnell, zuverlässig offline).
  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(request).then(function (cached) {
        if (cached) return cached;
        return fetch(request).then(function (response) {
          // Auch "opaque" Antworten (Cross-Origin ohne CORS-Header) lassen sich
          // cachen und zurückgeben - man kann sie nur nicht inhaltlich prüfen.
          if (response && (response.ok || response.type === "opaque")) {
            cache.put(request, response.clone());
          }
          return response;
        });
      });
    })
  );
});
