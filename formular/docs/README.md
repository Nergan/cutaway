# Formular: redesign notes

**[English](README.md)** · **[Русский](README.ru.md)**

This directory says what still has to be done to formular, which limits apply, and how to deal with them. It rests on the research of 2026-10-03: the project and the surrounding code, checks of the live Space and the Hugging Face API, and web sources (the summary is in `10-research.md`).

**Status:** on 2026-10-04 the owner allowed implementation to start from `09-roadmap.md`. After looking at the site, the stage 0–2 rewrite was taken back out of the code (decision D17): the live formular is the previous interface plus speech to text and text to speech. The stage documents describe the later goal, not the code that is running. The live REST API is described in [`../README.md`](../README.md).

## Goal

Turn formular from a "one file to one format" converter into the widest any-to-any converter, where the line between conversion and transforming data almost disappears:

- every uploaded file and every result lives in one shared workspace; the interface shows what can be done with a file and with a combination of files (video + audio replaces the track, picture + audio becomes video, a template + a table becomes a batch of documents);
- operations join into chains; the result of any operation is a new file that can be used again;
- long operations run as background jobs; the user can close the tab and come back by a temporary link until it expires;
- everything the server can do is available through the API;
- AI operations are marked as such; models are chosen automatically, and the user can name one;
- the experience stays at least as good as today: lasso, hotkeys, local previews, a live preview of effects.

## Owner decisions

| # | Date | Decision | What follows |
|---|---|---|---|
| D1 | 2026-10-03 | The HF account is free; Space `Nargan/projects` is a legacy container that still has the old free Docker Spaces terms | A new Docker/CPU Space cannot be created. Every server-side piece lives in this Space next to the others. Do nothing to the Space that HF could treat as recreating or duplicating it |
| D2 | 2026-10-03 | AI is only what can be done for free with our own means | AI runs on the CPU Space and in the user's browser (WASM/WebGPU). No HF login, Inference Providers, or ZeroGPU charged to the visitor |
| D3 | 2026-10-03 | Models only with permissive licenses | The automatic picker filters licenses; the policy is in `02-constraints.md` |
| D4 | 2026-10-03 | The link has to last long enough for the user to collect the result: tens of minutes to hours, at most a day | A workspace lives at most 24 hours; long-term storage is not required |
| D5 | 2026-10-03 | MongoDB and Cloudinary may be used; media in Cloudinary is masked the same way as in netlazy | Mongo holds metadata and the job queue. The Cloudinary part was narrowed by D13 |
| D6 | 2026-10-03 | Do not hardcode particular models: pick the best one automatically, and let the user choose | The algorithm is in `04-ai.md` |
| D7 | 2026-10-03 | Every AI operation is clearly marked in the UI | The specification is in `06-ux.md`, and result marking is in `04-ai.md` |
| D8 | 2026-10-03 | For now, documentation only, no code | **Cancelled on 2026-10-04** by D9 |
| D9 | 2026-10-04 | Start implementation by the stages in `09-roadmap.md`, from stage 0 | Each stage leaves formular working. Do not break the hub's shared contracts. Do not change legacy Space settings |
| D10 | 2026-10-04 | AGPL and GPL libraries are acceptable inside the formular process. Do not replace PyMuPDF | The model policy (D3) stays. P16 is closed: PyMuPDF stays |
| D11 | 2026-10-04 | Do not add Java to the image for decompilation until there is a separate estimate of image size, memory, and CPU | Until that estimate, stage 8 does not install a JRE and does not pull tools that need one |
| D12 | 2026-10-04 | Keep the encryption key in the user's link (the URL fragment), not in a server master key | The server does not store the key. After a restart a mirror cannot be read without the key. There is no mirror anyway; see D13 |
| D13 | 2026-10-04 | Do not mirror files to Cloudinary | Bytes stay on the local disk and only for the life of the workspace: from 12 hours, no longer than 24 (D4). A disk restart erases files; the user is shown that. MongoDB from D5 remains for metadata and the queue |
| D14 | 2026-10-04 | Do not add the secret `FORMULAR_HF_TOKEN` | It is not a public API key. The public formular API stays without a token. Model search and download stay anonymous, with a cache. Do not create the secret on the legacy Space |
| D15 | 2026-10-04 | PDF translation may use BabelDOC (AGPL-3.0) | This agrees with D10. Connect it at stage 7, not earlier |
| D16 | 2026-10-04 | Server models are downloaded after startup and deleted when the job releases them. The orchestrator sends formular only to Hugging Face hosts and does not lift the network mute for a project that has no host list | formular memory on hf is 5120 MiB inside a shared budget of 12288. The temporary directory is 8192 MiB, one file up to 4096 MiB. CPU of processes with nice 19 or higher does not kill the worker; memory, processes, and disk still do. PyTorch and Java are not in the image |
| D17 | 2026-10-04 | Return the interface and the converter to the snapshot from before the rewrite. The first AI operations in this interface are speech to text and text to speech. The weights of those operations stay in the temporary-directory cache while the limit allows, so a voice sample is not downloaded again | There is no separate panel: the AI mark sits on the format chip. Recognition is Whisper tiny (MIT), up to 3 minutes. Speech is four English voices from public-domain datasets (Norman, John, LJ Speech, Cori); this runtime has no Russian voice with a consistent license. The outbound request limit was later raised by D18. The cache is wiped together with the Space disk |
| D18 | 2026-10-04 | Speech splits text by language, including inside one file, and speaks with that language's voice when a permissive model exists. formular's outbound request limit on hf is 2400 per minute | An English span uses the chosen voice. German and French are MLS, CC-BY-4.0, trained from scratch. Spanish is carlfm, public domain. Dutch is rdh and nathalie, CC0. Swedish is nst, CC0. Ukrainian is lada and mykyta in one CC0 model; it reads letters, so the file title is marked as letter-by-letter before the run, or a paragraph collapses into a few seconds. Russian still has no voice of its own: the available Piper models were fine-tuned from a non-permissive English base or carry a forbidden license, so a Russian span is read by the chosen English voice. 2400 requests covers pronunciation data: hundreds of small files, two connections each |
| D19 | 2026-10-09 | Speech and recognition take part in path finding, not only in the pairs "txt to audio" and "audio/video to txt" | A format that reaches txt by ordinary steps can be spoken. A format that reaches audio or video by ordinary steps can be recognized and converted onward into anything that comes from txt. A direct media conversion is not replaced by "recognize and read it again". The AI mark sits on a target whose chosen path contains a speech step. Pictures were taken out of this rule by D20 |
| D20 | 2026-10-16 | Do not speak a picture, even if path finding reaches txt through pdf | `jpg`, `png`, `webp`, and `svg` still convert to pictures and pdf. The targets `mp3`, `wav`, and `ogg` are not offered for them and are not run: text lifted off a page of a drawing is not the text of a document. Speaking documents, tables, and markup, and recognizing audio and video, stay under D19 |
| D21 | 2026-10-16 | Complex PDF layout becomes plain text in markdown, and a picture that is the content gets a temporary link | Columns, dot leaders, running headers, the page background, and a frame under the words are not carried over: the text remains in reading order. A picture that is itself the content gets a link. D22 replaced the link host. If the host rejects the file, the text is still returned |
| D22 | 2026-10-16 | Pictures from a PDF are published to Imgur anonymously, through a Client ID from a Space secret | The secret is named `SHAREX_IMGUR_CLIENT_ID` and reaches the process only because the name is in `env_allowlist`. It is an application Client ID for the header `Authorization: Client-ID`, not a user token. The owner did not receive a private identifier, so the secret is a public identifier for anonymous upload. A picture stays on Imgur until someone deletes it. If the identifier is missing, the quota is spent, or the upload is rejected, the same picture stays inside the markdown. A grid whose cells are stored in columns is written as a markdown table, not as a paragraph. In the host list `tmpfiles.org` was replaced by `api.imgur.com` |
| D23 | 2026-10-18 | Direct media in the browser is computed by single-threaded ffmpeg.wasm; server ffmpeg remains | Pairs of `mp4`, `webm`, `mp3`, `wav`, `ogg`, and `gif` with no extra flags and no speech step are computed on the page by `@ffmpeg/core` 0.12.6. The GPL core is downloaded when the image is built, into `static/vendor/ffmpeg`, and is not stored in git. The multithreaded build is not used: it needs isolation headers on a shared origin. The API, pictures, archives, documents, and speech still go through the server. If the core fails to load, the same pair goes to the server |
| D24 | 2026-10-18 | Config comes only from config | `json`, `yaml`, `toml`, and `xml` convert into each other. Prose, a document, a table, a picture, and a transcript are not wrapped in them: such a file would look like data but would be a paragraph inside a fake root. A transcript can still be obtained as text and as a document (`txt`, `md`, `html`, `pdf`, `docx`) |
| D25 | 2026-10-18 | A file larger than one request is assembled from pieces | One request on hf is still at most 128 MiB. The page cuts the file into 32 MiB pieces and assembles it in the same session. The assembled file is up to 3 GiB: less than the 4 GiB single-file cap, and it leaves room in the 8 GiB temporary directory for the model cache and the result. The result is still at most 128 MiB. A minute of traffic is 512 MiB, so a 3 GiB upload takes several minutes. An archive still unpacks to at most 128 MiB |

Add new decisions to this table with a date. If a decision cancels an older one, do not delete the older one: mark it cancelled.

## Decisions waiting on the owner

1. Accepting complaints about content (DSA, article 16) and registering a DMCA agent (optional, for the United States). This is not the same as masking files from a third-party store: masking hides bytes from the provider, and a complaint is how a third party asks to delete one workspace. Under D13 the files already live only on the Space disk and for no more than a day. An explicit yes or no is needed for a short "report" form that deletes the workspace. (`02-constraints.md`, section 6.)

## Document map

| File | Contents |
|---|---|
| `01-current-state.md` | How formular works now, which parts of the experience to keep, known bugs, and problems with their resolutions |
| `02-constraints.md` | Limits: the HF platform, orchestrator limits, ecosystem contracts, scanners, licenses, law, limits of outside services |
| `03-architecture.md` | Target architecture: workspace, types, operation registry, planner, executors, jobs, storage, links, safety |
| `04-ai.md` | AI under D2/D3: model catalog, automatic choice, adapters, model cache, marking, document translation, decompilation |
| `05-api.md` | Public API: endpoints, chain format, limits, compatibility, MCP |
| `06-ux.md` | Experience: selection, action panel, drag combinations, command palette, jobs, hotkeys, the AI mark |
| `07-catalog.md` | Catalog of conversions and operations by domain, with engines, licenses, executors, and priorities |
| `08-infrastructure.md` | Concrete changes to `orchestrator.toml`, the supervisor, the Docker image, tests, and CI |
| `09-roadmap.md` | Stages, acceptance checks, dependencies, risks |
| `10-research.md` | Checked facts with sources and dates, and open questions |

## Glossary

- **Workspace** — one user's files and jobs, reached by a temporary link; it lives no longer than 24 hours.
- **Asset** — any file in the workspace, uploaded or produced by an operation. It remembers where it came from.
- **Kind** — the meaning of the data: document, table, image, audio, video, subtitles, a 3D model, an archive collection, and so on.
- **Format** — one serialization of a kind: `mp4`, `docx`, `glb`.
- **Operation** — a typed action with input roles, parameters, and outputs: `convert`, `video.replace_audio`, `pdf.merge`, `audio.transcribe`.
- **Input role** — a named slot of an operation: `video`, `audio`, `watermark`, `template`, `data`.
- **Executor** — where a step runs: the user's browser, or the server (CPU Space).
- **Chain / recipe** — a graph of operation steps; the same JSON for the UI and the API.
- **Job** — a recipe run on the server, with a queue, progress, and recovery after a restart.
- **Collection** — an asset that contains other assets: an archive, a multi-page PDF, a set of video frames. An operation on one element can be applied to every element of the collection.
- **Model adapter** — code that knows how to run one family of models for one task.
- **Capability link** — an unguessable link to a workspace; the encryption key is stored in the URL fragment after `#` and does not reach the server by itself.
