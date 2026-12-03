# Maico (ventilation)

Pilotez et suivez une VMC double flux Maico WS depuis Gladys, sur votre réseau local (Modbus TCP). Rien ne passe par un cloud.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Maico (ventilation)** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

1. Activez le **Modbus TCP** sur l'unité (firmware 1.1.1 ou plus) et notez son adresse IP. Réservez-lui une adresse fixe sur votre box.
2. Dans l'onglet **Configuration**, saisissez l'**adresse IP**. Gardez le port (502) et l'adresse Modbus (10) sauf si vous les avez changés sur l'unité.
3. Enregistrez, puis cliquez sur **Tester la connexion**.

L'unité n'accepte qu'une seule connexion Modbus à la fois : l'intégration ne se connecte que pour lire ou écrire, puis se déconnecte. Fermez les autres clients Modbus si le test échoue.

## Utilisation

Ouvrez l'onglet **Découverte** et ajoutez l'appareil **Maico WS**. Il expose :

- des commandes : niveau de ventilation (arrêt, protection contre l'humidité, réduite, nominale, intensive), mode de fonctionnement, ventilation intensive, mode été, température cible de la pièce ;
- des capteurs : températures de la pièce, extérieure, d'air soufflé, extrait et rejeté, humidité de l'air extrait, débits, jours avant changement de filtre, défaut.

Les valeurs sont rafraîchies chaque minute par défaut (réglage **Intervalle de rafraîchissement**).

## Scènes et tableaux de bord

Déclencheurs : **Niveau de ventilation modifié**, **Défaut détecté**, **Changement de filtre à prévoir** (14 jours ou moins).

Actions : **Régler le niveau de ventilation**, **Ventilation intensive**, **Rafraîchir les données de la VMC** (renvoie niveau, température de la pièce et défaut).

Widget **Ventilation** : températures, niveau, mode, filtres, défaut, et boutons pour les niveaux réduit, nominal et intensif et la ventilation intensive.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-maico-ventilation/issues). La table des registres suit la documentation Modbus de Maico ; d'autres modèles de la gamme peuvent exposer d'autres valeurs.
