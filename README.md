# papersignal
搜广推论文周报工作台

[在线阅读](https://liujianyu0824.github.io/papersignal/) · [研究专题](https://liujianyu0824.github.io/papersignal/#topics) · [本期摘要 JSON](https://liujianyu0824.github.io/papersignal/latest.json) · [运行记录](https://github.com/liujianyu0824/papersignal/actions/workflows/weekly.yml)

## 云端周报

每周一北京时间 09:00 由 GitHub Actions 启动。11:37 安排一次补跑，前一轮仍在运行时排队。本周已有新刊时复核首页、摘要和图片，缺失时重新部署。GitHub 调度可能延迟，生成和核验也需要时间。

工作流检索 arXiv 的 cs.IR、cs.LG、cs.AI 和 cs.CL，优先广告、Agentic 推荐与生成式搜广推。根据标题筛选、作者机构匹配和论文编号去重，必要时从近半年 cs.IR 补录。云端运行 Qwen3-4B-Instruct-2507，读取摘要、方法和实验摘录，依据图注选取方法图，优先用 HTML 原图，必要时尝试裁剪 PDF。每期目标 6 篇。通过检查的论文不足 5 篇时停止发布，保留上一期。暂未覆盖的机构、没有匹配图注的论文和旧编号的修订可能漏选。自动解读、配图边界、代码归属与实验数字请对照原文复核。

## 维护与重跑

在 Actions → PaperSignal weekly → Run workflow 选择 main。redeploy 仅重新构建和发布，preview 试写一篇样例且不提交，publish 补做本周一的周报。发布失败时先查运行记录，再按需重跑。没有新刊时不会用旧刊日期冒充本期。

源数据位于 app/issues 和 figures，专题定义在 app/topics.json。修改后运行 `node app/build.mjs --pages` 验证，推送 main 触发部署。线上仅部署 pages 目录。执行 `node app/build.mjs` 可在本地生成内嵌图片的 offline.html 和历期 Markdown。GitHub Pages 发布源应保持 GitHub Actions。工作流依赖 GitHub 自带的临时权限，无需配置个人访问令牌或模型 API 密钥。
