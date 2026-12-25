// Contre le clickjacking : un site piégé pourrait afficher cette page, invisible, sous un faux
// bouton, et faire cliquer l'invité à son insu. L'en-tête prévu pour ça (frame-ancestors) ne
// peut pas être envoyé avec un export statique, et il est ignoré dans une balise meta.
if (window.top !== window.self) {
  document.documentElement.style.display = "none";
  throw new Error("Page affichée dans un autre site : arrêt.");
}
