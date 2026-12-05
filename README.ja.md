# SMK-37 PRO for Cubase

[English](README.md) · [設定表](docs/midi-mapping.md) · [検証状況](docs/verification.md)

**M-VAVE SMK-37 PROをBluetooth MIDIで使う、非公式のCubase MIDI Remoteスクリプト**です。鍵盤・ドラムの演奏入力を維持しながら、ノブ・フェーダー・パッドをDAW操作に使います。本体プリセット変更、FW更新、MIDI出力は行いません。

**v0.1.0 / SysEx-2**は個人利用を起点にした実験的な版です。実測・工場設定の解析・推定を区別し、問題が出た箇所だけ修正する方針です。全コントローラーの個別ログ取得は導入条件にしません。

## 対象環境

開発環境はmacOS / Apple Silicon、Cubase Elements **16.0.5 Build 174**、SMK-37 PRO純正FW **v16**、MidiSuite **1.15.0**です。Windows、他Cubaseエディション、USB経路、無印SMK-37、Eliteは未検証です。

メンテナーから「既存のCubaseプロジェクトで意図どおり動作した」との報告があります。独立した全操作子の動作確認を意味するものではありません。

## 主な割り当て

| 操作 | 割り当て・根拠 |
|---|---|
| Knob Bank 1 | Focus Quick Controls 1〜8。既存CCを維持 |
| Fader Bank 1 | 選択トラックVolume / Pan / Send 1 / Send 2 |
| Fader Bank 2 | Mixer 4チャンネルのVolume |
| Pad Bank 1 | Velocity付きドラムNoteを通過 |
| Pad Bank 2 下段 | Play / Stop / Record / Rewind / Forward / 前トラック / 次トラック / Undo。Play/Stopは実測、残り6個は推定 |
| Pad Bank 2 上段 | Mute / Solo / Record Enable / Cycle / Metronome / Mixer bank前後 / QC Focus Lock。工場複合列を使用し、P1の包形式は実測 |
| Knob Bank 2 | 8論理スロットをMixer Panへ接続。MCU相当の推定Absolute解釈、Pickup付き |
| 鍵盤 / Pitch / Mod | 通常の演奏入力を維持 |

上段のホスト機能は本スクリプトの割り当てで、メーカーの意図を断定するものではありません。**Bank 2ノブの物理位置との対応は暫定**です。物理K1の実測内に2論理スロットが含まれるため、位置が違う場合は`src/config.js`の対応を変更するか、該当行だけ無効化できます。

## macOSへの導入

CubaseのMIDI Remoteを一度開き、macOSのBluetooth MIDIで接続してから、取得したディレクトリ内で実行します。

```sh
sh scripts/install.sh --dry-run
sh scripts/install.sh
```

入力は`SMK-37 Pro_BLE Bluetooth`との完全一致、メーカー/モデル/作者は`MWAVE / SMK37Pro / withgod`です。出力ポート・USBへの自動接続はありません。

```text
~/Documents/Steinberg/Cubase/MIDI Remote/Driver Scripts/Local/MWAVE/SMK37Pro/
  MWAVE_SMK37Pro.js
  config.js
```

通常再起動またはReload Scriptsで反映します。インストーラーはCubaseを終了しません。ログ識別子は`[SMK37Pro] ready SysEx-2`です。

変更前ファイルは`MIDI Remote/SMK37Pro Backups/`に保存され、同じ内容で再実行すると変更しません。旧GUI版`MWAVE/SMK37 Pro/MWAVE_SMK37 Pro.json`があればバックアップ後に探索範囲外へ退避します。他のドライバーやUser Settingsは変更しません。同じBLE入力へサーフェスを二重登録しないでください。

```sh
sh scripts/install.sh --restore "<バックアップディレクトリ>" --dry-run
sh scripts/install.sh --restore "<バックアップディレクトリ>"
```

復元時は導入後の手編集を上書きしません。Python 3が必要です。配置先が異なる場合は`--root`で指定できます。

## 演奏と共存させる際の注意

- 演奏トラックではBLEポートを明示入力して確認します。All MIDI Inputsへの包含は別の設定です。
- ドラムNote・Pitch・Modは非消費、既存DAW用CCは消費扱いです。Bank 2には通常Note/CC/Pitch Bendのバインディングを追加しません。
- **SysEx受信と消費は別です。** Record/Thruへの混入は独立検証していません。コールバックの戻り値で選択消費できるとは扱いません。
- CubaseのRecord/ThruのSysExフィルターは、チェックすると除外します。他機器にも影響するため自動変更しません。
- Fader 1のCh1 CC64と、同じメッセージのサステインは区別できません。
- Absolute操作はPickup方式です。現在値を横切るまで反応しないことがあります。Bank 2ノブは対応マーカーの区間だけ受け付けます。
- 左右MMC候補は無効です。LED制御・本体書き込みはありません。

詳細は[設定表](docs/midi-mapping.md)を参照してください。全56操作子のMIDI Learnや個別ログ取得を前提にせず、問題箇所を個別に修正します。

## 配布形式

v0.1.0はソースとmacOS向けインストーラーを配布する想定です。ネイティブ`.midiremote`は未同梱・Import未検証です。Cubaseの正規Exportを使い、個人用マッピングや不要ファイルを除去してImport確認したものだけを配布します。ZIPの拡張子を変えて生成しません。[配布調査](docs/distribution.md)に記載しています。

## テスト

npm/pip依存なし。Node.js組み込み機能とPython標準ライブラリを使用し、Node.js 22 / Python 3.11で確認しています。API試験には利用者のCubaseにインストールされた宣言ファイルが必要で、SDKは同梱しません。

```sh
node --check src/MWAVE_SMK37Pro.js
node --check src/config.js
node tests/validate.js
python3 -B -m unittest discover -s tests -p 'test_*.py' -v
```

宣言ファイルの場所が異なる場合は`MIDI_REMOTE_API`を指定します。宣言ファイルがなければAPI試験は実行できません。Nodeの合格をCubase動作成功と同一視しません。任意のSwift/CoreMIDI監視にはAppleのローカル開発ツールが必要です。

## ライセンス

本プロジェクトの独自コード・文書は[MIT](LICENSE)です。Cubase、SDK、デバイスFW、他プロジェクトを再ライセンスするものではありません。他DAW実装のコードは取り込んでいません。[出所・ライセンス確認](docs/provenance.md)を参照してください。

M-VAVE・Steinbergの公式製品ではなく、両社による承認・推奨を意味しません。
