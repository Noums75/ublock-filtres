# YouTube — StreamClean uBO

## Brave avec uBlock Origin Lite

Importe le contenu de [youtube-lite.txt](youtube-lite.txt) dans **Filtres personnalisés → Importer / Exporter** de Lite. Le [guide Brave avec Lite](../README.md#brave-avec-ublock-origin-lite) explique aussi comment activer le script d’enquête dans les boucliers de Brave.

## uBlock Origin complet

Pour installer les filtres, choisis un abonnement dans le [guide Firefox](../README.md#2-installation-pas-à-pas).

Les règles de [youtube-filters.txt](youtube-filters.txt) figurent déjà dans [la liste commune](../filtres-complets.txt). **Abonne-toi à une seule des deux listes.**

Ces règles masquent des emplacements publicitaires sur la page d'accueil, dans les résultats de recherche et sur le site mobile. Pour les publicités intégrées aux vidéos, garde les filtres officiels d'uBlock Origin actifs et à jour, notamment **Quick fixes**.

Pour ignorer automatiquement les enquêtes, ajoute [le script YouTube](../README.md#ignorer-les-enquêtes-dans-le-lecteur-youtube) à `userResourcesLocation`. Le script attend que le lecteur affiche un bouton permettant de fermer ou d'ignorer l'enquête.

En option, tu peux aussi masquer les [Shorts et cartes de fin](youtube-interface-optionnel.txt). Ce fichier n'est **pas activé par défaut**.

En cas de problème, actualise les listes officielles dans uBlock Origin, puis désactive les filtres personnalisés pour comparer.
