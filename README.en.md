# WebXR Community Catalog

[Browse the catalog](https://miaoquxiang.github.io/webxr-community-catalog/en/) · [Build submission files](https://miaoquxiang.github.io/webxr-community-catalog/en/submit.html) · [简体中文](README.md)

The WebXR Community Catalog indexes experiences hosted by independent creators. Open an experience in a compatible browser, or enable the community source in Miaoquxiang Launcher and add individual experiences to your home screen.

## For creators

- Follow the [contributor guide](CONTRIBUTING.en.md) to submit, update, or withdraw an experience.
- Provide a Chinese and English title and summary for each new listing. The [manifest builder](https://miaoquxiang.github.io/webxr-community-catalog/en/submit.html) generates the two JSON files you need.
- Use the [submission skill](skills/webxr-community-submission/SKILL.md) to prepare manifests and a PR draft with a coding assistant. Start from the repository root so the skill can find the contributor guide.
- Use the [directory template](https://github.com/miaoquxiang/webxr-directory-template) to publish your own compatible catalog. It includes v1 schemas and sample data.

## For maintainers

Use Git and Node.js 24. Check out this repository and `webxr-directory-template` as sibling directories. Run `npm ci` and `npm test` in each. Set `CATALOG_REPOSITORY=miaoquxiang/webxr-community-catalog`. For local review, run `node src/run.mjs preview <full-commit-sha>`, serve `dist-preview/` over HTTP, and open `/` and `/en/`. The preview shows reachability as “Not checked yet.” The publish command, `node src/run.mjs publish <full-commit-sha>`, performs HTTPS checks and writes `dist/`.

GitHub Actions publishes the Pages site. `WEBXR_TEMPLATE_COMMIT` identifies a trusted template commit. The submission check reads the proposed Git tree as data using the base revision's validator. Creator pull requests may change only site and experience listings under `sites/`. Maintainers with write access submit site, tooling, and configuration changes from a `maintenance/` branch in this repository. CI tests and previews the proposed merge. Submit listing changes through a separate submission pull request. Maintainers review and merge changes into `main` for deployment.

After deployment, check that `catalog.json`, `status.json`, and `translations.en.json` refer to the intended revision. Launcher and self-hosted catalogs keep the v1 contract. The English site reads matching translations from the separate file and uses the original listing when English copy is unavailable. Scheduled checks update HTTP reachability. Record headset entry, interaction, and exit in the device test report. Official Miaoquxiang listings follow their own approval process.

The community website and publishing tools use the [MIT License](LICENSE). Each creator sets the terms for their own experiences.
