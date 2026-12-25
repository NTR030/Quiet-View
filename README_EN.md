# Quiet View · 静看

[简体中文](README.md) · [Install](https://github.com/NTR030/Quiet-View/releases/latest/download/quiet-view.user.js) · [Offline package](https://github.com/NTR030/Quiet-View/releases/latest) · [Changelog](CHANGELOG.md)

A desktop Tampermonkey userscript for Bilibili, Douyu, Huya and Douyin. Deep mode keeps ordinary chat, scrolling comments, message inputs and playback controls visible while filtering promotional banners, gift messages, animations and purchase prompts. The settings panel is in Chinese.

## Install or upgrade

1. Enable [Tampermonkey](https://www.tampermonkey.net/).
2. Open [quiet-view.user.js](https://github.com/NTR030/Quiet-View/releases/latest/download/quiet-view.user.js) and confirm the installation or update. If the browser saves the file, open the ZIP from [Releases](https://github.com/NTR030/Quiet-View/releases/latest), extract it and copy the script from the included HTML guide into Tampermonkey.
3. Reload your tabs. Press **Alt + Shift + V** (**⌥ + ⇧ + V** on macOS) or use the Tampermonkey menu to open settings.

If you installed a local build through v2.1.1, update the existing script manually once. Subsequent checks for stable GitHub releases follow your script manager's update settings.

## Controls

- **深度净化** is the default. Choose **标准净化** for fewer filters or **沉浸观看** to hide chat and scrolling comments as well.
- Turn off **精简附加按钮** to restore publishing shortcuts and other secondary buttons.
- Use **Alt + Shift + X** to preview and hide a specific element. The menu includes undo and **暂停 / 恢复本站** to pause or resume filtering. Options can vary by platform and page type.

## Privacy and limits

Filtering runs locally with no external runtime libraries. The script stores preferences in your script manager and does not upload viewing history or messages. Douyin may remember its own gift settings. To restore them, disable the integration first, then adjust the player. On Huya the script only tries recognized free skip buttons.

The filters cannot enforce payment restrictions. In-stream promotions, embedded graphics, shared canvas effects and some audio may remain. If the site changes, [report an issue](https://github.com/NTR030/Quiet-View/issues) with the page type and script version. Redact account information and private messages in screenshots.
