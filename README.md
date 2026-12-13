# ✨ StreamClean uBO

[Description](#1-description) · [Brave avec uBlock Origin Lite](#brave-avec-ublock-origin-lite) · [Firefox avec uBlock Origin complet](#2-installation-pas-à-pas) · [FAQ](#3-faq) · [Crédits](#4-crédits)

## 1. Description

**StreamClean uBO** est un ensemble de filtres et de scripts pour **uBlock Origin complet** et **Brave avec uBlock Origin Lite**. Sur YouTube, il masque les cartes sponsorisées de l’accueil et des résultats de recherche. Il peut aussi ignorer les enquêtes du lecteur. Sur Twitch, le script expérimental **VAFT** cherche à maintenir la lecture pendant les coupures publicitaires.

Pour uBlock Origin complet, choisis la liste et les scripts selon tes besoins.

| Ce que tu veux faire | Liste à choisir | Script à ajouter |
| --- | --- | --- |
| Masquer les cartes sponsorisées sur YouTube | YouTube uniquement | Aucun |
| Masquer les cartes et ignorer les enquêtes | YouTube uniquement | YouTube |
| Masquer les cartes et limiter les coupures sur Twitch | YouTube et Twitch | VAFT |
| Activer les trois fonctions | YouTube et Twitch | YouTube et VAFT |

StreamClean fonctionne dans les navigateurs de bureau. Certaines publicités intégrées aux vidéos peuvent encore s’afficher.

## Brave avec uBlock Origin Lite

### Masquer les cartes sponsorisées sur YouTube

1. Installe [uBlock Origin Lite](https://chromewebstore.google.com/detail/ublock-origin-lite/ddkjiahejlhfcafbddmgiahcphecmpfh) si nécessaire. Sur YouTube, ouvre l'extension, choisis le mode **Optimal** ou **Complet** et autorise l'accès au site si Brave le demande.
2. Copie tout le texte de [youtube-lite.txt](youtube/youtube-lite.txt). Sur GitHub, utilise le bouton de copie du contenu brut.
3. Dans le tableau de bord de Lite (roue dentée), ouvre **Filtres personnalisés → Importer / Exporter**, colle le texte et clique sur **Ajouter**. Recharge YouTube.

Tu peux t'arrêter ici pour les cartes sponsorisées. Le collage direct fonctionne sans autoriser les scripts utilisateur dans Lite. L'import par URL dans **Listes de filtres** exige cette autorisation pour appliquer les règles visuelles.

### Ignorer les enquêtes YouTube ou activer VAFT sur Twitch

Ces deux scripts sont facultatifs et indépendants. Lite ne propose pas le réglage `userResourcesLocation` d'uBlock Origin complet. **Les boucliers de Brave exécutent les scripts** avec Lite actif. Garde les boucliers activés sur les sites concernés. Le mode **Standard** suffit.

1. Ouvre `brave://settings/shields/filters` dans la barre d'adresse et active le **mode développeur** de cette page.
2. Sous **Scriptlets personnalisés**, clique sur **Ajouter un nouveau scriptlet**. Saisis le nom indiqué ci-dessous. Brave ajoute déjà `user-` et `.js`.
3. Vérifie le fichier correspondant, copie **tout son contenu** dans le champ **Contenu**, puis clique sur **Enregistrer**. Répète l'opération pour le second script si tu le souhaites.

| Fonction | Nom à saisir | Fichier à copier |
| --- | --- | --- |
| Cliquer sur « Ignorer l'enquête » dès que le bouton est disponible | `streamclean-skip-surveys` | [skip-surveys.js](youtube/skip-surveys.js) |
| Limiter les coupures Twitch (VAFT expérimental) | `twitch-videoad` | [vaft-ublock-origin-corrige.js](twitch/vaft-ublock-origin-corrige.js) |

Dans **Créer des filtres personnalisés** sur la même page de Brave, ajoute uniquement les lignes des scripts installés à la suite de tes règles existantes.

```text
youtube.com##+js(user-streamclean-skip-surveys)
twitch.tv##+js(user-twitch-videoad)
```

Clique sur **Enregistrer les modifications**, puis recharge les onglets concernés. Évite de cumuler plusieurs scripts Twitch. En cas d'écran noir, retire la ligne Twitch, enregistre et recharge le site.

**Mise à jour et retrait.** Les copies locales se mettent à jour manuellement. Dans Lite, retire uniquement les règles StreamClean des **Filtres personnalisés** avant de réimporter la liste. Dans Brave, modifie le contenu du scriptlet existant pour le mettre à jour. Pour le désinstaller, retire sa ligne d'activation et supprime le scriptlet.

## 2. Installation pas à pas

Ces étapes concernent **Firefox sur ordinateur** et la version complète de **uBlock Origin**.

Garde ce guide ouvert dans un onglet pour pouvoir copier les adresses. **Les étapes 1 à 3 suffisent pour masquer les cartes sponsorisées.** Si ta liste est déjà installée, passe directement à [l’étape 4](#étape-4-copier-les-adresses-des-scripts) pour ignorer les enquêtes YouTube ou activer VAFT sur Twitch.

### Étape 1. Installer uBlock Origin

1. Ouvre Firefox et rends-toi sur la [fiche officielle d’uBlock Origin chez Mozilla](https://addons.mozilla.org/fr/firefox/addon/ublock-origin/).
2. Vérifie que le nom est **uBlock Origin** et que l’auteur est **Raymond Hill**. Si l’extension est déjà installée, passe directement au point 4.
3. Clique sur **Ajouter à Firefox**, lis les autorisations demandées, puis confirme avec **Ajouter**.
4. En haut à droite de Firefox, clique sur l’icône en forme de pièce de puzzle **Extensions**. Repère **uBlock Origin**, reconnaissable à son bouclier rouge.
5. Si tu viens d’installer l’extension, reviens sur l’onglet de ce guide et recharge la page. L’extension pourra ainsi reconnaître les liens d’abonnement sur GitHub.

### Étape 2. S’abonner à une seule liste

La liste **YouTube et Twitch** contient déjà tous les filtres de la liste **YouTube uniquement**. Choisis **une seule** des deux listes.

1. Depuis GitHub, fais un clic gauche sur le lien de ton choix.
   - [**Ajouter YouTube uniquement**](https://subscribe.adblockplus.org/?location=https%3A%2F%2Fraw.githubusercontent.com%2FNoums75%2Fublock-filtres%2Fmain%2Fyoutube%2Fyoutube-filters.txt&title=StreamClean%20uBO%20-%20YouTube)
   - [**Ajouter YouTube et Twitch**](https://subscribe.adblockplus.org/?location=https%3A%2F%2Fraw.githubusercontent.com%2FNoums75%2Fublock-filtres%2Fmain%2Ffiltres-complets.txt&title=StreamClean%20uBO%20-%20YouTube%20et%20Twitch)
2. Dans l’onglet ouvert par uBlock Origin, vérifie que l’adresse de la liste affichée près du bouton **Souscrire** commence par `https://raw.githubusercontent.com/Noums75/ublock-filtres/main/`.
3. Clique sur **Souscrire**. Tu peux ensuite fermer l’onglet qui affiche les règles de filtrage.

Si le bouton **Souscrire** n’apparaît pas, passe à l’étape 3. La liste est peut-être déjà installée.

### Étape 3. Vérifier la liste dans le tableau de bord

1. Clique sur le **bouclier rouge** d’uBlock Origin, dans la barre d’outils ou dans le menu **Extensions** de Firefox.
2. Clique sur l’icône des **roues dentées** intitulée **Ouvrir le Tableau de bord**. Si elle est masquée, clique sur **Plus** jusqu’à la voir.
3. Ouvre l’onglet **Listes de filtres**.
4. Descends jusqu’à **Vos propres listes** et déplie cette rubrique. Tu peux aussi saisir `StreamClean` dans le champ de recherche.
5. Vérifie que la case **StreamClean uBO - YouTube** ou **StreamClean uBO - YouTube et Twitch** est cochée. Si tu viens de la cocher, clique sur **Appliquer** en haut de la page.

<details>
<summary><strong>La liste est absente ou le lien ne fonctionne pas ? Importe-la manuellement.</strong></summary>

1. Efface le texte du champ de recherche pour afficher toutes les listes.
2. Tout en bas de **Listes de filtres**, clique sur **Importer** pour afficher la zone de saisie.
3. Copie **une seule** des adresses ci-dessous. Sur GitHub, le bouton de copie se trouve à droite du bloc.

**YouTube uniquement**

```text
https://raw.githubusercontent.com/Noums75/ublock-filtres/main/youtube/youtube-filters.txt
```

**YouTube et Twitch**

```text
https://raw.githubusercontent.com/Noums75/ublock-filtres/main/filtres-complets.txt
```

4. Colle l’adresse dans **Importer**, puis clique sur **Appliquer** en haut de la page.
5. Attends la fin du téléchargement et vérifie que la liste apparaît cochée sous **Vos propres listes**.

</details>

**Si tu veux seulement masquer les cartes sponsorisées, tu as terminé.** Recharge les onglets YouTube déjà ouverts. Garde les listes officielles d’uBlock Origin activées et à jour pour les publicités intégrées aux vidéos.

### Étape 4. Copier les adresses des scripts

Les fichiers `.txt` de l’étape 3 vont dans **Listes de filtres**. Les adresses `.js` ci-dessous vont dans **Paramètres avancés** à l’étape 5. Tu n’as aucun fichier à télécharger.

> [!WARNING]
> Ces scripts exécutent du code sur les sites concernés. N’ajoute que des sources de confiance. Tu peux consulter le [code du script YouTube](youtube/skip-surveys.js) et le [code de VAFT](twitch/vaft-ublock-origin-corrige.js) avant de les activer.

**Copie un seul bloc** avec le bouton de copie à droite de l’adresse. Pour activer les deux scripts en une fois, utilise directement le [troisième bloc](#activer-les-deux-scripts).

#### Ignorer les enquêtes dans le lecteur YouTube

Ce script fonctionne avec les deux listes. Il attend que le lecteur propose de fermer ou d’ignorer l’enquête, sans choisir de réponse.

```text
https://raw.githubusercontent.com/Noums75/ublock-filtres/main/youtube/skip-surveys.js
```

#### Limiter les coupures sur Twitch

VAFT nécessite la liste **YouTube et Twitch**. Si tu utilises déjà un autre script de filtrage sur Twitch, désactive-le avant d’essayer VAFT.

```text
https://raw.githubusercontent.com/Noums75/ublock-filtres/main/twitch/vaft-ublock-origin-corrige.js
```

#### Activer les deux scripts

Choisis la liste **YouTube et Twitch**. Les deux adresses ci-dessous sont séparées par un espace, sur une seule ligne.

```text
https://raw.githubusercontent.com/Noums75/ublock-filtres/main/youtube/skip-surveys.js https://raw.githubusercontent.com/Noums75/ublock-filtres/main/twitch/vaft-ublock-origin-corrige.js
```

### Étape 5. Ajouter les scripts dans les paramètres avancés

1. Retourne dans le **Tableau de bord** d’uBlock Origin et ouvre l’onglet **Paramètres**.
2. Descends jusqu’à la rubrique **Avancé**.
3. Coche **Je suis un utilisateur/une utilisatrice avancé(e)**.
4. Clique sur la **roue dentée à côté de cette option**. L’éditeur **Paramètres avancés** s’ouvre.
5. Clique dans l’éditeur, puis appuie sur **Ctrl + F** sous Windows ou Linux, ou **⌘ + F** sur Mac.
6. Tape `userResourcesLocation` dans la recherche, puis appuie sur **Échap** pour la fermer. Si tu préfères faire défiler le texte, la ligne se trouve vers la fin de la liste. Sa valeur par défaut est `unset`.

```text
userResourcesLocation unset
```

7. Garde le nom `userResourcesLocation` et l’espace qui le suit. Modifie uniquement la partie à droite.
   - Si tu vois `unset`, double-clique sur **ce mot uniquement**. Colle le bloc copié à l’étape 4 avec **Ctrl + V** ou **⌘ + V** sur Mac.
   - Si des adresses sont déjà présentes, conserve-les. Place le curseur à la fin de la ligne, ajoute **un espace**, puis colle uniquement les adresses manquantes.
8. Vérifie que toutes les adresses sont sur **une seule ligne**, sans virgule, sans guillemets et sans `unset`.
9. Clique sur **Appliquer** en haut de l’éditeur, puis retourne dans l’onglet du tableau de bord.

<details>
<summary><strong>Exemple de ligne complète avec les deux scripts</strong></summary>

```text
userResourcesLocation https://raw.githubusercontent.com/Noums75/ublock-filtres/main/youtube/skip-surveys.js https://raw.githubusercontent.com/Noums75/ublock-filtres/main/twitch/vaft-ublock-origin-corrige.js
```

Si tu avais déjà ajouté d’autres scripts, leurs adresses doivent aussi rester sur cette ligne. Ne répète pas le nom du paramètre.

</details>

### Étape 6. Actualiser et vérifier le résultat

1. Dans **Listes de filtres**, retrouve ta liste StreamClean sous **Vos propres listes**.
2. Survole la ligne et clique sur la petite **horloge** pour forcer la mise à jour. Si la liste est signalée comme obsolète, clique sur **Mettre à jour maintenant**.
3. Attends la fin de la mise à jour, puis recharge les onglets YouTube et Twitch déjà ouverts.
4. Vérifie le comportement du lecteur quand une enquête ou une coupure se présente.

| Sur le site | Ce que tu peux observer |
| --- | --- |
| YouTube | Dès qu’un bouton reconnu comme **Ignorer l’enquête** ou **Skip survey** devient disponible, le script clique dessus. |
| Twitch | Pendant une coupure, VAFT peut afficher **Blocking ads** ou **Blocking midroll ads** en haut à gauche du lecteur. Le message disparaît à la reprise du direct. |

En dehors des coupures, VAFT n’affiche aucun bandeau.

## 3. FAQ

### Je vois encore des publicités sur YouTube. Que vérifier ?

Si ce sont des **cartes sponsorisées**, vérifie que la liste est cochée et que l’option **Utiliser en plus les règles esthétiques** est activée dans **Listes de filtres**. Sur YouTube, ouvre le panneau d’uBlock Origin et vérifie aussi que le filtrage est actif pour ce site.

Pour les **publicités avant ou pendant une vidéo**, garde les listes officielles d’uBlock Origin à jour, notamment **uBlock filters – Quick fixes**. StreamClean cible surtout les emplacements publicitaires de la page et les enquêtes du lecteur.

### Pourquoi l’enquête reste-t-elle à l’écran ?

Le script agit dès que le bouton permettant d’ignorer l’enquête est visible et actif. Si le bouton reste affiché, vérifie que `skip-surveys.js` figure dans `userResourcesLocation`, puis reprends [l’étape 6](#étape-6-actualiser-et-vérifier-le-résultat).

### Twitch affiche un écran noir ou le direct se fige. Que faire ?

1. Rouvre [les paramètres avancés](#étape-5-ajouter-les-scripts-dans-les-paramètres-avancés).
2. Retire uniquement l’adresse qui se termine par `vaft-ublock-origin-corrige.js`. Si aucune autre adresse ne reste, remets `unset`.
3. Clique sur **Appliquer** et recharge Twitch.
4. Si le direct reprend, vérifie qu’aucun autre script Twitch ne fonctionne en même temps avant de réessayer VAFT.

VAFT est expérimental. À chaque tentative, il cherche pendant 1,5 seconde un flux de secours compatible. En l’absence de secours, il filtre les segments identifiés comme publicitaires. Une interruption reste possible.

### Comment passer de YouTube uniquement à YouTube et Twitch ?

Dans **Listes de filtres → Vos propres listes**, décoche **StreamClean uBO - YouTube** et clique sur **Appliquer**. Ajoute la liste complète à [l’étape 2](#étape-2-sabonner-à-une-seule-liste), puis suis les [étapes 4 à 6](#étape-4-copier-les-adresses-des-scripts) pour activer VAFT. Si le script YouTube est déjà configuré, garde son adresse.

### Puis-je aussi masquer les Shorts et les cartes de fin ?

Oui. Cette [liste facultative](youtube/youtube-interface-optionnel.txt) masque les sections de Shorts et les cartes de fin. Elle peut compléter l’une des deux listes principales. Dans **Listes de filtres → Importer**, colle l’adresse ci-dessous et clique sur **Appliquer**.

```text
https://raw.githubusercontent.com/Noums75/ublock-filtres/main/youtube/youtube-interface-optionnel.txt
```

### Comment recevoir les mises à jour ?

Dans **Listes de filtres**, laisse cochée l’option **Mettre à jour les listes de filtres sélectionnées automatiquement**. Pour récupérer un correctif sans attendre, utilise l’horloge décrite à [l’étape 6](#étape-6-actualiser-et-vérifier-le-résultat). Tu peux conserver les mêmes adresses.

### Comment désinstaller StreamClean sans perdre mes autres réglages ?

1. Dans **Listes de filtres → Vos propres listes**, clique sur la **corbeille** de chaque liste StreamClean installée, y compris la liste facultative si tu l’utilises.
2. Clique sur **Appliquer**.
3. Si tu as ajouté des scripts, retourne dans **Paramètres avancés** et retire uniquement les adresses StreamClean de `userResourcesLocation`. S’il n’en reste aucune, remets `unset`, puis clique sur **Appliquer**.
4. Si tu avais activé le mode avancé uniquement pour StreamClean, tu peux maintenant le décocher. Recharge les sites concernés.

### Comment signaler un problème ?

[Ouvre un ticket sur GitHub](https://github.com/Noums75/ublock-filtres/issues/new) en précisant le navigateur, la version d’uBlock Origin, la liste et les scripts utilisés. Décris les étapes qui déclenchent le problème et ce que tu vois à l’écran. Masque les informations personnelles et les jetons de connexion avant de joindre une capture.

<details>
<summary><strong>Comment vérifier les fichiers du dépôt ?</strong></summary>

Avec Node.js 22 ou une version plus récente, exécute ces commandes à la racine du dépôt.

```sh
node scripts/check-vaft.mjs
node scripts/check-youtube.mjs
node scripts/check-runtime.mjs
node scripts/check-install.mjs
```

Ces vérifications contrôlent le format des ressources et les liens d’installation. Elles simulent les clics dans le lecteur YouTube et la lecture sur Twitch. Les essais sur des lecteurs de test dans Chromium ne garantissent pas le même résultat sur les sites réels.

Si tu modifies un script, évite toute ligne vide après son en-tête. Pour uBlock Origin, elle marque la fin de la ressource.

</details>

## 4. Crédits

- **[Noums75](https://github.com/Noums75)** — maintenance de [StreamClean uBO](https://github.com/Noums75/ublock-filtres), [filtres YouTube](youtube/youtube-filters.txt), [script pour les enquêtes](youtube/skip-surveys.js) et adaptation de [VAFT](twitch/vaft-ublock-origin-corrige.js).
- **[Raymond Hill et les contributeurs d’uBlock Origin](https://github.com/gorhill/uBlock)** — développement de l’extension et [documentation officielle](https://github.com/gorhill/uBlock/wiki).
- **[pixeltris et les contributeurs de TwitchAdSolutions](https://github.com/pixeltris/TwitchAdSolutions)** — [script VAFT d’origine](https://github.com/pixeltris/TwitchAdSolutions/blob/f8f86706daf90daa534b26bce5b2f01238667d5f/vaft/vaft-ublock-origin.js), distribué sous [licence MIT](twitch/LICENSE-MIT.txt).
- **saucettv et les contributeurs de VideoAdBlockForTwitch** — code de gestion de la lecture en arrière-plan repris dans VAFT.

StreamClean uBO est un projet indépendant, sans affiliation avec YouTube, Twitch ou uBlock Origin.
