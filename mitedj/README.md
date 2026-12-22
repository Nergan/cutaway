# MiteDJ

**[English](README.md)** · **[Русский](README.ru.md)**

This directory is the MiteDJ application and the `/mitedj` route on the main site. `server.js` stores the rooms in MongoDB and serves the queue. The Python module starts that program and publishes it at `/mitedj`, so a room opened as `/mitedj/shlapa` stays on this site.

`https://mitedj.pages.dev` embeds this page and keeps the room name from its own address. The owner session cookie is stored both as a first-party cookie and as a partitioned cookie, so the framed page can keep the owner signed in. `https://mitedj.onrender.com` only says that the site has moved.
