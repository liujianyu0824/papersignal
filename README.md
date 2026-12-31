# papersignal
搜广推论文周报工作台

[在线阅读](https://liujianyu0824.github.io/papersignal/) · [研究专题](https://liujianyu0824.github.io/papersignal/#topics) · [本期摘要 JSON](https://liujianyu0824.github.io/papersignal/latest.json) · [运行记录](https://github.com/liujianyu0824/papersignal/actions/workflows/weekly.yml)

## 阅读与更新

首期回顾 2026 年下半年的工业界搜广推论文，按生产应用、对照实验与复现价值选稿。常规周报每周一北京时间 09:00 由本地 Codex 开始制作，精选 5–10 篇，重点关注广告、Agentic 推荐和生成式搜广推。原文、图号和代码状态见各篇精读。不同实验的收益不可直接横向排名。

本地完成检索、精读、配图与构建，推送 main 后 GitHub Actions 复核构建一致性，仅发布首页、摘要和引用的图片。生成需要本地设备在线。已发布内容由 GitHub Pages 托管。在线阅读记录只存在当前浏览器。

## 维护

运行 `node app/build.mjs --pages --public-only` 可在 pages 目录复核公开版。Actions 中的 PaperSignal Pages 支持在 main 手动重发最新已提交版本。部署后自动核对首页、摘要和本期配图。cloud 目录中旧版生成脚本不再调度。
