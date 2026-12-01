# ✨ StreamClean uBO

**Des filtres simples pour YouTube et Twitch, avec uBlock Origin.** StreamClean masque les cartes sponsorisées de YouTube et peut ignorer les enquêtes du lecteur. Sur Twitch, le script VAFT cherche à limiter les coupures publicitaires.

> [!NOTE]
> Compatible avec **uBlock Origin complet** (Firefox recommandé). Pas avec uBlock Origin Lite, les applications mobiles YouTube/Twitch ou les téléviseurs. Aucune suppression de publicité n'est garantie à 100 %.

## 🚀 Installer StreamClean

1. **Installe [uBlock Origin sur Firefox](https://addons.mozilla.org/fr/firefox/addon/ublock-origin/)**, si nécessaire.
2. Choisis un seul abonnement et accepte l'ajout proposé par l'extension. [Ajouter la liste YouTube et Twitch](https://subscribe.adblockplus.org/?location=https%3A%2F%2Fraw.githubusercontent.com%2FNoums75%2Fublock-filtres%2Fmain%2Ffiltres-complets.txt&title=StreamClean%20uBO%20-%20YouTube%20et%20Twitch) · [Ajouter la liste YouTube uniquement](https://subscribe.adblockplus.org/?location=https%3A%2F%2Fraw.githubusercontent.com%2FNoums75%2Fublock-filtres%2Fmain%2Fyoutube%2Fyoutube-filters.txt&title=StreamClean%20uBO%20-%20YouTube)

Les filtres d'emplacements publicitaires YouTube s'activent dès l'abonnement. Pour les publicités intégrées aux vidéos, garde les listes officielles d'uBlock Origin actives et à jour.

### Ajouter les scripts dans uBlock Origin

Pour ignorer les enquêtes sur YouTube ou activer VAFT sur Twitch, ajoute la ressource correspondante une seule fois.

1. Dans le tableau de bord uBlock Origin, ouvre **Paramètres**, active l'option **« Je suis un utilisateur/une utilisatrice avancé(e) »**, puis clique sur la roue dentée.
2. Dans `userResourcesLocation`, remplace `unset` par l'adresse du script choisi. Si le champ contient déjà des URL, ajoute la nouvelle après un espace. Tu peux y mettre les deux adresses.
3. Enregistre, actualise StreamClean dans **Listes de filtres**, puis recharge les onglets concernés.

### Ignorer les enquêtes dans le lecteur YouTube

Ajoute l'adresse suivante à `userResourcesLocation`. Quand le bouton **Ignorer l'enquête** devient disponible, le script clique dessus pour laisser la vidéo reprendre.

    https://raw.githubusercontent.com/Noums75/ublock-filtres/main/youtube/skip-surveys.js

### 🟣 Activer VAFT pour Twitch

Avec la liste YouTube et Twitch, ajoute l'adresse du script expérimental **VAFT** à `userResourcesLocation`.

    https://raw.githubusercontent.com/Noums75/ublock-filtres/main/twitch/vaft-ublock-origin-corrige.js

⚠️ **VAFT est expérimental.** Si Twitch affiche un écran noir ou une erreur, retire l'adresse de VAFT de **userResourcesLocation**, enregistre et recharge le site. Évite d'exécuter plusieurs scripts Twitch simultanément.

Si le script ne s'active pas, vérifie que la liste YouTube et Twitch est cochée dans **Listes de filtres** et que l'adresse VAFT se trouve bien dans `userResourcesLocation`. Actualise la liste, puis recharge Twitch.

VAFT cherche brièvement un flux de secours sans pub à la résolution disponible la plus proche et avec un codec compatible. Si aucune source n'est disponible, le script filtre les segments publicitaires de la playlist d'origine. Une coupure peut alors subsister. La fin d'une coupure ne déclenche un rechargement du lecteur que si VAFT avait dû changer de codec.

## 🔗 Si le bouton d'installation ne fonctionne pas

Ouvre **uBlock Origin → Listes de filtres → Importer**, colle l'adresse de la liste complète, puis clique sur **Appliquer**.

    https://raw.githubusercontent.com/Noums75/ublock-filtres/main/filtres-complets.txt

Pour YouTube uniquement, importe cette adresse de la même façon.

    https://raw.githubusercontent.com/Noums75/ublock-filtres/main/youtube/youtube-filters.txt

## ❓ Questions fréquentes

- **J'ai déjà StreamClean.** uBlock Origin actualise les listes automatiquement. Pour appliquer un correctif tout de suite, actualise StreamClean dans **Listes de filtres**, puis recharge le site.
- **Une enquête YouTube s'affiche.** Vérifie que l'adresse de la ressource YouTube figure dans `userResourcesLocation`. Le script peut agir dès que YouTube propose le bouton **Ignorer l'enquête**.
- **Comment désinstaller ?** Supprime StreamClean des listes personnalisées. Retire de `userResourcesLocation` les adresses StreamClean que tu avais ajoutées. Si le champ est vide, remets `unset`.
- **Problème ?** Mets les listes officielles à jour, puis teste en désactivant les filtres personnalisés.

---

<details>
<summary>📁 Fichiers, options et crédits</summary>

- [Liste principale YouTube + Twitch](filtres-complets.txt)
- [Script pour ignorer les enquêtes YouTube](youtube/skip-surveys.js)
- [Script VAFT corrigé](twitch/vaft-ublock-origin-corrige.js) — ressource externe nécessaire à Twitch.
- [Filtres optionnels pour masquer les Shorts et les cartes de fin](youtube/youtube-interface-optionnel.txt) — **désactivés par défaut**.
- [Explications YouTube](youtube/README.md), [licence MIT de VAFT](twitch/LICENSE-MIT.txt) et [scripts de vérification](scripts).

Les tests automatisés simulent les requêtes Twitch, les coupures publicitaires, les réponses lentes et la reprise de lecture. Le clic sur **Ignorer l'enquête** a été vérifié sur un lecteur de test dans Chromium. Le comportement sur les sites réels reste à vérifier.

Ce projet n'est affilié ni à YouTube, ni à Twitch, ni à uBlock Origin. Le script Twitch provient de [TwitchAdSolutions](https://github.com/pixeltris/TwitchAdSolutions), avec ses notices de licence MIT conservées. Les anciennes URL des fichiers séparés sont préservées pour la compatibilité.

</details>
