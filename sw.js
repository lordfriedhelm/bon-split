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
 * Strategie: reines "Cache, dann Netz, dann Cache merken" für ALLES, was die
 * Seite anfragt - die eigene HTML-Datei genauso wie die externen Bausteine
 * (Tesseract, ppu-paddle-ocr, onnxruntime-web, die PaddleOCR-Modelldateien,
 * scanic). Keine feste Liste vorab zu cachender URLs nötig: was beim ersten
 * Einsatz einmal erfolgreich geladen wurde, bleibt für jeden weiteren Aufruf
 * offline verfügbar - genau die Anforderung "nach dem ersten Einsatz auch
 * ohne Internet nutzbar".
 */

// Version erhöhen, wenn sich index.html oder die eingebundenen Bibliotheksversionen
// ändern - das legt automatisch einen frischen Cache an, der alte wird beim
// Aktivieren aufgeräumt.
const CACHE_NAME = "bonsplit-cache-v1";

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

  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(request).then(function (cached) {
        const network = fetch(request)
          .then(function (response) {
            // Auch "opaque" Antworten (Cross-Origin ohne CORS-Header) lassen sich
            // cachen und zurückgeben - man kann sie nur nicht inhaltlich prüfen.
            if (response && (response.ok || response.type === "opaque")) {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(function () {
            return cached; // offline: liefere die zwischengespeicherte Version, falls vorhanden
          });
        // Bereits Gecachtes sofort ausliefern (schnell, funktioniert offline),
        // im Hintergrund trotzdem aktualisieren, wenn Netz verfügbar ist.
        return cached || network;
      });
    })
  );
});
