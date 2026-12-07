const CACHE_NAME = 'eps-gestion-v5';
const FICHIERS_A_METTRE_EN_CACHE = [
  './gestiontournois.html',
  './index.html',
  './xlsx.full.min.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-192-maskable.png',
  './icon-512-maskable.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(FICHIERS_A_METTRE_EN_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((noms) => Promise.all(
      noms.filter((nom) => nom.startsWith('eps-gestion-') && nom !== CACHE_NAME).map((nom) => caches.delete(nom))
    ))
  );
  self.clients.claim();
});

// Pour les fichiers de l'application (html/js/manifest) : on répond
// immédiatement avec la version en cache si elle existe (l'appli doit
// s'ouvrir tout de suite, même avec une connexion lente ou absente), tout en
// allant chercher une version plus récente en réseau en arrière-plan pour la
// prochaine ouverture ("stale-while-revalidate"). Sans version en cache, on
// attend le réseau ; si la page demandée est une navigation (ouverture de
// l'appli) et qu'aucune des deux ne fonctionne, on se rabat sur la page
// principale déjà en cache plutôt que d'afficher une erreur.
// Les appels vers Google Sheets / Google Apps Script ne sont pas concernés :
// l'application gère déjà elle-même son fonctionnement hors ligne pour ceux-ci.
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const enCache = await cache.match(event.request);
      const depuisReseau = fetch(event.request).then((reponse) => {
        if (reponse && reponse.ok) cache.put(event.request, reponse.clone());
        return reponse;
      }).catch(() => null);

      if (enCache) return enCache;

      const reponseReseau = await depuisReseau;
      if (reponseReseau) return reponseReseau;

      if (event.request.mode === 'navigate') {
        return cache.match('./gestiontournois.html');
      }
      return Response.error();
    })
  );
});
