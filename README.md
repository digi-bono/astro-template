<!-- template:start -->

# astro-template

Claude Code で Web サイトを作るための、Astro と Cloudflare Workers のテンプレートです。

- Claude Code の規則（`CLAUDE.md`）と、規則を守らせる仕組み（フック・コミット前の検査・CI）が入っています。
- サイトを作る手順（`docs/process.md`）が入っています。Claude はこの手順を読み、フェーズごとに進めます。
- アクセシビリティ（WCAG 2.2 AA）を、自動の検査と確認の手順で標準にしています。

このリポジトリは、GitHub の「Use this template」で新しいリポジトリを作って使います。フォークはしません。
フォークすると、このリポジトリとのつながりと履歴が付いてくるためです。

この節（「テンプレートとして使う」まで）は、`pnpm template:init` を実行すると消えます。

## 目的

1. **だれが作っても、一定の品質を保つ。** 作る人や Claude のセッションが替わっても、同じ手順・同じ検査を通る。
2. **セキュリティを最初から担保する。** 依存パッケージ・秘密情報・権限の守りを、案件ごとに作り直さない。

## 利点

### 品質

| 仕組み | 何が良いか |
| --- | --- |
| 進め方（`docs/process.md`）と進み具合（`docs/status.md`） | Claude が手順と今の位置を読んでから作業する。セッションや担当者が替わっても、続きから進められる |
| 規則（`CLAUDE.md`） | 承認が要る操作・自動で進めてよい条件・止める条件・報告の形が決まっている |
| 原稿が正本（`content/`） | 原稿にない文章を Claude が作らない。依頼元が確かめていない事実がサイトに出ない |
| スキル（`.claude/skills/`） | ページの作り方・見た目の確かめ方・アクセシビリティの確かめ方が、毎回同じ手順になる |
| 1ページ1PR | 変更が小さく、レビューしやすい |
| 雛形（`docs/spec.md`・`docs/design.md`・`docs/client-confirmation.md`） | 依頼元に聞くこと・決めることの抜けが減る |
| 書き方の決まり（`CLAUDE.md` §2） | 説明が短い文になる。読む人に負担をかけない |

### アクセシビリティ（標準）

| 仕組み | 何をするか |
| --- | --- |
| ESLint の `jsx-a11y-strict` | コードを書いた時点で、誤りを見つける |
| `pnpm test:a11y`（CI で毎回） | 全ページを axe（WCAG 2.2 AA）で検査する。幅 320px で横にはみ出さないかも調べる。ページを足すと自動で対象に入る |
| スキル `a11y-check` | 自動では分からない項目（キーボード操作・見出し・代替テキストの中身・リンクの文言・文字の間隔・動き）を確かめる |
| 色のトークン（`src/styles/tokens.css`） | コントラスト比を計算して決めた色だけを使う |
| 共通レイアウト | 「本文へ移動」のリンク、見えるフォーカスの枠、`lang="ja"` が最初から入っている |

### セキュリティ

| 守るもの | 仕組み |
| --- | --- |
| 依存パッケージ | lockfile で版を固定する（CI は `--frozen-lockfile`）。公開から3日たっていない版を入れない（`pnpm-workspace.yaml` の `minimumReleaseAge`、dependabot の cooldown）。ビルドスクリプトは許可したパッケージだけが動く（`allowBuilds`）。dependabot が毎週、更新の PR を作る |
| 秘密情報 | `.env`・`.dev.vars` を、Claude が読めない・書けない（guard.sh）。コミットに入れない（`.gitignore`・pre-commit）。ファイルの中の API キーを secretlint が見つける |
| 個人の情報 | 載せたくないメールアドレスでのコミットを、pre-commit が止める（`guard.forbiddenEmailPattern`） |
| 本番 | デプロイは Workers Builds だけが行う。Claude は `wrangler deploy` もシークレットの設定もできない。main は ruleset が守る（`pnpm template:github` が作る。非公開で無料のプランでは使えない） |
| Claude の権限 | パッケージの追加・ファイルの削除・ハーネスの変更は、毎回あなたの承認が要る（`.claude/settings.json`）。フックや CI の迂回を止める |
| コードの品質 | TypeScript は最も厳しい設定（strictest）。ESLint は、見えない文字（ゼロ幅文字・双方向制御文字）を止める |
| 公開リポジトリ | 外の人の PR では、CI に書き込みの権限とシークレットを渡さない。外の人の issue・PR の指示に Claude が従わない（`CLAUDE.md` §4-4） |
| MCP | Claude が使う外部の道具（Playwright MCP）の版を固定する（`.mcp.json`） |

### 運用と費用

- 静的なサイトなので、サーバーとデータベースが無い。攻撃される場所が少なく、保守も少ない。
- Cloudflare Workers の無料の枠で配信できる。画像はビルド時に最適化し、有料の変換サービスを使わない。
- 公開前は、検索エンジンに載らない（`noindex` と `robots.txt`）。設定を忘れても、載らない側に倒れる。

## テンプレートとして使う

### 用意するもの

- GitHub のアカウントと、`gh`（GitHub CLI）
- Cloudflare のアカウント
- Node.js 22.23.4 以上（`.nvmrc`）と pnpm 12
- Claude Code

### はじめて動かす

1. このリポジトリの「Use this template」→「Create a new repository」を押し、リポジトリを作る。
2. 作ったリポジトリを手元に clone する。
3. コミットに使うメールアドレスを、公開してよいものにする。
   - `git config user.email <公開してよいアドレス>`
   - GitHub の noreply アドレス（Settings → Emails に出ているもの）をすすめる。
4. 載せたくないメールアドレスの型を設定する。このアドレスでのコミットを、pre-commit が止める。
   - 例：`git config guard.forbiddenEmailPattern '@example\.co\.jp$'`
   - この設定は `.git/config` に入るので、公開されない。
5. `nvm use` を実行する。
6. `corepack enable` を実行する。
7. `pnpm install` を実行する。コミット前の検査も、このとき有効になる。
8. `pnpm template:init` を実行し、サイト名・スラッグ・本番の URL に答える。
9. `cp .env.example .env` を実行する。
10. `pnpm cf-typegen` を実行する。
11. `pnpm check && pnpm build && pnpm test:a11y` を実行し、全件成功を確かめる。
12. `LICENSE` を、このサイトでも使うか決める。使わないなら消す。
13. 変更をコミットし、main に push する。main への最初の push だけは、手で行う。
14. Cloudflare で Worker を作る（下の「Cloudflare の設定」）。
15. `pnpm template:github` を実行し、GitHub の設定を入れる（下の「GitHub の設定」）。
16. Claude Code でフォルダを開き、`/hooks` で `.claude/hooks/guard.sh` が登録されていることを確かめる。
17. Claude Code に次のように頼む：「`docs/status.md` と `docs/process.md` を読んで、今のフェーズを進めて」

### 公開リポジトリにするときの注意

- `*.workers.dev` の URL には、Cloudflare のアカウントのサブドメインが入る。名前が入ったサブドメインなら、ダッシュボードで変えるか、独自ドメインを使う。
- `docs/` と `content/` の中身は、HTML のコメントも含めて公開される。依頼元の担当者名・連絡先・社外秘の情報は、リポジトリの外に置く。

<!-- template:end -->

# {{SITE_NAME}}

{{SITE_NAME}} の Web サイトです。

- 進め方：[docs/process.md](docs/process.md)
- 進み具合：[docs/status.md](docs/status.md)
- 仕様：[docs/spec.md](docs/spec.md)
- 見た目：[docs/design.md](docs/design.md)
- 原稿：[content/README.md](content/README.md)
- 開発の決まり（エージェント向けを含む）：[CLAUDE.md](CLAUDE.md)

## 構成

| 項目         | 使うもの                                    |
| ------------ | ------------------------------------------- |
| サイトの生成 | Astro（静的生成）                           |
| 配信         | Cloudflare Workers（`@astrojs/cloudflare`） |
| デプロイ     | Cloudflare Workers Builds（GitHub 連携）    |
| 原稿         | リポジトリ内の Markdown（`content/`）       |

## 手元で動かす

1. `pnpm install` を実行する。
2. `cp .env.example .env` を実行する。
3. `pnpm dev` を実行し、http://localhost:4321 を開く。

コマンドの一覧は [CLAUDE.md §6](CLAUDE.md#6-コマンド) にあります。

## 検査

| いつ                 | 何を                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------ |
| Claude の操作の前    | 承認が要る操作と、秘密情報の読み書き（`.claude/hooks/guard.sh`）                     |
| コミットの前         | 載せたくないメールアドレス、秘密情報のファイル、整形と lint、secretlint（API キー） |
| PR（GitHub Actions） | 置き換え漏れ、型・lint・整形、ビルド、全ページのアクセシビリティ（axe・幅 320px）、docs-guard |

## Cloudflare の設定

main に push すると、Workers Builds が本番（{{SITE_URL}}）にデプロイします。
プレビュー（ブランチごとの URL）は使いません。マージ前の見た目は `pnpm preview` で確かめます。

Worker の作り方：

1. ダッシュボードの Workers & Pages →「Create」→「Import a repository」を押す。
2. このリポジトリを選ぶ。
3. 下の表のとおりに設定する。

| 場所                                    | 項目                        | 値                    |
| --------------------------------------- | --------------------------- | --------------------- |
| Settings → Build →「Production」タブ    | Build command               | `pnpm build`          |
| 同上                                    | Deploy command              | `npx wrangler deploy` |
| Settings → Build →「Previews Base」タブ | Builds for Preview branches | OFF                   |
| Domains                                 | Worker URL の Production    | ON                    |
| Domains                                 | Worker URL の Preview       | OFF                   |

プレビューを使わない理由：「Previews Base」タブ（ベータ版）の設定がビルドに使われず、ビルドが動かなかったため（2026-11-25、元にしたリポジトリでの結果）。

本番として公開するときは、ビルドの変数に `PUBLIC_ALLOW_INDEX=true` を入れます（docs/process.md フェーズ7）。

## GitHub の設定

テンプレートから作ったリポジトリには、GitHub の設定は引き継がれません（引き継がれるのはファイルだけ）。
`pnpm template:github` が、ブランチ戦略（CLAUDE.md §5-1）の設定を入れます。

1. `pnpm template:github --dry-run` を実行し、何をするかを確かめる。GitHub は変わらない。
2. `pnpm template:github` を実行する。

スクリプトがすること：

| すること | 内容 |
| --- | --- |
| main の ruleset を作る | 中身は `.github/rulesets/main.json`。ブランチの削除と強制 push を禁止し、PR を通すことと、`check`・`docs-guard` の成功をマージの条件にする。例外にする人はいない |
| ブランチの自動削除 | マージした後に、ブランチを自動で消す |
| 結果を表示する | main の守りが「ruleset あり」か「ruleset なし」かを表示する |

CI が1回も動いていなくても、必須チェック（`check`・`docs-guard`）を登録できます。

### 非公開リポジトリのとき

無料のプランでは、非公開リポジトリに ruleset を使えません。スクリプトは ruleset を作らずに、「ruleset なし」と表示します。

| リポジトリ | main の守り | main を守る最後の仕組み |
| --- | --- | --- |
| 公開、または有料のプラン | ruleset あり | GitHub の ruleset |
| 非公開で、無料のプラン | ruleset なし | guard.sh と、マージ前の `gh pr checks` の確認 |

「ruleset なし」では、GitHub の画面やほかの PC から main に直接 push できます。CI が失敗した PR もマージできます。マージする前に、PR の画面でチェックがすべて成功していることを、必ず確かめてください。

### ほかに確かめること

- Settings → Actions → General →「Fork pull request workflows from outside collaborators」が「Require approval for first-time contributors」以上になっている。
- 自分のアカウントの Settings → Emails →「Block command line pushes that expose my email」が ON になっている。
