# Dotscape Home Tab

A new tab page for Obsidian with a small, animated dot art scene around your logo, search bar, recent files and bookmarks.

![A new tab with the winter cabin scene](docs/new-tab.png)

There are 30 scenes. Four of them, in the spirit of adventure and role-playing games, have their own spring, summer, autumn and winter versions. By default each new tab picks one that suits the season and the time of day, and a few dramatic ones (a snowstorm, a thunderstorm, fireworks) turn up as rare surprises.

![Nine of the scenes](docs/scenes.png)

![Four scenes in spring, summer, autumn and winter](docs/seasons.png)

## What it does

- **Scenes that stay out of the way.** The art gathers at the top and bottom of the tab and fades out around the title, search bar and lists. Dots move away from the pointer, and clicking a scene does something in it.
- **Fits the pane.** In wide panes the scene sits behind the page. In narrow panes and on phones it sits above the search bar, with the logo and title hidden. Both are settings. When a phone or tablet is too short for both, the lists spread out and tighten up so the scene still shows.
- **Choose how scenes appear.** By season and time, by one of the two, at random, or always the same one. Any scene can be switched off, and surprises can be more or less frequent. Click the scene name in the corner of a tab for the next scene that suits the season, or right-click it for the full list.
- **Dots or ASCII** characters.
- **Periodic notes**: links to today's, this week's, this month's, this quarter's and this year's note, from [Periodic Notes](https://github.com/liamcain/obsidian-periodic-notes) or the core Daily notes plugin. The first day of the week follows the [Calendar](https://github.com/liamcain/obsidian-calendar-plugin) plugin, or can be set. Weeks that start on Monday are numbered as in ISO 8601.
- **Search, recent files and bookmarks** from Harbor Tab, with [Omnisearch](https://github.com/scambier/obsidian-omnisearch) as an option. Bookmark groups show as folders that open in place, and stay open or closed from tab to tab. Files show the icons you gave them in [Iconize](https://github.com/FlorianWoelki/obsidian-iconize).

It needs Obsidian 1.13 or later, and works on desktop and mobile.

## Install with BRAT

1. Install [BRAT](https://github.com/TfTHacker/obsidian42-brat) from Obsidian's community plugins and enable it.
2. In BRAT's settings, choose **Add beta plugin** and enter `Tigertenzin/dotscape-home-tab`.
3. Pick the latest version and add it.

If you use Harbor Tab, Dotscape copies its settings the first time it runs. Turn Harbor Tab off afterwards so the two don't both replace new tabs.

## Build

    npm ci
    npm run build

Then copy `main.js`, `manifest.json` and `styles.css` to `.obsidian/plugins/dotscape/` in your vault.

To release, set the new version in `manifest.json` and `package.json`, commit, and push a tag with the same number (such as `0.5.2`). GitHub builds the plugin and attaches the files.

To add a scene, write it in `src/art/scenes/` and list it in `src/art/scenes.ts`. A scene paints its still scenery once and returns a function that draws what moves.

## Credits

Dotscape Home Tab is built on [Harbor Tab](https://github.com/Moyf/harbor-tab) 1.14.2 by Moy, which continues [Home tab](https://github.com/olrenso/obsidian-home-tab) by Renso. The page, search and most settings come from them; the scenes and layout around them are new. Released under the MIT License, like both of them (see [LICENSE](LICENSE)).
