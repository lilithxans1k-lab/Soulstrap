# Soulstrap mod library

This folder is what the Mods page's **Library** reads. Upload it to your GitHub repo (as `ModLibrary/` at
the top of the repo, on the `main` branch) and set `UpdateRepo` (or `ModLibraryRepo`) in `AppInfo.cs`.

- `index.json`: the list of mods (name, description, preview, download, checksum, files)
- `packs/`: one zip per mod, laid out like the Roblox folder (e.g. `content/sounds/ouch.ogg`)
- `previews/`: preview images (and `.wav` sound previews)

## Adding a mod (no file editing)
1. In Soulstrap, verify your developer account, then go to **Mods → Library → Add to library**.
2. Pick this folder, the mod's files, a name and a preview, then press **Add to library**.
3. On GitHub, open the repo, press **Add file → Upload files**, drag this whole folder in, and **Commit**.

Changing a mod: add it again with the same name and a higher version number. People who have it get an
**Update** button. Removing a mod: delete its entry from `index.json` and its files, then upload.

Starter mods (Pastel Paw, Soul Flame, Neon Dot, Soft Pop, Retro Blip) are original, made for Soulstrap.
