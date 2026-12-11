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

Les vues radiales ajustent leur diamètre au nombre de feuilles et à la longueur mesurée des libellés. Les noms des thématiques suivent les branches et gardent un espace avant les points ; le cadrage supprime les marges vides. Les grands diagrammes restent défilables pour préserver la lisibilité.

Les libellés radiaux dépassant 120 pixels passent sur deux lignes équilibrées, de préférence entre les mots. Cela concerne les thématiques et les libellés extérieurs (programmes ou structures), dans la vue normale et le zoom. Le diamètre est recalculé avec la largeur des lignes et leur espacement.

Les barres radiales utilisent une amplitude maximale de 108 pixels (trois fois la longueur initiale), avec une échelle linéaire commune au diagramme. Les rapports entre montants sont conservés.

### Budget et dispersion des programmes

Dans Synthèse, **Budget et dispersion**, à côté du titre des programmes, ouvre un nuage de points : budget sur X, dispersion normalisée sur Y, couleur de la thématique principale (plus grand montant net, libellé en cas d’égalité). Les programmes homonymes de GP différents restent distincts. L’infobulle et la table indiquent budget, couverture, dispersion et affectations ND. Les points superposés restent consultables dans la table.

L’analyse suit les filtres de Synthèse et toutes les années sélectionnées, indépendamment de l’exercice de référence du panneau des programmes. N est le nombre de structures distinctes de la catégorie choisie dans la table reçue, hors ND. Pour chaque programme, les parts sont calculées sur les montants nets strictement positifs par structure après filtres ; D = (1/Σparts² − 1)/(N − 1). ND est inclus dans le budget, exclu des parts. Sans affectation positive ou avec N inférieur à 2, l’indice est non calculable. Les filtres de structures modifient les montants analysés mais pas N.

Test : `node tests/dispersion.cjs` (mêmes prérequis que les autres tests Chromium). Il vérifie les cas concentré, uniforme, partiel et sans affectation, les homonymes entre GP et l’actualisation à réception des données.

L’analyse masque les programmes sans budget net positif (au moins un demi-centime avant arrondi) sur la période et le périmètre sélectionnés, dans le nuage comme dans la table. La case **Échelle logarithmique en X** permet de comparer plus facilement des budgets de tailles très différentes : des rapports égaux entre budgets ont des espacements égaux. Le mode linéaire reste celui par défaut.

Le filtre **Type de structure** propose Toutes les structures, Départements, Pôles et directions, et Collèges et instituts (autres). La classification provisoire ignore casse, accents et espaces initiaux : préfixe département(s), préfixe direction(s) ou pôle(s), puis tous les autres libellés hors ND. La liste classée est consultable dans **Méthode de calcul**. Ce classement n’est pas encore une catégorie métier validée ni un champ mappé. Le choix recalcule budget, couverture et dispersion dans la catégorie ; ND ne participe qu’au budget du mode Toutes les structures.

Dans **Budget et dispersion**, cliquer une thématique dans la légende masque ou réaffiche les programmes dont elle est la thématique principale, dans le nuage et la table. Les entrées décochées restent disponibles et grisées. Le filtre est propre à cette analyse, conserve les budgets et indices des programmes visibles et est mémorisé dans le navigateur, y compris après rechargement.

### Mémorisation de la vue

Le navigateur conserve automatiquement l’onglet actif, les filtres communs et indépendants, les modes radiaux ou empilés/groupés, les années de référence et la nature de Synthèse, ainsi que l’échelle logarithmique, le type de structure et les thématiques masquées dans Budget et dispersion. Une fenêtre de zoom ou d’analyse ouverte est restaurée à la réception des données ; une fenêtre fermée reste fermée. Le retour après isolation d’une thématique est également conservé. Les choix sont relus et rapprochés des valeurs encore disponibles dans les données.

Cette mémoire est locale au navigateur et à l’adresse du widget (hors paramètres de requête) : elle reste disponible après rechargement ou navigation, mais n’est pas synchronisée entre utilisateurs ou appareils et dépend de l’autorisation du stockage local. Aucune ligne budgétaire ni aucun montant n’est enregistré dans cet état d’interface.

Test : `node tests/persistence.cjs`, avec les mêmes prérequis que les autres tests.

### Comparer dispersion et diffusion effective

La fenêtre **Budget et dispersion** conserve sa première analyse et ajoute en seconde partie le **taux de diffusion effective des moyens** : `100 × structures effectives / N`, soit `100 / (N × Σ parts²)`. Les deux graphiques et tables suivent les mêmes filtres de Synthèse, type de structure, thématiques de légende et mode linéaire/logarithmique. Le budget, les montants nets positifs par structure et le périmètre N sont communs aux deux calculs. Une répartition égale entre la moitié des structures donne 50 % ; entre toutes, 100 % ; sur une seule, 100/N %. ND est exclu des parts. Sans affectation positive, l’indice est non calculable ; avec N = 1, la diffusion vaut 100 % sans permettre de comparer la diversité, tandis que la dispersion reste ND.

Les deux tables sont triables par en-tête : indicateurs, budget, nombre de structures ou libellés. Un second clic inverse le sens. Le tri est numérique pour les montants et indices, place les indices non calculables en dernier et reste indépendant pour chaque table. Les tris sont mémorisés avec la vue. La table complète permet de retrouver les programmes dont les points se superposent.
