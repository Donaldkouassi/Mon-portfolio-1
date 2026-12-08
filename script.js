// Année du pied de page
document.addEventListener('DOMContentLoaded', function () {
    var annee = document.getElementById('annee');
    if (annee) { annee.textContent = new Date().getFullYear(); }
    initFluxDonnees();
});

// Fond animé de l'accueil : des paquets de données circulent sur des tracés de pipeline
function initFluxDonnees() {
    var canvas = document.querySelector('.hero-canvas');
    if (!canvas || !canvas.getContext) { return; }
    var ctx = canvas.getContext('2d');
    var reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var PAS = 44;
    var COULEURS = { ligne: 'rgba(31, 95, 174, 0.16)', noeud: 'rgba(31, 95, 174, 0.30)', bleu: '#1F5FAE', ambre: '#D9961A' };
    var largeur = 0, hauteur = 0, ratio = 1, traces = [], paquets = [], actif = true, dernier = 0, idAnim = null;

    function creerTrace() {
        var lignes = Math.floor(hauteur / PAS);
        var y = (1 + Math.floor(Math.random() * Math.max(1, lignes - 1))) * PAS;
        var x = -PAS;
        var points = [{ x: x, y: y }];
        while (x < largeur + PAS) {
            x += PAS * (2 + Math.floor(Math.random() * 6));
            points.push({ x: x, y: y });
            if (Math.random() < 0.6) {
                var dy = PAS * (1 + Math.floor(Math.random() * 2)) * (Math.random() < 0.5 ? -1 : 1);
                y = Math.min(Math.max(PAS, y + dy), (lignes - 1) * PAS);
                points.push({ x: x, y: y });
            }
        }
        var longueurs = [0];
        for (var i = 1; i < points.length; i++) {
            longueurs.push(longueurs[i - 1] + Math.abs(points[i].x - points[i - 1].x) + Math.abs(points[i].y - points[i - 1].y));
        }
        return { points: points, longueurs: longueurs, total: longueurs[longueurs.length - 1] };
    }

    function positionSur(trace, d) {
        var L = trace.longueurs, P = trace.points;
        for (var i = 1; i < L.length; i++) {
            if (d <= L[i]) {
                var t = (d - L[i - 1]) / Math.max(1, L[i] - L[i - 1]);
                return { x: P[i - 1].x + (P[i].x - P[i - 1].x) * t, y: P[i - 1].y + (P[i].y - P[i - 1].y) * t };
            }
        }
        return P[P.length - 1];
    }

    function nouveauPaquet(trace, depart) {
        return {
            trace: trace,
            d: depart ? Math.random() * trace.total : 0,
            vitesse: 45 + Math.random() * 70,
            couleur: Math.random() < 0.22 ? COULEURS.ambre : COULEURS.bleu
        };
    }

    function preparer() {
        ratio = Math.min(window.devicePixelRatio || 1, 2);
        largeur = canvas.clientWidth; hauteur = canvas.clientHeight;
        canvas.width = largeur * ratio; canvas.height = hauteur * ratio;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        var nb = Math.max(5, Math.min(11, Math.round(hauteur / 70)));
        traces = []; paquets = [];
        for (var i = 0; i < nb; i++) {
            var tr = creerTrace(); traces.push(tr);
            paquets.push(nouveauPaquet(tr, true));
            if (Math.random() < 0.5) { paquets.push(nouveauPaquet(tr, true)); }
        }
    }

    function dessinerTraces() {
        ctx.lineWidth = 1.25; ctx.strokeStyle = COULEURS.ligne; ctx.fillStyle = COULEURS.noeud;
        traces.forEach(function (tr) {
            ctx.beginPath();
            tr.points.forEach(function (p, i) { if (i === 0) { ctx.moveTo(p.x, p.y); } else { ctx.lineTo(p.x, p.y); } });
            ctx.stroke();
            tr.points.forEach(function (p, i) {
                if (i > 0 && i < tr.points.length - 1) { ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2); ctx.fill(); }
            });
        });
    }

    function dessinerPaquet(pq) {
        var traine = 46;
        for (var k = 0; k < 8; k++) {
            var d = pq.d - (traine * k) / 8;
            if (d < 0) { break; }
            var pt = positionSur(pq.trace, d);
            ctx.globalAlpha = 0.55 * (1 - k / 8);
            ctx.fillStyle = pq.couleur;
            ctx.beginPath(); ctx.arc(pt.x, pt.y, 2.6 - k * 0.22, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        var tete = positionSur(pq.trace, pq.d);
        ctx.fillStyle = pq.couleur;
        ctx.beginPath(); ctx.arc(tete.x, tete.y, 3.4, 0, Math.PI * 2); ctx.fill();
    }

    function image(temps) {
        var dt = dernier ? Math.min(0.05, (temps - dernier) / 1000) : 0;
        dernier = temps;
        ctx.clearRect(0, 0, largeur, hauteur);
        dessinerTraces();
        paquets.forEach(function (pq) {
            pq.d += pq.vitesse * dt;
            if (pq.d > pq.trace.total) { pq.d = 0; pq.vitesse = 45 + Math.random() * 70; }
            dessinerPaquet(pq);
        });
        if (actif) { idAnim = requestAnimationFrame(image); }
    }

    function demarrer() {
        if (reduit) { ctx.clearRect(0, 0, largeur, hauteur); dessinerTraces(); return; }
        if (idAnim === null) { dernier = 0; idAnim = requestAnimationFrame(image); }
    }
    function arreter() { if (idAnim !== null) { cancelAnimationFrame(idAnim); idAnim = null; } }

    preparer(); demarrer();

    var minuteur;
    window.addEventListener('resize', function () {
        clearTimeout(minuteur);
        minuteur = setTimeout(function () { arreter(); preparer(); demarrer(); }, 200);
    });

    // Économise la batterie : l'animation s'arrête quand l'accueil n'est plus visible
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entrees) {
            actif = entrees[0].isIntersecting;
            if (actif) { demarrer(); } else { arreter(); }
        }).observe(canvas);
    }
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) { arreter(); } else if (actif) { demarrer(); }
    });
}
