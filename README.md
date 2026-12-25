# 静看 · Quiet View

[English](README_EN.md) · [安装脚本](https://github.com/NTR030/Quiet-View/releases/latest/download/quiet-view.user.js) · [离线安装包](https://github.com/NTR030/Quiet-View/releases/latest) · [更新记录](CHANGELOG.md)

静看是一份桌面浏览器油猴脚本，适用于哔哩哔哩、斗鱼、虎牙和抖音网页版。默认启用**深度净化**，保留普通弹幕、聊天、输入框和播放控制，减少平台推广、充值入口和礼物动画对观看的干扰。

## 安装与升级

1. 安装并启用 [Tampermonkey](https://www.tampermonkey.net/index.php?locale=zh)。
2. 打开 [quiet-view.user.js](https://github.com/NTR030/Quiet-View/releases/latest/download/quiet-view.user.js)，在油猴中确认安装或更新。若浏览器直接下载了文件，可从 [Releases](https://github.com/NTR030/Quiet-View/releases/latest) 下载 ZIP，解压后打开其中的 `quiet-view-install.html`，按提示复制源码。
3. 刷新已打开的网页，按 **Alt + Shift + V** 打开设置。macOS 使用 **⌥ + ⇧ + V**。

**从 v2.1.1 或更早的本地版升级**时，请先手动更新原脚本一次，避免重复启用。之后油猴可按你的更新设置检查 GitHub 正式版。

## 按观看习惯调整

| 想要的效果 | 操作 |
| --- | --- |
| 保留普通聊天与弹幕，过滤礼物、进场提示和装饰 | 保持默认的「深度净化」 |
| 保留更多站点功能，或收起聊天和普通弹幕 | 分别选择「标准净化」或「沉浸观看」 |
| 恢复投稿、创作中心等入口 | 在「聊天、弹幕与页面布局」关闭「精简附加按钮」 |
| 隐藏遗漏的按钮 | 按 **Alt + Shift + X**，预览后选择隐藏范围。可从油猴菜单撤销点选 |
| 临时查看原页面 | 在油猴菜单选择「暂停 / 恢复本站」 |

设置可按平台和页面类型分别保存。不同站点可用的开关有所区别。

## 使用范围与隐私

- 脚本在本地处理网页元素，不加载第三方运行库，不上传观看记录或聊天内容。偏好和点选规则保存在脚本管理器中。
- 抖音深度模式可联动播放器的送礼信息、快捷键送礼和礼物特效设置。平台可能记住这些选项。如需还原，先关闭联动，再在播放器里恢复选项。虎牙只尝试点击可识别的免费跳过按钮。
- 脚本可隐藏已识别的送礼入口并阻止部分点击，无法代替账户支付限制。主播画面中的推广、口播、视频流广告、部分共用画布特效和声音仍可能出现。
- 网站改版可能导致漏拦或误隐藏。提交 [问题反馈](https://github.com/NTR030/Quiet-View/issues) 时，请附上平台、页面类型、脚本版本和复现步骤。截图请遮挡账号与聊天隐私。

[本地打包与自动发布](PUBLISH.md)
