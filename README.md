# Lara Studio plugins

E-ink plugins that [Lara Studio](https://simondoescode.github.io/lara-studio/) shows in its plugin gallery. They are Blade recipes for [LaraPaper](https://github.com/usetrmnl/larapaper).

| | Plugin | |
| --- | --- | --- |
| <img src="plugins/family-calendar/thumbnail.png" alt="Family Calendar on an e-ink display" width="280"> | **Family Calendar**<br>Today's events, an hourly forecast and what is coming up. | [Open in Lara Studio](https://simondoescode.github.io/lara-studio/?repo=simondoescode/lara-studio-plugins/plugins/family-calendar) · [Setup](#family-calendar) |
| <img src="plugins/google-photos/thumbnail.png" alt="A mountain photograph on an e-ink display" width="280"> | **Google Photos**<br>A photo from a shared album, toned and dithered. | [Open in Lara Studio](https://simondoescode.github.io/lara-studio/?repo=simondoescode/lara-studio-plugins/plugins/google-photos) · [Setup](#google-photos) |
| <img src="plugins/home-assistant/thumbnail.png" alt="Home Assistant readings on an e-ink display" width="280"> | **Home Assistant**<br>The sensor readings you choose, in a grid. | [Open in Lara Studio](https://simondoescode.github.io/lara-studio/?repo=simondoescode/lara-studio-plugins/plugins/home-assistant) · [Setup](#home-assistant) |
| <img src="plugins/daily-brief/thumbnail.png" alt="A daily agenda on an e-ink display" width="280"> | **Daily Brief**<br>A daily agenda with a summary. An example to learn from. | [Open in Lara Studio](https://simondoescode.github.io/lara-studio/?repo=simondoescode/lara-studio-plugins/plugins/daily-brief) · [About](#examples-to-learn-from) |
| <img src="plugins/energy-dashboard/thumbnail.png" alt="An energy use chart on an e-ink display" width="280"> | **Energy Dashboard**<br>A week of energy use as a bar chart. An example to learn from. | [Open in Lara Studio](https://simondoescode.github.io/lara-studio/?repo=simondoescode/lara-studio-plugins/plugins/energy-dashboard) · [About](#examples-to-learn-from) |

## Add your plugin

Each plugin is one folder:

```text
plugins/my-plugin/
├── full.blade.php      the template (required)
├── settings.yml        name, data strategy, custom fields and description (required)
├── icon.svg            or icon.png, .webp, .jpg, square, up to 100 KB (required)
├── thumbnail.png       or .webp, .jpg, 800 × 480, up to 500 KB (required)
├── fixtures/*.json     sample data for the preview, at least one (required)
├── half_horizontal.blade.php, half_vertical.blade.php, quadrant.blade.php, shared.blade.php
└── transform.js        or .php, .py, .rb
```

The easiest way to make one is in Lara Studio:

1. Build the plugin, then choose **Icon and details** in its **⋯** menu. Pick or upload an icon, write a description, choose a category and take a thumbnail from the preview.
2. Choose **Export ZIP** and unpack it into `plugins/<your-plugin>/`.
3. Open a pull request. A check lists anything that is missing.

The gallery updates a few minutes after the pull request is merged. You do not need to edit `index.json` or `catalog.yaml`: they are generated.

The description, category and author come from an `author_bio` field in `settings.yml`, the convention LaraPaper and TRMNL recipes already use:

```yaml
name: My Plugin
strategy: static
custom_fields:
  - keyname: author_bio
    name: About This Plugin
    field_type: author_bio
    description: What it shows, in up to 200 characters.
    category: calendar,life # one or two
    github_url: https://github.com/your-name
```

Use made-up sample data, and never commit tokens, private calendar addresses or album links. To run the checks yourself: `npm ci && npm run check`.

## Use the plugins in LaraPaper

In Lara Studio, open a plugin and choose **Export** to download a ZIP that LaraPaper can import.

`catalog.yaml` lists the same plugins in LaraPaper's catalogue format, including their icons. LaraPaper reads one catalogue at a time, so to browse this one, set `CATALOG_URL` on your server:

```text
CATALOG_URL=https://raw.githubusercontent.com/simondoescode/lara-studio-plugins/main/catalog.yaml
```

This replaces the community catalogue until you remove the setting. LaraPaper shows a plugin's icon only when it is installed from a catalogue; a plugin imported from a ZIP gets the standard puzzle piece.

## Examples to learn from

Daily Brief and Energy Dashboard use made-up sample data and need no setup or accounts. Daily Brief shows shared styles, arrays, empty states and a layout that adapts to its size. Energy Dashboard shows nested metrics, a bar chart and missing data.

## Setup

### Family Calendar

| Layout | Calendar content |
| --- | --- |
| Full | Today's events, hourly forecast and upcoming events. |
| Half vertical | Today's events above the hourly forecast. |
| Half horizontal | Today's events beside the hourly forecast. |
| Quadrant | Up to two of today's events, a count of additional events and the hourly forecast. |

- **New recipe.** Import the exported ZIP into LaraPaper and enter your Google Calendar **Secret address in iCal format** in **Google Calendar iCal URL**. [Find the address in Google Calendar](https://support.google.com/calendar/answer/37648?hl=en)
- **Existing recipe.** Use **Blade** markup with the template in **Full** and leave the other layout tabs empty. Set **Data Strategy** to **Polling** with **GET**. In **Polling URL**, use your secret calendar URL on the first line and the Open-Meteo URL from `settings.yml` on the second. Turn on **Remove bleed margin** and leave **Dark Mode** off.

The **Busy Week** and **Empty Week** samples use synthetic calendar and weather data. `IDX_0.ical` holds the calendar events and `IDX_1.hourly` the forecast. The preview clock is fixed to 27 November 2026 so the same events stay visible; LaraPaper uses the live date.

### Google Photos

1. Set `TRANSFORM_PROVIDER=local` on LaraPaper so it can run the JavaScript transform.
2. Import the exported ZIP and enter your shared album link in **Google Photos album URL**.
3. Select **Run transform now**. The transform chooses a photo and stores its address as `photo_url`.

Sample photo by Ansel Adams, public domain. [U.S. Geological Survey](https://www.usgs.gov/media/images/ansel-adams-photo-snake-river-and-teton-range)

### Home Assistant

1. Set `TRANSFORM_PROVIDER=local` on LaraPaper so it can run the JavaScript transform, then import the exported ZIP.
2. Enter a Home Assistant URL that LaraPaper can reach. Use the LAN address and port when both run in separate containers on one machine.
3. In Home Assistant, open your profile's **Security** tab, create a **Long-Lived Access Token** and paste it into the access token field.
4. In Home Assistant, open **Developer tools → States** to find the entity IDs. Enter one per line in display order. To change a name, use `sensor.example_temperature | Living room`.
5. Select **Run transform now** and check the preview.

The transform fetches the state list in one request and returns only the readings you chose. Missing or unavailable entities appear as **Unavailable**. The template shows up to 20 readings on a full screen, 12 in either half and 8 in a quadrant, and counts the rest. For HTTP 401 or 403, check the token and its account. For a timeout, check that the LAN address is reachable from the LaraPaper container. [Home Assistant authentication](https://www.home-assistant.io/docs/authentication/)

Keep credentials in your live LaraPaper recipe. The files here use sample values.

## Licence

GPL-3.0, like Lara Studio. The icons use drawings from [Lucide](https://lucide.dev), under the [ISC licence](LICENSES/Lucide-ISC.txt). This project is not affiliated with LaraPaper, TRMNL, Google or Home Assistant.
