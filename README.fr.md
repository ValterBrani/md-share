# MD Share

[Read in English](README.md)

Écrivez en Markdown et partagez le résultat par un lien. Le document voyage dans le lien : pas de compte, pas de serveur, rien à téléverser.

**[Ouvrir MD Share](https://mdshare.sacic.me/)**

![MD Share : le Markdown aux signes surlignés à gauche, la page finie à droite](docs/screenshot.png)

## Ce que ça fait

- **Écrire** avec un aperçu en direct. Le texte est enregistré dans votre navigateur au fur et à mesure.
- **Ouvrir** un fichier `.md` ou `.txt`, ou le déposer sur la page. L'**enregistrer** ensuite en `.md`.
- **Imprimer ou créer un PDF** : un document propre, avec du vrai texte sélectionnable et des liens qui fonctionnent.
- **Partager** par un lien, de trois façons :
  - la page seule, idéale pour un CV
  - la page avec un bouton Edit
  - l'éditeur
- Thèmes clair et sombre, sur ordinateur et sur téléphone.

MD Share lit le Markdown de GitHub : tableaux, listes de tâches, code coloré et liens vers les titres. L'interface est en anglais.

## À propos des liens partagés

- **Toute personne qui a le lien peut lire le document.** N'y mettez ni mot de passe ni donnée privée.
- **L'expiration est une politesse, pas un verrou.** Un lien expiré ne s'ouvre plus, mais le texte est encore dedans, et quelqu'un qui s'y connaît peut le décoder. Le cacher pour de vrai demanderait un serveur.
- **Un long document fait un long lien.** Le texte est compressé, et MD Share vous avertit au-delà de 2 000 caractères, où certaines messageries commencent à couper les liens. La limite est de 32 000.
- Les liens créés avec les versions précédentes fonctionnent toujours.

## Sécurité

N'importe qui peut fabriquer un lien, donc le document est traité comme non fiable :

- [DOMPurify](https://github.com/cure53/DOMPurify) retire les scripts et tout ce qui pourrait imiter la page.
- Une Content Security Policy bloque les scripts intégrés et les requêtes sortantes, au cas où quelque chose passerait.
- Les librairies sont incluses dans le dépôt au lieu d'être chargées depuis un CDN.

Les images d'un document sont chargées depuis leur site d'origine, qui peut donc voir l'adresse IP du lecteur.

## L'utiliser localement

```bash
git clone https://github.com/ValterBrani/md-share.git
```

Ouvrez ensuite `index.html`. Il n'y a rien à compiler.

| Fichier | Rôle |
| --- | --- |
| `index.html`, `assets/js/app.js` | L'éditeur |
| `view.html`, `assets/js/view.js` | La page que voit le lecteur |
| `assets/js/share.js` | Crée et lit les liens |
| `assets/js/render.js` | Transforme le Markdown en HTML sûr |
| `assets/js/marks.js` | Surligne les signes Markdown dans l'éditeur |
| `assets/vendor/` | marked, DOMPurify et highlight.js |

Les tests couvrent le format des liens, y compris ceux des versions précédentes. Lancez-les avec Node 22 ou plus récent :

```bash
node --test
```

## Licence

[MIT](LICENSE). Les librairies gardent leur propre licence, dans `assets/vendor/`. Les polices Atkinson Hyperlegible sont sous [licence SIL Open Font](assets/fonts/OFL.txt).
