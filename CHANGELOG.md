# 更新记录 · Changelog

## v2.2.0

- 合并同一批次内重复的节点扫描，减少高频聊天更新时的重复处理。B 站按元素复用实时样式对象，仍会读取当前样式。
- 单独切换布局时沿用已有聊天过滤器。点选预览每帧最多更新一次，站内切换页面时自动退出点选。
- 后台标签页暂停定时检查，回到前台后核对页面和过滤状态。切到后台时中止抖音播放器设置操作。
- 保留深度净化默认值、已有设置与普通聊天。新增 GitHub 正式版更新地址、离线安装页与校验文件。

This release reduces repeated DOM scans, reuses chat observers for layout changes, and pauses periodic checks in background tabs. Existing settings and the default chat behavior are preserved. Stable builds now include a self-contained installation guide and SHA-256 checksums.
