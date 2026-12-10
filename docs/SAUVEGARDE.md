# Sauvegarde et réveil de l'appli

L'automatisation GitHub « Réveil et sauvegarde » (`.github/workflows/sauvegarde.yml`) fait deux choses :

- **Tous les jours** : elle interroge l'appli pour que Supabase (offre gratuite) ne la mette jamais en pause.
- **Chaque lundi** : elle exporte la base, la **chiffre** et la garde **90 jours** dans GitHub (onglet *Actions*, puis le dernier passage, puis *Artifacts*).

Le dépôt est public : sans la phrase secrète, les sauvegardes sont illisibles.

## Mise en place (une seule fois)

Dans GitHub : *Settings* → *Secrets and variables* → *Actions* → *New repository secret* :

1. `SUPABASE_DB_URL` : dans Supabase, bouton **Connect** → **Session pooler** → copier la chaîne `postgresql://postgres.mdxzettsfwuhvizasyfd:[YOUR-PASSWORD]@…pooler.supabase.com:5432/postgres` en remplaçant `[YOUR-PASSWORD]` par le mot de passe de la base.
2. `BACKUP_PASSPHRASE` : une longue phrase secrète. **À garder ailleurs** (gestionnaire de mots de passe) : sans elle, impossible de relire une sauvegarde.

Test : onglet *Actions* → *Réveil et sauvegarde* → *Run workflow*.

## Restaurer une sauvegarde

1. Télécharger le fichier `simencourt-AAAA-MM-JJ.sql.gz.gpg` (Actions → passage du lundi → Artifacts), puis le dézipper.
2. Déchiffrer :
   ```
   gpg -d simencourt-AAAA-MM-JJ.sql.gz.gpg | gunzip > sauvegarde.sql
   ```
3. Recharger dans une base vide (nouveau projet Supabase) avec `psql "<chaîne de connexion>" -f sauvegarde.sql`.
   Dans un projet Supabase neuf, les schémas `auth` et `storage` existent déjà : il peut être plus simple de ne garder que les parties `public` et `private` du fichier, puis de faire se reconnecter les membres. Demander de l'aide avant de toucher à la base en service.
