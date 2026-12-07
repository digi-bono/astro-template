<!-- template:start -->

# astro-template

Claude Code で Web サイトを作るための、Astro と Cloudflare Workers のテンプレートです。

- Claude Code の規則（`CLAUDE.md`）と、規則を守らせる仕組み（フック・コミット前の検査・CI）が入っています。
- サイトを作る手順（`docs/process.md`）が入っています。Claude はこの手順を読み、フェーズごとに進めます。
- 全ページのアクセシビリティを、axe で自動で検査します。

このリポジトリは、GitHub の「Use this template」で新しいリポジトリを作って使います。フォークはしません。
フォークすると、このリポジトリとのつながりと履歴が付いてくるためです。

この節（「テンプレートとして使う」まで）は、`pnpm template:init` を実行すると消えます。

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
15. GitHub で main の ruleset を作る（下の「GitHub の設定」）。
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
| PR（GitHub Actions） | 置き換え漏れ、型・lint・整形、ビルド、全ページのアクセシビリティ（axe）、docs-guard |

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

公開リポジトリでは、無料のプランでも ruleset（ブランチ保護）を使えます。
Settings → Rules → Rulesets →「New branch ruleset」で、次のとおりに作ります。

| 項目                                  | 値                                  |
| ------------------------------------- | ----------------------------------- |
| Ruleset name                          | `main`                              |
| Enforcement status                    | Active                              |
| Target branches                       | Include default branch              |
| Restrict deletions                    | ON                                  |
| Require a pull request before merging | ON（Required approvals は 0）       |
| Require status checks to pass         | ON。`check` と `docs-guard` を足す  |
| Block force pushes                    | ON                                  |

`check` と `docs-guard` は、最初の PR で CI が1回動いた後に、選べるようになります。

あわせて、次も確かめます。

- Settings → Actions → General →「Fork pull request workflows from outside collaborators」が「Require approval for first-time contributors」以上になっている。
- 自分のアカウントの Settings → Emails →「Block command line pushes that expose my email」が ON になっている。
