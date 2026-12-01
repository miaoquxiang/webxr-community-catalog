# Contributing WebXR experiences

[简体中文](CONTRIBUTING.md)

## Prepare the experience

1. Publish the home page and experience at public HTTPS addresses. Check the URLs in a signed-out browser. If the experience requires a login, declare it in the manifest and describe the access steps in the pull request.
2. Confirm you have permission to distribute the experience, artwork, and cover image. Prepare public attribution or license information. When reporting a headset test, record the device, browser version, date, and what happened during entry, interaction, and exit.
3. Document content warnings, comfort considerations, and age information. Use `null` for an unrated experience and `0` for an all-ages recommendation. Report any enforced minimum access age separately. The creator's site enforces access restrictions.

## Submit a listing

1. Use the [manifest builder](https://miaoquxiang.github.io/webxr-community-catalog/en/submit.html) to create the site and experience files. Choose **Validate and generate files** to download both. Every new listing needs a Chinese and an English title and summary. Each title can be up to 100 characters and each summary up to 500. To write JSON by hand, use the [v1 schemas](https://github.com/miaoquxiang/webxr-directory-template/tree/main/schema) and the [example catalog](https://github.com/miaoquxiang/webxr-directory-template/blob/main/examples/catalog.json) for the base fields, then add the following copy fields to your experience file.

   ```json
   {
     "title": "珊瑚礁观察",
     "summary": "从不同位置观察珊瑚礁。",
     "translations": {
       "en": {
         "title": "Reef View",
         "summary": "Observe the coral reef from different viewpoints."
       }
     }
   }
   ```
2. Fork the community repository and place the two files at these paths.

   ```text
   sites/<publisher>/<site>/site.json
   sites/<publisher>/<site>/items/<item>.json
   ```

   Use lowercase letters, digits, and hyphens in IDs. Each segment starts with a letter or digit and contains at most 48 characters. Set the site ID and the item's `siteId` to `<publisher>/<site>`. The item's `id` matches its filename without the extension.

3. Open a pull request against `main`. Include the public entry URL, attribution or license information, and the device and browser results you can substantiate. Keep passwords, tokens, and private links out of Git and the pull request.
4. Address feedback from **Validate submission** and the maintainers on the same pull request. After the maintainers merge and deploy it, check both language versions through the switch on the [published catalog](https://miaoquxiang.github.io/webxr-community-catalog/en/). Automated HTTP checks confirm reachability from the probe environment.

## Update or withdraw a listing

- For an update, retain the existing IDs and change `version` with the release. Keep both translations current when supplied. Existing single-language listings can add a translation on an update. Recheck entry, compatibility, or warnings when they change.
- To withdraw an experience, open a pull request that removes its item JSON.
- To report an inaccurate listing or inaccessible entry, [open an issue](https://github.com/miaoquxiang/webxr-community-catalog/issues/new) with the directory URL and experience name.
