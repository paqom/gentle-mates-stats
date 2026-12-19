// Service worker de Gentle Mates Stats (généré à chaque construction, voir hors-ligne.mjs).
const VERSION = '__VERSION__';
const CACHE = 'gm-stats-' + VERSION;
const A_GARDER = __URLS__;

self.addEventListener('install', (e) => {
	e.waitUntil(
		caches
			.open(CACHE)
			.then((c) => c.addAll(A_GARDER))
			.then(() => self.skipWaiting()),
	);
});

self.addEventListener('activate', (e) => {
	// on jette les copies des versions précédentes
	e.waitUntil(
		caches
			.keys()
			.then((cles) => Promise.all(cles.filter((k) => k.startsWith('gm-stats-') && k !== CACHE).map((k) => caches.delete(k))))
			.then(() => self.clients.claim()),
	);
});

self.addEventListener('fetch', (e) => {
	const req = e.request;
	if (req.method !== 'GET') return;
	const url = new URL(req.url);
	if (url.origin !== location.origin) return; // les liens vers les sources restent normaux

	// Pages : d'abord le réseau (nouveaux résultats), sinon la copie gardée
	if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.startsWith('/donnees/')) {
		e.respondWith(
			fetch(req)
				.then((rep) => {
					if (rep.ok) {
						const copie = rep.clone();
						caches.open(CACHE).then((c) => c.put(req, copie));
					}
					return rep;
				})
				.catch(() =>
					caches.match(req, { ignoreSearch: true, ignoreVary: true }).then(
						(r) => r || caches.match('/') || new Response('Hors ligne', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }),
					),
				),
		);
		return;
	}

	// Fichiers statiques : la copie d'abord, sinon le réseau (et on garde)
	e.respondWith(
		caches.match(req, { ignoreVary: true }).then(
			(r) =>
				r ||
				fetch(req).then((rep) => {
					if (rep.ok && (url.pathname.startsWith('/_astro/') )) {
						const copie = rep.clone();
						caches.open(CACHE).then((c) => c.put(req, copie));
					}
					return rep;
				}),
		),
	);
});
