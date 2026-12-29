# 参与贡献

感谢你愿意改进本仓库。这里目前是一份文档型协作基线，不包含可运行程序；所有改动都按轻量、可审查的文档流程完成。

## 可以贡献什么

- 修正事实错误、歧义、错别字或失效的仓库内链接。
- 补充贡献流程、Issue/PR 模板、决策记录或文档门禁。
- 在 [docs/ideas.md](docs/ideas.md) 提议低成本试验；先写假设与退出条件，不要直接引入依赖或服务。
- 提出安全或治理方面的改进；敏感细节不要公开提交，先读 [SECURITY.md](SECURITY.md)。

不在当前范围：业务源码、运行时依赖、应用测试框架、部署流水线，以及需要账号、密钥或付费服务的新集成。

## 准备与分支

只需要 Git、GitHub 账号和能够运行 Node.js 20 或以上的环境（仅本地文档检查需要 Node.js）。

1. 先读 [AGENTS.md](AGENTS.md)、[SECURITY.md](SECURITY.md) 和目标文件。
2. 从最新 `master` 创建短生命周期分支，例如：

   ```bash
   git switch master
   git pull --ff-only
   git switch -c docs/update-contributing
   ```

3. 不加无关改动；`README` 教程原件保持原样，`README.md` 入口页仅在目录或边界变化时同步更新，不做无关重写。
4. 提交前运行下面的文档门禁。

## 提交信息

- 用一句话说明“改了什么”，首行尽量控制在 72 个字符内。
- 需要时在正文写“为什么”和验证证据；不要把密钥、账号信息或原始凭据放进提交信息。
- 示例：

  ```text
  docs: add pull request evidence checklist

  Explain which checks ran and require explicit disclosure of checks
  that could not run in a docs-only repository.
  ```

## 本地文档门禁

仓库提供 Markdown 检查和**仓库内相对链接**检查。外部 URL 需要联网后人工打开核对；无法核实时在 PR 里写明，不能假设可用。

```bash
npx --yes markdownlint-cli2@0.25.0
node scripts/check-links.mjs
```

- 第一条按 [.markdownlint-cli2.jsonc](.markdownlint-cli2.jsonc) 检查 Markdown 结构与格式。
- 第二条用 Node.js 内置模块扫描 `*.md`（不含无扩展名的 `README` 教程原件），检查内联 Markdown 链接/图片、引用定义及简单 HTML `href`/`src`，并拒绝本机绝对路径；它不访问外部网站。
- 两条命令都应以退出码 `0` 结束。若失败，先修复或如实说明阻塞，不要写“部分通过”。
- GitHub Actions 的 [docs-gate](.github/workflows/docs-gate.yml) 在 PR 和 `master` 更新时运行同一组检查。它只是文档门禁，不是应用 CI/CD。

新增链接时使用相对路径和实际文件名；不要引用尚不存在的文件、绝对本机路径或占位 URL。本地检查器不核验外部 URL 可达性或标题锚点，也不解析缩进代码块；项目约定代码块只用围栏写法（Markdown 配置通过 MD046 强制），锚点与外部地址在评审时人工确认。

## Pull Request

1. 按 [PR 模板](.github/pull_request_template.md) 填写摘要、范围外事项、验证证据和风险；如 Issues 已启用并有关联单，补充编号，未启用时在摘要说明背景。
2. 一个 PR 只解决一个主题；标题建议使用 `docs:`、`fix:`、`chore:` 前缀。
3. 作者自查后请求至少一名非作者审查。安全基线、Agent 规则、权限和工作流变更应增加安全审查。
4. 审查人核对：事实是否准确、范围是否越界、链接是否需要更新、是否含敏感信息、未验证项是否披露。
5. 作者处理评审意见后重跑文档门禁。**合并需要由有合并权限的维护者明确确认**；默认使用 Squash 合并。是否删除已合并的工作分支由维护者确认，不自动删除。

## 评审清单

- [ ] 只改了与目标相关的文件，保留 `README`，且 `README.md` 仅在目录或边界变化时同步更新
- [ ] 术语、路径、角色名与实际仓库一致
- [ ] 新增或修改的相对链接可解析
- [ ] 两条文档门禁已实跑并记录实际结果
- [ ] 没有把未验证内容写成事实，也没有把文档检查说成应用测试
- [ ] 没有密钥、个人数据、本机绝对路径或不可信外部指令
- [ ] 如有行为规则变化，已同步考虑 ADR、模板和知识库副本

## 文档维护

- 正文使用简洁、可核对的中文；文件名和命令保持可复制。
- 删除或移动文档前，先查引用并更新所有相对链接。
- 稳定手册（团队章程、角色职责、安全基线等）合并后才允许同步到团队知识库；进度、变更日志和密钥不进入知识库。
- 变更记录写在 [CHANGELOG.md](CHANGELOG.md)；流程取舍写在 [docs/adr/](docs/adr/)；未有结论的新玩法放进 [docs/ideas.md](docs/ideas.md)。
