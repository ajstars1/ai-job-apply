<div align="center">

[English](https://github.com/ajstars1/ai-job-apply#readme) · [简体中文](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_zh-CN.md) · **日本語** · [한국어](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_ko.md) · [Español](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_es.md) · [Português (Brasil)](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_pt-BR.md) · [हिन्दी](https://github.com/ajstars1/ai-job-apply/blob/main/docs/readme/README_hi.md)

<img src="https://raw.githubusercontent.com/ajstars1/ai-job-apply/main/docs/images/vera.gif" alt="Vera" width="200" />

# ai-job-apply

### 寝ている間に、あなたの代わりに求人へ応募する AI。

**合う求人を見つける。求人ごとに履歴書を仕立てる。あなた自身のブラウザでフォームを入力して送信する。フォローアップする。朝起きればレポートが届いている。**

[![npm](https://img.shields.io/npm/v/ai-job-apply?style=flat-square&color=cb3837&label=npm)](https://www.npmjs.com/package/ai-job-apply)
[![MCP server](https://img.shields.io/badge/MCP-server-5c4ee5?style=flat-square)](https://github.com/ajstars1/ai-job-apply#use-it-from-your-agent)
[![Claude Code skills](https://img.shields.io/badge/Claude_Code-skills-d97757?style=flat-square)](https://github.com/ajstars1/ai-job-apply/tree/main/skills)
[![CI](https://img.shields.io/github/actions/workflow/status/ajstars1/ai-job-apply/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/ajstars1/ai-job-apply/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square)](https://github.com/ajstars1/ai-job-apply/blob/main/LICENSE)
[![Ranking and ATS checks: 0 LLM tokens](https://img.shields.io/badge/ranking_%2B_ATS-0_LLM_tokens-22c55e?style=flat-square)](https://github.com/ajstars1/ai-job-apply#fast-and-light-on-your-ai-credits)

[試す](https://github.com/ajstars1/ai-job-apply#try-it-on-your-resume-in-10-seconds) · [なぜ作ったか](https://github.com/ajstars1/ai-job-apply#why-another-job-tool) · [仕組み](https://github.com/ajstars1/ai-job-apply#how-it-works) · [速度とコスト](https://github.com/ajstars1/ai-job-apply#fast-and-light-on-your-ai-credits) · [エージェントから使う](https://github.com/ajstars1/ai-job-apply#use-it-from-your-agent) · [CLI](https://github.com/ajstars1/ai-job-apply#cli) · [よくある質問](https://github.com/ajstars1/ai-job-apply#faq)

<code>npx ai-job-apply ats my-resume.pdf --job &lt;posting-url&gt;</code>

<br />

<img src="https://raw.githubusercontent.com/ajstars1/ai-job-apply/main/docs/images/demo.svg" alt="ai-job-apply が ATS と同じように履歴書を読み取り、誇張された記述を拒否し、求人を適合度順に並べる様子" width="860" />

</div>

> [!IMPORTANT]
> **仕立てても、盛らない。** 応募はすべて求人ごとに書き直されますが、どの行もあなたの実際の経験に基づいています：チェッカーは、あなたの記録にない数字、肩書き、範囲を示す語（「solo」「led」）をブロックします。面接でもバックグラウンドチェックでもボロは出ません。

## 10 秒で自分の履歴書を試す

アカウントも API キーも設定も不要です：

```bash
npx ai-job-apply ats my-resume.pdf --job https://jobs.ashbyhq.com/company/job-id
```

応募者追跡システムから履歴書がどう読まれるか、そして求人のキーワードのうち何が不足しているかがわかります。`--job` には Greenhouse や Lever のリンク、または求人内容を記した `.txt` ファイルも指定できます。

## なぜまた求職ツールなのか？

応募すること自体が仕事になってしまいました。面接ひとつにたどり着くまでに何十件も応募が必要で、そのどれもが専用の履歴書と個別のフォームを求めます。こうして平日の夜も週末も消えていきます。

ai-job-apply はその作業を、夜のうちに代わりにこなします。同じ汎用の履歴書をあちこちにばらまくボットとは違い、**すべての応募が求人ごとに仕立てられ、それでいてすべての行が真実です。**

| | 自動応募ボット | AI 履歴書ライター | **ai-job-apply** |
|---|---|---|---|
| 合う求人を選ぶ | ✗ 数で勝負 | ✗ | ✓ 実際のキーワード適合度で順位付け、NG 条件を警告 |
| 求人ごとに最適化 | テンプレート | ✓ | ✓ 最も関連する事実を先頭に |
| スキルや数字を捏造しうる | よくある | よくある | **決してない：チェッカーがブロック** |
| 実際の PDF の ATS チェック | ✗ | ときどき | ✓ テキストレイヤー、連絡先、キーワードカバレッジ |
| 代わりに応募 | ✓ | ✗ | ✓ あなた自身のブラウザで、あなたが承認 |
| 返信とフォローアップの追跡 | ✗ | ✗ | ✓ 受信箱から、ルールベース |
| データの保存先 | 相手のサーバー | 相手のサーバー | あなたのマシン |

## 仕組み

```
your record ─► discover ─► fit ─► tailor ─► check ─► render + ATS ─► apply ─► track
(fact ledger)   ATS boards  BM25   agent    claims    Typst PDF      browser   inbox + follow-ups
```

1. **あなたの記録は事実台帳です。** YAML のプロフィールで、各箇条は `id` と `source`（「repo acme/dispatch」「Q1 ops report」「confirmed by me」）を持つ事実です。
2. **発見。** ウォッチしている企業の求人ボード（Ashby、Greenhouse、Lever）の公開求人 API を読み込み、職種名、リモートと勤務地、掲載からの日数、給与の下限で絞り込んだうえで、残った求人をあなたの記録がどれだけカバーしているかで順位付けします。「米国在住必須」「週 3 日出社」「セキュリティクリアランス必須」といった条件は、黙って応募されるのではなく警告されます。
3. **最適化。** エージェントは求人に合わせて並べ替え済みの履歴書（箇条ごとの BM25 関連度）を受け取り、言い回しを調整します。各箇条は引き続き根拠となる事実を引用します。
4. **チェック。** クレームチェッカーが数字、単位、範囲を示す語（「solo」「led」「architected」）、リンクを引用元の事実と照合します。事実には 14 ツールとあるのに「30 ツールのエージェントを構築」と書いても、レンダリングされません。絶対に。
5. **レンダリングして読み戻す。** Typst が PDF を組版し、その PDF のテキストレイヤーを ATS と同じ方法で読み取ります：氏名、メール、電話番号、セクション見出し、読み順、そして 3 つに分けたキーワードカバレッジ：カバー済み、**追加できるもの（記録が裏付けている）**、**本当のギャップ（決して主張しない）**。
6. **応募** は [pilot-browser](https://github.com/ajstars1/pilot-browser) を通じてあなた自身のブラウザで、あなたの承認モードで行います。「応募済み」はサイトが確認したときにだけ記録されます。
7. **追跡。** 返信はエージェントのメールツール経由で受信箱から読み取り、ルールで分類（面接、アセスメント、不採用、オファー）したうえで、あなたの承認を求めます。7 日間音沙汰がなければフォローアップの時期となり、催促は最大 2 回です。

## 速く、AI クレジットにやさしい

機械的な作業は普通のコードとして実行されるので、エージェントがトークンを使うのは文章を書くときだけです。

| ステップ | コスト |
|---|---|
| 76 の企業求人ボードから集めた 6,221 件の求人を順位付け | 20 s、**LLM トークン 0** |
| 求人に対する PDF の ATS チェック | 0.6 s、**LLM トークン 0** |
| 求人に合わせて履歴書の箇条を並べ替え（BM25） | ミリ秒、**LLM トークン 0** |
| 応募関連メールの分類 | ルール、**LLM トークン 0** |
| 求人の読み込み | `detail: "brief"` は要件の箇条だけを返す |
| 求人データ | 一度だけ取得し、ツール間で 30 分間キャッシュ |

キーワードマッチングは各テキストを一度だけ n-gram の出現回数にインデックス化するので、以降の検索はすべてハッシュマップを一度引くだけで済みます。関連度には、多くの検索エンジンの裏側にあるスコアリング関数 BM25 を使います。

## エージェントから使う

**Claude Code**

```bash
npx ai-job-apply init                                  # creates ~/.ai-job-apply/profile.yaml: add your facts + sources
claude mcp add ai-job-apply -- npx -y ai-job-apply
claude mcp add pilot-browser -- npx -y @pilot-browser/mcp   # optional: apply through your own browser
```

あとはこう頼むだけです：*「自分に合うリモートの AI エンジニア求人を探して、上位 3 件向けに履歴書を最適化して応募して。」*

**Cursor、Windsurf、Claude Desktop**、および JSON 設定を使うあらゆる MCP クライアント：

```json
{ "mcpServers": { "ai-job-apply": { "command": "npx", "args": ["-y", "ai-job-apply"] } } }
```

Claude Code 向けには [`skills/`](https://github.com/ajstars1/ai-job-apply/tree/main/skills) に 2 つのスキルがあります：**job-apply**（返信、フォローアップ、発見、応募までの一連のループ。適合度の高い求人には新しいコンテキストでのレビューを実施）と **interview-coach**（ギャップ分析、あなたの事実を引用するストーリーバンク、模擬面接）。

| ツール | 機能 |
|---|---|
| `profile_get` | id と出典付きの事実、スキル、希望条件、定型回答 |
| `jobs_discover` | ウォッチ中のボードにある合う求人。キーワード適合度順で、ギャップと NG 条件付き |
| `job_fetch` | 求人（全文または要約）、応募フォームの質問、雇用主の AI ポリシー、あなたの適合度 |
| `resume_base` | 事実から作る履歴書。求人に合わせて並べ、箇条数の上限内に収める |
| `resume_check` | クレームチェッカー |
| `resume_render` | PDF をチェック、組版し、ATS として読み取る。裏付けのない主張は拒否 |
| `text_check` | カバーレターやフォーム回答を事実と照合 |
| `application_record` / `applications_list` | トラッカー：`applied`、`needs_you`、`skipped`、`interview`、`offer`… |
| `followups_due` | 催促すべき応募。古い順 |
| `inbox_query` / `inbox_match` | 返信を探すメール検索と、ルールベースのステータス提案 |

## CLI

```bash
ai-job-apply ats resume.pdf [--job <url|file.txt>]   # ATS read + keyword coverage, no profile needed
ai-job-apply init                                     # start your fact ledger
ai-job-apply check resume.pdf                         # find claims your record doesn't support
ai-job-apply render [out.pdf]                         # a resume from every fact
ai-job-apply boards add ashby:acme https://jobs.lever.co/beta
ai-job-apply boards import-hn --months 2              # boards from HN "Who is hiring?"
ai-job-apply boards import-freehire "ai engineer" --remote   # boards behind freehire.me results
ai-job-apply discover [--queue] [--preferred] [--limit N]
ai-job-apply followups [--days 7]
ai-job-apply report                                   # today: applied, needs you, skipped, follow-ups
```

## あなたのプロフィール

```yaml
basics:
  name: Alex Rivera
  email: alex@example.com
  links: [{ label: GitHub, url: "https://github.com/alex-rivera" }]
work:
  - id: acme
    company: Acme Logistics
    position: Senior Software Engineer
    start: "2023-02"
    facts:
      - id: acme-dispatch-agent
        text: Built a dispatch agent with 14 tools; it handled 2,300 shipments in its first quarter.
        source: "repo acme/dispatch, src/agent/tools.ts; Q1 2025 ops report"
skills:
  - { name: AI, keywords: [tool calling, RAG, evals, MCP] }
preferences:
  remoteOnly: true
  search: { titles: [engineer], exclude: [manager, intern], prefer: [AI, agent], regions: [EMEA] }
answers:
  notice-period: { text: "Four weeks", source: "employment contract" }
```

完全な例は [`examples/alex-rivera/profile.yaml`](https://github.com/ajstars1/ai-job-apply/blob/main/examples/alex-rivera/profile.yaml) にあります。定型のフォーム回答（退職予告期間、就労資格、報酬…）は `answers` に、それぞれ出典付きで記載します。プロフィールで答えられない必須質問は決して推測されません：その求人はその質問とともに `needs_you` としてマークされます。

## よくある質問

**大量自動応募ボットですか？** いいえ。フィルターを通過した求人にだけ応募し、適合度で順位付けし、承認モードはあなたが選びます。雇用主が AI 支援による応募を禁止している求人はスキップします。

**LinkedIn や Indeed は？** 自動化しません：利用規約で禁止されているためです。求人の発見には、企業求人ボード（Ashby、Greenhouse、Lever）の公開 API、Hacker News の「Who is hiring?」、freehire.me を使います。

**履歴書を実際の自分以上に良く見せますか？** あなたが書き留めた事実の言い回しを変えることしかできず、事実に含まれない数字、肩書き、範囲を示す語は拒否します。本当に持っているのに欠けているキーワードは提案され、持っていないものはギャップとして一覧表示されます。

**費用は？** 無料です。オープンソースで、API キーもサーバーも不要です。かかるのはエージェント自体の利用分だけで、ツールがそれを小さく抑えます。

**データはどこにありますか？** あなたのマシン上です：プロフィール、履歴書、トラッカー、受信箱の状態は `~/.ai-job-apply/` 内のプレーンなファイルです。

## ライブラリ

```ts
import { checkText, keywordCoverage, loadProfile } from 'ai-job-apply';

const loaded = await loadProfile('profile.yaml');
if (!loaded.ok) throw new Error(loaded.errors.join('\n'));
const { profile } = loaded;
checkText(profile, 'Architected the platform solo; 3,000+ commits.');
// → number: "3,000+ commits" isn't supported · scope: "solo" claims more credit than your profile supports
keywordCoverage(postingText, resumeText, profile);
// → { covered: [...], addable: [...], gaps: [...], score, fit }
```

チェッカーとマッチャーは `ai-job-apply-core` として単体でも公開されており、ATS チェック付きのレンダリングは `ai-job-apply-render` として公開されています。

## ロードマップ

- [x] 事実台帳とクレームチェッカー
- [x] Typst によるレンダリング、ATS 読み戻し、キーワードカバレッジ
- [x] MCP サーバーと CLI、pilot-browser 経由での Ashby と Greenhouse への実応募
- [x] 企業求人ボード、HN、freehire.me を横断した求人発見と適合度順の順位付け
- [x] フォローアップと受信箱のステータス同期
- [ ] Workday、SmartRecruiters、Workable 用アダプター
- [ ] カバーレターのレンダリング
- [ ] 採用マネージャー宛てアウトリーチ文面の下書き

**やらないこと：** LinkedIn や Indeed の自動化、経験の捏造や「盛り」、AI 生成の応募を受け付けないと明記した求人の無視。

## コントリビュート

```bash
git clone https://github.com/ajstars1/ai-job-apply && cd ai-job-apply
npm install && npm run build && npm test
```

Issue やプルリクエストを歓迎します。特に新しい ATS アダプターや、あなたの分野の用語集への追加は大歓迎です。ai-job-apply が面接獲得の役に立ったなら、⭐ を付けてもらえると他の求職者が見つけやすくなります。

## ライセンス

[Apache-2.0](https://github.com/ajstars1/ai-job-apply/blob/main/LICENSE)
