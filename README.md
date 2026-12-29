<div align="center">

<img src="assets/banner.png" alt="Uploader, an invite only file uploader" width="100%">

**Upload a file, choose who can open it and when it's deleted. Only people you invite can upload.**

[![License](https://img.shields.io/badge/license-AGPL--3.0-blue)](LICENSE) [![Status](https://img.shields.io/badge/status-early-orange)](#status)

</div>

---

## <img src="assets/clip.svg" width="30" alt=""> Uploader

Uploader is a file host for you and the people you invite. Everyone else can only open the links they're sent. The copy at [uploader.kars.bio](https://uploader.kars.bio) is mine and stays invite only. The code is here to read and borrow from.

## Don't build on top of this

I don't recommend it. The API and the design are likely to change without warning.

It also signs people in with KARS ID, whose internals aren't publicly documented. To run your own copy you'd have to replace that part yourself.

Everything else is fair game, whether you want a piece of the code or just an idea.

## What you get

- **Links that delete themselves**: after an hour, a day, a week or a month, or after a set number of opens
- **A say in who opens it**: anyone with the link, anyone with the password, or only the people you name
- **End-to-end encryption**: turn it on for a file and it's encrypted in your browser. The key stays in the link, so the server can't read the file
- **Secrets**: paste a password or a `.env` file and send it as a link. It's always encrypted, and deleted once someone opens it. You can see when that was
- **Asking for files**: list what you need and send one link. People don't need an account to answer, and what they send is encrypted on their device
- **Discord embeds**: edit the title, text, picture and colour with a live preview, with a different embed for each folder
- **Uploads from other apps**: a ShareX config, or one command

```bash
curl -F file=@photo.jpg -H "Key: $KEY" https://uploader.kars.bio/up
```

Files can be up to 2 GB and each person can keep 20 GB. Admins change both in the app, for everyone or for one person.

## What the server can see

Admins can open any file that isn't encrypted, and delete any file. For an encrypted file they see its name, size and owner, and nothing inside it. If you lose the link to an encrypted file, nobody can open it again.

Secrets, and everything people send you through a request, are always encrypted. The key of a request stays in the browser that made it, so keep the full link if you want to open the files somewhere else.

## Run it

You need Docker, and an app with its redirect address at `https://<your address>/callback` and its sign-out address at `https://<your address>/kars-id/logout` in KARS ID. Turn on Role for the app there: whoever is an admin of KARS ID is then an admin here.

```bash
cp .env.example .env   # fill in the empty ones that aren't marked optional
docker compose up -d --build
```

That starts the app on port 3000 and a Postgres next to it. The tables are made when the app starts. Files and the database each have their own volume, so back up both.

Put it behind a proxy with HTTPS. The app sends files up in parts of 8 MB, so a proxy with a limit on the size of a request is fine. `curl` and ShareX send the whole file at once, so they stop at that limit, which is 100 MB on Cloudflare's free plan.

## Develop

You need Node 24, pnpm and Docker.

```bash
pnpm install
pnpm db:up    # Postgres on port 5440
pnpm dev
pnpm check    # types, lint, format and tests
```

Put `DATABASE_URL=postgres://uploader:uploader@localhost:5440/uploader` in `.env.local` with the settings from `.env.example`. The tests that go through the app only run when `APP_URL` has the address of a running copy with the same settings.

| Where | What |
|---|---|
| `src/app` | Pages and API routes |
| `src/components/features` | One folder for each screen |
| `src/lib/contract` | What the API takes and answers, shared by both sides |
| `src/lib/files`, `src/lib/links` | Uploading, and who can open a link |
| `src/lib/requests` | Asking for files, and taking in what people send |
| `src/lib/crypto` | The encryption that runs in the browser |
| `src/db` | Tables and migrations |

## Status

Early, and without releases. `main` is what runs at uploader.kars.bio.

## License

[AGPL-3.0](LICENSE) with one [added term](NOTICE.md): anything made from this code has to keep a visible credit that links to [kars.bio](https://kars.bio).
