# Floater Edit SFX - Website

The official website + community for **Floater Edit SFX** by **RTBRT STUDIOS**.

## Features

- **Login accounts** - normal users and admins, with profile photos, badges and ranks.
- **Studio** - the full Floater Edit SFX audio editor runs inside the site.
  - Premium effects are limited to **10 uses per user** (admins are unlimited).
  - Free effects: Reverb, Reverse, Pitch Shift, Normalize, Fade, Chorus, Flanger, Radio Slapback, Delay Slapback.
  - After the 10 premium uses, other effects and the stock library are locked - but you can still upload your own sounds.
- **Community** - feed with image/audio attachments, public chat, user list.
- **Messages** - private messages with user search.
- **Admin panel** - create/manage accounts, badges & ranks, monitor sample exports, edit the effect catalog.
- **Responsive layout** - desktop, mobile portrait and landscape.

## Accounts

| Account | Password | Role |
|---|---|---|
| `rotbart` | `rotbart2001` | user |
| `admin` | `rotbart2001` | admin |

The admin can create more accounts in the Admin panel. The homepage and Studio are open to guests; signing in unlocks your profile, community, messages and your own premium-use quota.

## Run

Open `index.html` in a browser, or serve the folder:

```
python -m http.server 8080
```

then visit http://localhost:8080/

## Project layout

```
index.html        site shell (login + pages)
studio.html       the Floater Edit SFX editor (embedded in the Studio tab)
css/site.css      responsive theme
js/app.js         accounts, community, messages, admin
assets/           logo / splash
samples/          stock kits + samples (Drums, FX, Kits, Loops)
```

© RTBRT STUDIOS - All rights reserved.
