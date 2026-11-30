---
name: webxr-community-submission
description: Prepare, validate, update, or withdraw a WebXR experience listing for the Miaoquxiang WebXR Community Catalog. Use when a creator needs site.json, an item manifest, or a submission PR draft.
---

# Prepare a WebXR community listing

1. Read the contributor guide in [English](https://github.com/miaoquxiang/webxr-community-catalog/blob/main/CONTRIBUTING.en.md) or [Chinese](https://github.com/miaoquxiang/webxr-community-catalog/blob/main/CONTRIBUTING.md). In a community checkout, open the matching local guide first. Use the [v1 schemas](https://github.com/miaoquxiang/webxr-directory-template/tree/main/schema), the [example catalog](https://github.com/miaoquxiang/webxr-directory-template/blob/main/examples/catalog.json), and the [manifest builder](https://miaoquxiang.github.io/webxr-community-catalog/en/submit.html).
2. Gather the creator’s public HTTPS home page and experience entry URL, stable IDs, current release version, attribution and asset rights evidence. Ask about login, actual minimum access age, recommended age, content and comfort warnings, and tested devices. Leave unverified compatibility and device results unclaimed. A recommended age of zero means all ages, while null means unrated.
3. Save the site as `sites/<publisher>/<site>/site.json` and the work as `sites/<publisher>/<site>/items/<item>.json`. Match `site.id` and `item.siteId` to `<publisher>/<site>`, and match `item.id` to its filename. Reuse IDs for updates. Increment the author version when the release changes.
4. For a new listing, save the creator-approved Chinese title and summary as `title` and `summary` and the English versions as `translations.en.title` and `translations.en.summary`. Titles can be up to 100 characters and summaries up to 500. Use the creator's approved wording for each language. Keep both versions current when updating a bilingual listing.
5. Check the public URLs. Validate the site and the base item fields against v1 and check the English copy fields against the contributor guide, or generate both manifests with the community form. In the PR draft, include the authorization or attribution source, browser and device versions, and the observed entry, interaction, and exit results. Record HTTP reachability and headset results on separate lines. Keep credentials and other private data out of Git.
6. For withdrawal, draft a PR removing the item manifest. Open or update a public PR only when the creator has authorized that action. Confirm publication on both language pages after the maintainers merge and deploy.
