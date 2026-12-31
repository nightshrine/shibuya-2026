# SHIBUYA 2026

2026 年 12 月の渋谷を、ふつうの人として歩き、その気になれば超人になって走り、飛び、壊せるブラウザゲームです。PC（キーボードとマウス）向け。

公開ページ: https://nightshrine.github.io/shibuya-2026/

最初は 2040 年の渋谷として作り、2026-12-29 に今の渋谷へ作り替えました。リポジトリ名と URL も 2026-12-31 に shibuya-2026 へ変えています。

## 遊び方

| 操作 | キー |
|---|---|
| 歩く・見回す | WASD・マウス |
| 走る・軽く跳ぶ | Shift・Space |
| カメラの距離（いちばん近づけると本人の目線） | ホイール |
| 店やビルに入る | 扉へ歩く（自動で開く） |
| 渋谷駅に入る | JR は東西の改札口から、地下街は黄色い番号の階段から。地下街の階段から地下鉄のホームへ下りられる |
| 上の階・地下へ行く | エレベーターの前で E、階を選んで E |
| **超人になる・人に戻る** | **Tab** |
| 超人: 超高速（ビルを突き破る） | Shift |
| 超人: 大ジャンプ | Space を長押しして離す |
| 超人: 飛行 | 空中で Space（上昇は押し続ける、下降は Z） |
| 超人: 衝撃波パンチ・レーザー | 左クリック・右クリック |
| 超人: 念動力・地面叩き・衝撃クラップ | Q・E・F |
| 超人: 隕石・ブラックホール・竜巻・ノヴァ・スロー | C・R・G・X・V |
| 時間帯・街を元に戻す・音・画面表示 | T・P・M・1 |

超人になって、街にいる 3,000 人を全員倒すとゲームクリアです（時計は最初の 1 人から）。残り 30 人になると、居場所に赤い光の柱が立ちます。登場する人物はすべて架空で、倒れた人は光になって消えます。

## 構成

- `site/` 公開する中身。ビルドなしで、そのまま GitHub Pages に載せる
  - `js/` ゲーム本体（three.js の ES modules）
    - `indoor.js` 建物の中（店の区画と扉、近づいた部屋の組み立て、エレベーター、中の人）、`interior.js` 部屋と什器の形・業種ごとの並べ方
    - `under.js` 地下街（形・床と壁の判定・出入口・案内板・歩く人）、`station.js` 地上の JR 駅（改札階・ホーム・階段・駅前の植え込み）、`metro.js` 地下鉄のホーム（田園都市線・半蔵門線、副都心線・東横線）と電車
    - `sites.js` 工事現場（囲い・重機・クレーン）、`street.js` 裏通りの電柱と電線・冬の電飾、`park.js` 宮下公園の屋上、`bridge.js` 橋と高架の当たり判定、`passage.js` 駅とマークシティをつなぐ連絡通路、`forest.js` 北の森と代々木競技場（遠景）
  - `data/` 街の形・地面・道路・人物の動き（下の出典を加工したもの）
  - `tex/` 質感・空・看板・煙の画像、`vendor/` three.js
- `tools/` データと画像を作ったときのスクリプトの記録（`ug*.mjs` は地下街、`now.mjs` は 2026 年の姿への直し、`poles.mjs` は電柱、`cargraph.mjs` は車の車線、`dem.mjs` は地面の高さ、`forest.mjs` は北の森）、`playtest.js` は自動で遊ばせて壊れないか調べる確認用
- `serve.py` 手元で見るための簡易サーバー

## 手元で見る

```sh
python3 serve.py 8793
```

`http://127.0.0.1:8793/` を開く。

## 公開の流れ

`main` に入ると GitHub Actions が `site/` を GitHub Pages に公開する。

## 出典とライセンス

- 建物の形と外壁の色・橋・地形・渋谷駅の地下街の形: [Project PLATEAU](https://www.mlit.go.jp/plateau/) 渋谷区（国土交通省）を加工して作成。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)
- 道路・線路・信号・樹木、駅のホームと階段の位置、店・会社・建物の名前: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。`site/data/net.json.gz`・`shops.json.gz` などの加工データは [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) に従う
- 人物の体と服: MakeHuman（CC0）
- 人物の動き: CMU Graphics Lab Motion Capture Database（mocap.cs.cmu.edu、NSF EIA-0196217 の助成で作成）
- 質感と空: [Poly Haven](https://polyhaven.com)（CC0）
- 書体: Google Fonts（SIL Open Font License、`site/font/OFL.txt`）
- 描画: [three.js](https://threejs.org)（MIT）

店・会社・建物の名前は OpenStreetMap のもので、普通の書体の文字だけで表しています（ロゴは使いません）。

公開されたデータが無く、想像で作っているところ:

- 看板と広告のデザイン、店やオフィスの中の様子
- JR の駅舎と駅の内装・案内板、地下鉄ホームの深さ・内装・階段と改札の細かい位置（ホームの輪郭は OpenStreetMap）
- 駅とマークシティをつなぐ連絡通路の中と柱の位置（外側の形と割り付けは PLATEAU）
- 工事現場の骨組みとクレーンの数・置き場所、できたばかりの建物の外壁
- 電柱・電線・街灯の多くの置き場所、宮下公園の屋上のアーチと植物、代々木競技場の屋根の高さ

個人が作った非公式の作品で、実在の店・会社・施設とは関係がなく、許可や協力を受けたものではありません。
