# SHIBUYA 2040

2040 年の渋谷を、ふつうの人として歩き、その気になれば超人になって走り、飛び、壊せるブラウザゲームです。PC（キーボードとマウス）向け。

公開ページ: https://nightshrine.github.io/shibuya-2040/

## 遊び方

| 操作 | キー |
|---|---|
| 歩く・見回す | WASD・マウス |
| 走る・軽く跳ぶ | Shift・Space |
| カメラの距離（いちばん近づけると本人の目線） | ホイール |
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
  - `data/` 街の形・地面・道路・人物の動き（下の出典を加工したもの）
  - `tex/` 質感・空・看板・煙の画像、`vendor/` three.js
- `tools/` データと画像を作ったときのスクリプトの記録、`playtest.js` は自動で遊ばせて壊れないか調べる確認用
- `serve.py` 手元で見るための簡易サーバー

## 手元で見る

```sh
python3 serve.py 8793
```

`http://127.0.0.1:8793/` を開く。

## 公開の流れ

`main` に入ると GitHub Actions が `site/` を GitHub Pages に公開する。

## 出典とライセンス

- 建物・橋・地形: [Project PLATEAU](https://www.mlit.go.jp/plateau/) 渋谷区（国土交通省）を加工して作成。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)
- 道路・線路・信号・樹木: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。`site/data/net.json.gz` などの加工データは [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) に従う
- 人物の体と服: MakeHuman（CC0）
- 人物の動き: CMU Graphics Lab Motion Capture Database（mocap.cs.cmu.edu、NSF EIA-0196217 の助成で作成）
- 質感と空: [Poly Haven](https://polyhaven.com)（CC0）
- 書体: Google Fonts（SIL Open Font License、`site/font/OFL.txt`）
- 描画: [three.js](https://threejs.org)（MIT）

看板・店名・広告と、高い建物の一部は 2040 年を想像した創作で、実在の企業・店・人物とは関係ありません。
