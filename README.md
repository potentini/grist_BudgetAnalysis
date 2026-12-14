# Widget Grist — Atterrissage des grands programmes

Le fichier `src/grist-widget.html` fournit un widget personnalisé Grist en lecture seule, avec cinq graphiques séparés par onglet. Le bouton **Mapping**, en haut à droite, ouvre des menus déroulants pour choisir la clé source de chaque champ ; les clés reçues de Grist sont listées et la correspondance détectée est présélectionnée. Le widget déclare également ses champs cibles avec `grist.mapColumn` pour le sélecteur de colonnes Grist. Chaque graphique propose un bouton **Zoom** : la fenêtre agrandie conserve sa légende interactive. Survolez un segment pour voir sa valeur, son pourcentage du total et le total de la barre. Cliquez sur une étiquette de l’axe horizontal pour afficher en camembert les valeurs de cette barre. Dans les graphiques 4 et 5, un deuxième clic sur le même segment ouvre aussi sa répartition par programme.

## Table source

Dans Grist, sélectionnez la table importée depuis `Anthony2.xlsx` dans le panneau **Données**, puis associez les champs demandés par le widget aux colonnes suivantes :

| Champ demandé dans le widget | Colonne source à associer |
| --- | --- |
| GP | `GP` |
| Programme | La colonne contenant le nom du programme |
| Exercice | `Ope - Budget Exercice` |
| Nature | `Ope - Nature Dépenses` |
| Montant unique | La colonne qui contient déjà le montant AE à agréger |
| Structure | `Structure organisationnelle héritée bis` |
| Thématique | `Thématiques` |
| Statut (facultatif, pour le compteur supérieur) | `Statut` |

Le montant est lu dans un champ unique : le widget ne choisit plus entre consommé et positionné selon l’année. Les filtres sont affichés une seule fois au-dessus du graphique actif. Les graphiques 2 à 5 suivent les filtres du graphique 1 par défaut; modifier un filtre les désolidarise automatiquement, et recocher **Suivre les filtres communs** les réaligne. Tous les programmes sont sélectionnés par défaut. Le filtre **Programmes** propose une sélection de GP pour réduire les cases affichées. Les graphiques 2 à 5 agrègent les natures sélectionnées; choisir uniquement **Personnel (PRS)** permet de retrouver une vue centrée sur le personnel. Chaque légende filtre les séries de son graphique. Les GP, y compris IdEx, sont utilisés tels que fournis. Une structure vide ou `Non défini` est affichée sous `ND`; une thématique vide sous `Non renseignée`.

## Intégration

Hébergez `src/grist-widget.html` sur une adresse HTTPS accessible depuis le navigateur qui ouvre Grist, puis ajoutez-la comme **Custom Widget** avec cette URL. Dans Grist, accordez au widget l’accès en lecture à la table. Après réception de données, ouvrez **Mapping** et renseignez les clés source si les suggestions ne correspondent pas. Si aucune clé source n’apparaît, vérifiez que Grist transmet bien les colonnes de la table au widget. Pour une instance Grist auto-hébergée, adaptez l’URL du script `grist-plugin-api.js` en haut du fichier au domaine de cette instance.

Le widget ne contient ni données budgétaires ni identifiants. Les données sont lues à la volée depuis la table liée ; les changements de cette table actualisent les graphiques.

Dans la vue 3 **Total par structure**, les segments représentent les natures de dépenses. Double-cliquez n’importe où sur une barre pour ouvrir la répartition par programme de cette structure, sur les exercices et avec les filtres sélectionnés. Les segments ne se sélectionnent pas individuellement ; la légende filtre les natures. Au clavier, Entrée ou Espace sur une barre ouvre le même détail.

### Vérification du graphique par structure

Le test `node tests/structure-natures.cjs` utilise Playwright (module Node.js à rendre disponible dans l’environnement) et Chromium (`/usr/bin/chromium` par défaut, surchargeable via `CHROMIUM_PATH`). Il vérifie les natures, le double-clic et l’accès clavier au détail des programmes, les filtres locaux, le zoom et la conservation des séries GP dans Synthèse. Il utilise uniquement des données fictives.

### Total par thématique

L’onglet **Total par thématique**, à côté de la vue annuelle, affiche une carte proportionnelle des programmes regroupés par thématique. Les couleurs sont celles de la légende annuelle. Il utilise les filtres communs ou ses filtres indépendants, une légende cliquable, des infobulles et le zoom existant. Le total à côté de Zoom additionne les montants filtrés. Les surfaces utilisent les montants nets positifs par couple thématique/programme ; un message précise la différence si des montants nets négatifs existent.

Vérification : `node tests/theme-total.cjs`, avec les mêmes prérequis Playwright et Chromium que le test de la vue par structure. Les données du test sont fictives.

### Alternatives radiales et isolation

Les vues **Total par thématique** et **Total par structure** proposent **Vue radiale** entre le montant et Zoom. Le premier arbre regroupe les programmes par thématique ; le second regroupe les structures par thématique : thématiques au centre, structures à l’extérieur. Les longueurs des barres sont proportionnelles aux montants nets (les négatifs sont atténués), avec les couleurs des thématiques. Les modes choisis sont mémorisés dans le navigateur. Les filtres et le zoom restent actifs.

Dans la carte de surfaces, un double-clic sur une thématique ou un de ses programmes isole cette thématique. **Rétablir les thématiques** restaure la sélection antérieure, sans modifier les autres filtres. Ce retour est disponible également dans le zoom ; la sélection antérieure est mémorisée dans le navigateur.

Les arbres radiaux commencent à gauche et se lisent dans le sens horaire : branches classées par total décroissant, puis éléments de chaque branche par montant décroissant. Les égalités sont départagées par libellé.

Les vues radiales ajustent leur diamètre au nombre de feuilles et à la longueur mesurée des libellés. Les noms des thématiques suivent les branches et gardent un espace avant les points ; le cadrage supprime les marges vides. Les diagrammes sont mis à l’échelle pour tenir intégralement dans la largeur et la hauteur disponibles de la fenêtre, même si les libellés deviennent petits.

Les libellés radiaux dépassant 120 pixels passent sur deux lignes équilibrées, de préférence entre les mots. Cela concerne les thématiques et les libellés extérieurs (programmes ou structures), dans la vue normale et le zoom. Le diamètre est recalculé avec la largeur des lignes et leur espacement.

Les barres radiales utilisent une amplitude maximale de 108 pixels (trois fois la longueur initiale), avec une échelle linéaire commune au diagramme. Les rapports entre montants sont conservés.

### Budget et diffusion des programmes

Dans Synthèse, **Budget et diffusion** ouvre une seule table triable accompagnée de deux graphiques :

1. Budget sur X et diffusion effective (%) sur Y. La case **Échelle logarithmique en X** ne concerne que cet axe budgétaire.
2. En bas, couverture réelle (%) sur X et diffusion effective (%) sur Y, avec des axes linéaires de 0 à 100 %, de même unité physique. La diagonale à 45° représente des parts égales entre les bénéficiaires. Les centres des points restent sur ou sous cette ligne. La surface des bulles pleines est proportionnelle au budget : un budget double produit une surface double (rayon multiplié par √2), sauf sous le seuil de diamètre minimal de 6 pixels. Sous ce seuil, toutes les bulles ont ce diamètre ; leur taille ne permet plus de comparer les petits budgets. La légende affiche ce seuil en euros pour la sélection courante et les infobulles le signalent. Il n’y a plus de croix centrale. La légende de taille utilise la même échelle ; les montants exacts sont disponibles au survol et au clavier. Les programmes superposés restent consultables dans la table.

La table conserve budget, nombre de structures effectives, bénéficiaires/référence, couverture (%), diffusion effective (%) et montant ND, avec les libellés Programme, GP et Thématique principale. Le tri est numérique pour les indicateurs, croissant/décroissant par en-tête, avec les valeurs non calculables en dernier. Les tris sont mémorisés avec la vue.

La diffusion effective vaut `100 × structures effectives / N`, soit `100 / (N × Σ parts²)`. Les parts proviennent des montants nets strictement positifs par structure après filtres de Synthèse. N est le nombre de structures distinctes de la catégorie choisie dans la table reçue, hors ND. Ce périmètre observé ne garantit pas l’éligibilité de toutes les structures. La couverture vaut `100 × bénéficiaires / N`. Une diffusion de 50 % équivaut à une répartition égale entre la moitié du périmètre ; un seul bénéficiaire donne 100/N %. Sans affectation positive, l’indice est non calculable ; avec N = 1, il vaut 100 % sans permettre de comparer la diversité.

L’analyse suit toutes les années et natures sélectionnées dans Synthèse, indépendamment de l’exercice de référence du panneau des programmes. Les programmes homonymes de GP différents restent distincts. Les programmes sans budget net positif (au moins un demi-centime avant arrondi) sur le périmètre sélectionné sont masqués. ND est exclu des parts, mais inclus dans le budget en mode Toutes les structures.

Le filtre **Type de structure** propose Toutes les structures, Départements, Pôles et directions, et Collèges et instituts (autres). La classification provisoire ignore casse, accents et espaces initiaux : préfixe département(s), préfixe direction(s) ou pôle(s), puis les autres libellés hors ND. La liste classée est consultable dans **Méthode de calcul**. Le filtre recalcule budget et indicateurs dans la catégorie ; ce classement n’est pas encore une catégorie métier validée ni un champ mappé.

La couleur et la légende utilisent la thématique principale du programme (plus grand montant net, puis libellé en cas d’égalité). Cliquer une thématique masque ou réaffiche ses programmes dans la table et les deux graphiques, sans recalculer les budgets des programmes visibles. Les entrées décochées restent disponibles et grisées. Le choix est mémorisé dans le navigateur.

Test : `node tests/dispersion.cjs` (mêmes prérequis que les autres tests Chromium). Il vérifie les calculs, les filtres, les homonymes, le tri, la géométrie à 45°, les tailles des bulles et l’actualisation à réception des données.

### Mémorisation de la vue

Le navigateur conserve automatiquement l’onglet actif, les filtres communs et indépendants, les modes radiaux ou empilés/groupés, les années de référence et la nature de Synthèse, ainsi que l’échelle logarithmique, le type de structure et les thématiques masquées dans Budget et diffusion. Une fenêtre de zoom ou d’analyse ouverte est restaurée à la réception des données ; une fenêtre fermée reste fermée. Le retour après isolation d’une thématique est également conservé. Les choix sont relus et rapprochés des valeurs encore disponibles dans les données.

Cette mémoire est locale au navigateur et à l’adresse du widget (hors paramètres de requête) : elle reste disponible après rechargement ou navigation, mais n’est pas synchronisée entre utilisateurs ou appareils et dépend de l’autorisation du stockage local. Aucune ligne budgétaire ni aucun montant n’est enregistré dans cet état d’interface.

Test : `node tests/persistence.cjs`, avec les mêmes prérequis que les autres tests.

Les deux vues radiales, normales et agrandies, utilisent la plus grande échelle qui conserve tout le diagramme visible dans la fenêtre. La place des titres et légendes est prise en compte ; aucun minimum de taille ne force un débordement. Le cadrage est recalculé au redimensionnement, au défilement et à l’ouverture des filtres. En zoom, les légendes très longues disposent de leur propre zone de défilement pour préserver l’espace du diagramme. Les vues classiques gardent leur fonctionnement habituel.

Test : `node tests/radial-fitting.cjs` (mêmes prérequis Chromium/Playwright), avec 160 éléments et libellés longs, sur ordinateur, tablette et mobile, en portrait et paysage.

Les infobulles des deux vues radiales affichent trois lignes dans cet ordre : libellé et montant de la feuille (programme ou structure), libellé et total de la thématique parente, puis total de toutes les thématiques sélectionnées. La première ligne ne répète pas la thématique. Les montants suivent les filtres de la vue, y compris les légendes, et conservent les montants négatifs. Le même affichage est disponible au survol, au clic et au clavier, dans la vue normale et le zoom.

Test : `node tests/radial-tooltip.cjs` (mêmes prérequis que les autres tests).


### Fenêtre autonome et plein écran

Le bouton **Ouvrir dans une fenêtre** ouvre la vue actuelle sans le cadre de Grist. Depuis le zoom ou l’analyse des programmes, utilisez **Fenêtre autonome** pour reprendre ce détail. La nouvelle fenêtre conserve les filtres et le mode d’affichage de départ ; ses modifications restent ensuite indépendantes de la vue dans Grist. Le bouton **Plein écran** utilise le plein écran du navigateur ; Échap permet d’en sortir.

Les données s’actualisent automatiquement tant que le widget d’origine reste ouvert. **Actualiser les données** permet aussi de les redemander. Après fermeture de la source, la dernière copie reste utilisable tant que la fenêtre autonome reste ouverte ; son rechargement nécessite de retrouver la source. Les filtres et la vue sont conservés dans la session de cette fenêtre, sans enregistrer les données budgétaires. Les données transitent directement entre les deux fenêtres, sans serveur supplémentaire ni montant dans l’URL. Si l’ouverture est bloquée, autorisez les fenêtres surgissantes pour le widget.

Test : `node tests/standalone.cjs` (mêmes prérequis que les autres tests). Il couvre l’ouverture depuis une iframe, la reprise des filtres et du zoom d’analyse, l’indépendance des sélections, l’actualisation des données, le rechargement, le plein écran et la fermeture de la source.


### Nature facultative

Le champ **Nature** est facultatif dans le mapping Grist. Sans colonne disponible, ou en choisissant **Non mappé** dans le menu Mapping du widget, le premier onglet devient **Budget annuel** et affiche une barre de total par exercice, sans ventilation ni légende Nature. Les filtres Nature et le sélecteur Nature de Synthèse sont masqués. Les autres vues prennent tous les montants du périmètre, sans filtre de nature implicite. Dans **Total par structure**, les segments représentent alors les GP ; le détail des programmes, les vues radiales et l’analyse de diffusion restent disponibles. Mapper de nouveau Nature réactive les contrôles correspondants.

Test : `node tests/optional-nature.cjs`, avec les mêmes prérequis que les autres tests. Il vérifie l’absence de colonne, la désactivation explicite, le remapping, les totaux, les filtres de GP et le détail des programmes.


Le mapping est enregistré dans les options du widget Grist (`fieldMapping`), sans copie dans le stockage local du navigateur. Le bouton Enregistrer attend la confirmation de l’API ; quand la relecture des options est disponible, il vérifie également la valeur enregistrée. Un refus ou une incohérence reste affiché dans le dialogue de mapping. Les autres options du widget sont préservées. À l’ouverture, les options reçues de Grist font autorité, y compris depuis un autre navigateur.

Test : `node tests/mapping-persistence.cjs`. Avec une API Grist simulée, il contrôle l’écriture et la relecture des options, la reprise dans un navigateur vierge, la conservation des autres options et les erreurs de sauvegarde. Il ne vérifie pas les droits d’un document Grist réel.


La carte proportionnelle de **Total par thématique** est une **carte arborescente** (*treemap*). Ses infobulles reprennent le même composant que les vues radiales : programme et montant, thématique et montant net, puis total de toutes les thématiques sélectionnées. Les totaux suivent les filtres et incluent les montants négatifs, même si seules les surfaces positives sont dessinées. Le survol, le clic et le focus clavier donnent le même détail, dans la vue normale et le zoom.

Après isolation, **Rétablir les thématiques** retrouve la sélection précédente. Si les anciens libellés mémorisés n’existent plus dans la source, il réactive les thématiques disponibles au lieu de tout désélectionner. Le test `node tests/theme-total.cjs` couvre ce cas après rechargement. `node tests/treemap-tooltip.cjs` vérifie les trois montants, les filtres de période et de légende, les valeurs négatives et la restauration dans les deux affichages.
