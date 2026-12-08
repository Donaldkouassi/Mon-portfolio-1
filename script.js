// Met à jour l'année du pied de page
document.addEventListener('DOMContentLoaded', function () {
    var annee = document.getElementById('annee');
    if (annee) {
        annee.textContent = new Date().getFullYear();
    }
});
