# Library Perks

[Find digital benefits from Canadian libraries](https://coolcode.ca/libraryperks/) · [View the reviewed directory](web/data/resources.json)

Compare 120 service listings at 17 public library systems, with coverage in all ten provinces and three territories. The December 24, 2026 edition contains a selection of 58 services. It cannot establish eligibility or a complete inventory for a region.

<!-- coolcode:guide -->
Pick a library and an activity or press Surprise me. Try Fix a car for repair diagrams or Read the news for old B.C. photos and ads. The five-round quiz asks which perks you can use from home. Save favourites and open See saved to export the list.

Try Kanopy and change the ticket cost to four. A 16-ticket allowance covers four titles at that price, while a 10-ticket allowance covers two with two tickets left. The calculator leaves conflicting and missing limits out of the arithmetic. Check the actual cost on each title.

In Directory, search Langley to find Fraser Valley, then look for Auto Repair Source or BC Historical Newspapers. Compare Ancestry to see which libraries require a visit. Use the official source beside each listing to check current access.
<!-- /coolcode:guide -->

[Repair diagrams](https://coolcode.ca/libraryperks/#perk=fraser-valley--auto) · [B.C. newspaper archives](https://coolcode.ca/libraryperks/#perk=fraser-valley--bchistory) · [Play the quiz](https://coolcode.ca/libraryperks/#quiz=1) · [Film tickets](https://coolcode.ca/libraryperks/#service=kanopy) · [Fraser Valley](https://coolcode.ca/libraryperks/#system=fraser-valley) · [Family history](https://coolcode.ca/libraryperks/#service=ancestry)

## Evidence and limitations

The December 23 review covered 102 entries. On December 24 we checked all 28 individual guides in the [Fraser Valley Digital Library](https://www.fvrl.bc.ca/digital-library) and added the missing 18. The individual pages take precedence where they give more specific access conditions. [BC Historical Newspapers](https://www.fvrl.bc.ca/bc-historical-newspapers) covers people in B.C. or Yukon and [PressReader](https://www.fvrl.bc.ca/pressreader) has separate instructions for on-site and remote reading. [Ancestry](https://www.fvrl.bc.ca/ancestry-library-edition) and [Consumer Health Complete](https://www.fvrl.bc.ca/consumer-health-complete) listed Thursday, December 31 as their subscription end date. The edition retains those notices. The [Kanopy guide](https://www.fvrl.bc.ca/kanopy) gave no numerical allowance, so the library appears in the directory only.

The [data](web/data/resources.json) links each library and service pair to one or more pages from a library or government website. We record the access condition supported by that page. Card type, location, licence terms and provider accounts can still affect access. A branch-only designation requires explicit local evidence. An unlisted service has unknown availability.

The [Ottawa service page](https://forms.biblioottawalibrary.ca/en/resources/kanopy) lists eight tickets and its [older guide](https://collections.biblioottawalibrary.ca/en/getting-started-kanopy) lists twelve. The [Edmonton borrowing guide](https://www.epl.ca/borrowing-guide/) lists five hoopla loans and its [streaming page](https://www.epl.ca/browse-streaming-movies/) also mentions ten. Neither discrepancy receives a single allowance. Compare [Toronto](https://tpl.ca/downloads-ebooks/getting-started-with-kanopy/) with [Vancouver](https://www.vpl.ca/borrowing/limits-holds-charges/digital) for the worked ticket example. One hoopla borrow and one Kanopy ticket are different units.

Search, shortlist, quiz score and calculation run locally. Reloading clears saves, search text and quiz progress. No library account information is collected. Shareable links use a URL fragment with public activity, listing, mode and filter IDs and the selected film cost. Aggregate CoolCode visit counts do not include search text. External links open the named sites.

## Expand or customize

Edit the reviewed configuration in web/data/resources.json. Add a library with its unique lowercase slug, display name, regional code, optional city aliases and optional directory URL. Add an offer for that slug with a stable service key, name, topic, access, rule and one or more official HTTPS sources. Reuse service keys for comparable services. Use an optional positive integer limit with unit tickets or borrows for monthly allowances. Omit it when the source is unclear. Add new access labels to web/model.mjs. In web/perks.mjs, list each service key in exactly one activity and keep the five questions tied to specific library and service pairs. Check each answer against the guide and verify the access code. The tests reject missing offers, duplicate routes and stale quiz conditions. Update tests/model.test.mjs and tests/browser_smoke.py for any new totals or quiz paths.

For each manual review, check the source at the service level, compare it to current borrowing rules and retain any conflicting evidence. Check links, update the review date and counts in the data, manifest, page and documentation, then publish as a new commit to preserve prior editions. There is no automated refresh. This directory requires human review of licence conditions and sources.

Run locally with Python 3.12+ and Node 24+.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000/. For browser checks run the following or set CHROMIUM_PATH to point to an installed Chromium binary instead of installing it.

```sh
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
```

Pull requests test the offline build. Successful main builds publish with GitHub Pages. Catalogue changes follow the [CoolCode tool lifecycle](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md).
