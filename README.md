# ✨ StreamClean uBO

**Des filtres simples pour YouTube et Twitch, avec uBlock Origin.** StreamClean masque les cartes sponsorisées de YouTube et peut ignorer les enquêtes du lecteur. Sur Twitch, le script VAFT cherche à limiter les coupures publicitaires.

> [!NOTE]
> Utilise **uBlock Origin complet** (Firefox recommandé). StreamClean ne fonctionne ni avec uBlock Origin Lite, ni dans les applications mobiles de YouTube et de Twitch, ni sur les téléviseurs. Certaines publicités peuvent encore s'afficher.

## 🚀 Installer StreamClean

1. **Installe [uBlock Origin sur Firefox](https://addons.mozilla.org/fr/firefox/addon/ublock-origin/)**, si nécessaire.
2. Choisis **une seule liste** et confirme l'ajout dans uBlock Origin.
   - [YouTube et Twitch](https://subscribe.adblockplus.org/?location=https%3A%2F%2Fraw.githubusercontent.com%2FNoums75%2Fublock-filtres%2Fmain%2Ffiltres-complets.txt&title=StreamClean%20uBO%20-%20YouTube%20et%20Twitch) pour utiliser VAFT sur Twitch en plus des filtres YouTube.
   - [YouTube uniquement](https://subscribe.adblockplus.org/?location=https%3A%2F%2Fraw.githubusercontent.com%2FNoums75%2Fublock-filtres%2Fmain%2Fyoutube%2Fyoutube-filters.txt&title=StreamClean%20uBO%20-%20YouTube) si tu n'utilises pas Twitch.

**Pour masquer les cartes sponsorisées sur YouTube, l'abonnement suffit.** Garde les listes officielles d'uBlock Origin actives et à jour pour les publicités intégrées aux vidéos.

### Ajouter les scripts dans uBlock Origin

Pour ignorer les enquêtes sur YouTube ou activer VAFT sur Twitch, ajoute le script correspondant. Ces adresses permettent à uBlock Origin d'exécuter du code sur les sites concernés. N'ajoute que des sources de confiance.

1. Dans le tableau de bord uBlock Origin, ouvre **Paramètres**, active l'option **« Je suis un utilisateur/une utilisatrice avancé(e) »**, puis clique sur la roue dentée.
2. Dans `userResourcesLocation`, remplace `unset` par l'adresse du script choisi. Si le champ contient déjà des URL, ajoute la nouvelle après un espace. Tu peux y mettre les deux adresses.
3. Enregistre, actualise StreamClean dans **Listes de filtres**, puis recharge les onglets concernés.

### Ignorer les enquêtes dans le lecteur YouTube

Ajoute l'adresse suivante à `userResourcesLocation`. Le script attend que le lecteur propose de fermer ou d'ignorer l'enquête. Il reconnaît notamment **Ignorer l'enquête** et **Skip survey**. Il laisse les réponses et le bouton **Aperçu** intacts.

    https://raw.githubusercontent.com/Noums75/ublock-filtres/main/youtube/skip-surveys.js

### 🟣 Activer VAFT pour Twitch

Avec la liste YouTube et Twitch, ajoute l'adresse du script expérimental **VAFT** à `userResourcesLocation`.

    https://raw.githubusercontent.com/Noums75/ublock-filtres/main/twitch/vaft-ublock-origin-corrige.js

⚠️ **VAFT est expérimental.** Si Twitch affiche un écran noir ou une erreur, retire l'adresse de VAFT de **userResourcesLocation**, enregistre et recharge le site. Évite d'exécuter plusieurs scripts Twitch simultanément.

Si le script ne s'active pas, vérifie que la liste YouTube et Twitch est cochée dans **Listes de filtres** et que l'adresse VAFT se trouve bien dans `userResourcesLocation`. Actualise la liste, puis recharge Twitch.

À chaque tentative, VAFT se donne 1,5 seconde pour trouver un flux de secours sans publicité, avec un codec compatible et une résolution proche de celle du direct. Si la recherche échoue, VAFT filtre les segments explicitement marqués comme publicitaires. Une coupure reste possible. Si VAFT a dû changer de codec, il recharge le lecteur à la fin de la coupure pour rétablir le codec d'origine.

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

Pour lancer les vérifications avec Node.js 22 ou une version plus récente, exécute ces commandes à la racine du dépôt.

```sh
node scripts/check-vaft.mjs
node scripts/check-youtube.mjs
node scripts/check-runtime.mjs
node scripts/check-install.mjs
```

Les tests vérifient le format des ressources uBlock Origin et les liens d'installation. Ils simulent les enquêtes YouTube, les coupures Twitch, les requêtes lentes ou annulées et les changements de chaîne. Les deux scripts ont aussi été essayés dans Chromium avec des lecteurs de test. Le comportement sur les sites réels reste à vérifier.

Dans les fichiers de script, **une ligne vide marque la fin de la ressource** pour uBlock Origin. Garde le code sur des lignes non vides dès l'en-tête.

Ce projet n'est affilié ni à YouTube, ni à Twitch, ni à uBlock Origin. Le script Twitch provient de [TwitchAdSolutions](https://github.com/pixeltris/TwitchAdSolutions), avec ses notices de licence MIT conservées. Les anciennes URL des fichiers séparés sont préservées pour la compatibilité.

</details>
