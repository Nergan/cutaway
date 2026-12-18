# MiteDJ

**[English](README.md)** · **[Русский](README.ru.md)**

This directory is the `/mitedj` route on the main site. It forwards each request to the queue service and tells that service the public prefix, so room links stay under `/mitedj`.

The queue and the MongoDB `rooms` collection live in that service. `https://mitedj.pages.dev` embeds this page.
