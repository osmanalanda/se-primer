# 🧭 SE Primer v2.0: davranıştan öğrenen model

Yazılım mühendisi için kişiye uyum sağlayan karar oyunu. **v2.0'da uyum, oyuncunun davranışından öğrenen küçük bir modelle yapılıyor:**
`scikit-learn` ile eğitilen bir lojistik regresyon, ONNX'e çevrilip oyuncunun **tarayıcısında** çalışıyor ve oyunun davranışını gerçekten değiştiriyor.

### ▶️ [Canlı uygulama](https://osmanalanda.github.io/se-primer/) · 🎬 [Demo videosu v2.0 (66 sn)](demo/demo-v2.mp4) · 🧪 Veri Toplama Modu: [`?topla=1`](https://osmanalanda.github.io/se-primer/?topla=1)

## Model ne yapıyor?

> "Bu oyuncu bu kararda **riskli seçeneği** seçecek mi?"  →  `P(riskli)` (0–1)

7 davranış sayısı: seviye, sahne no, önceki riskli seçim sayısı, önceki ortalama karar süresi, önceki seçim değiştirme (tereddüt), önceki ipucu ve tutor mesaj sayısı.
`P ≥ 0.60` ise **destek modu**: ipucu kendiliğinden açılır, süre baskısı kalkar, sonuçta "Derin açıklama" kartı çıkar. Olasılık ekranda şeffaf görünür (`P(riskli) = 0.8282`).

Aynı sahne, aynı seviye, iki oyuncu (demo videosu):

| | Oyuncu A: aceleci | Oyuncu B: düşünen |
|---|---|---|
| 1. kararda | 3 sn, tereddütsüz, **riskli** seçti | 30 sn, seçenekler arasında 4 kez gidip geldi, **güvenli** seçti |
| Model (2. karar) | `P = 0.8282` → **destek modu** | `P = 0.1758` → normal kurallar |
| Ekranda | ipucu açık, **süre yok**, derin açıklama | süre baskısı sürüyor, ipucu yok |

## Kurulum ve çalıştırma (3 komut)

```bash
pip install -r requirements.txt && npm install      # 1) bağımlılıklar (Python 3.11+, Node 20+, Chrome)
python train.py                                     # 2) eğit, eşik kapısından geçir, model/ yaz
npm run test:all                                    # 3) birim + parite + regresyon + E2E (Cypress)
```
Uygulamayı yerelde görmek için: `cd docs && python -m http.server 8000`.

## Mimari ve veri akışı

```
data/oturumlar.csv ──► train.py ──► [eşik kapısı] ──► model/model.onnx + config.json (sözleşme) + README.md (model kartı)
 (kaynak: gercek|sentetik)             │ eşik altı: hata, hiçbir şey yayınlanmaz           │
                                       │                                                   ▼
                                       │                          docs/model/  (veya Hugging Face, commit'e sabit URL)
                                       ▼                                                   │
tests/parite.py (Python, oracle) ──► tests/parite.json              tarayıcı: onnxruntime-web ──► P(riskli) ──► destek modu
                                              └────── Cypress: |p_tarayıcı − p_python| < 1e-4 ◄────┘
```

| Dosya | Görev |
|---|---|
| [`spec.md`](spec.md) §8-12 | model gereksinimi, **eşik (eğitimden önce yazıldı)**, politika, K6-K8 kabul örnekleri, karar günlüğü |
| [`data/oturumlar.csv`](data/oturumlar.csv), [`data/SOZLUK.md`](data/SOZLUK.md) | veri ve veri sözlüğü |
| [`train.py`](train.py) | tek komut, sabit tohum, eşik kapısı, ONNX kontrolü |
| [`model/`](model/) | `model.onnx`, `config.json` (sözleşme), [`README.md`](model/README.md) (model kartı) |
| [`RELEASE.md`](RELEASE.md) | sürüm sabitleme, rollback, shadow/canary/aşamalı geçiş, ödünleşim matrisi |
| [`tests/parite.py`](tests/parite.py), [`tests/parite.json`](tests/parite.json) | ikinci tüketici (oracle) ve 5 referans girdi |
| [`e2e/`](e2e/cypress/e2e/) | Cypress: parite, model davranışı, 8 yolun regresyonu |
| [`SINAV_TASARIMI.md`](SINAV_TASARIMI.md) | vize düşünce egzersizi |

## Veri

| | |
|---|---|
| Satır | her **karar ekranı** bir satır (oturum başına 3) |
| `kaynak` | `gercek` \| `sentetik` (zorunlu sütun) |
| Sentetik | 400 oturum, 1200 satır, **tohum 42**, üretici [`data/uret_sentetik.py`](data/uret_sentetik.py) |
| Gerçek oturum | **0** şu an. Veri Toplama Modu hazır; dosyalar `data/gercek/` içine konup `python data/birlestir.py` ile eklenir |

**Sentetik üretici kuralı:** her oturumun gizli bir "acelecilik" değişkeni (`z ~ N(0,1)`) vardır. Hızlı karar, az seçim değiştirme ve riskli seçme olasılığı `z` ile birlikte artar;
önceki riskli seçim sayısı da riski artırır (kural ve katsayılar `uret_sentetik.py` dosya başında). **Model bu varsayımı öğrenir; gerçek oyuncular hakkında bir şey kanıtlamaz.**

**KVKK ve gizlilik:** ad, e-posta, cihaz kimliği, konum, IP, zaman damgası ve tutor'a yazılan *metin* toplanmaz (yalnızca mesaj *sayısı*).
Oturum kimliği tarayıcıda rastgele üretilir. Veri Toplama Modu'nda model **kapalıdır** (etiketler modelin etkisiyle bozulmasın); oyun sonunda indirilecek dosyanın içeriği ekranda önizlenir, uygulama hiçbir yere kendiliğinden veri göndermez.
`data/birlestir.py` ek sütunlu (kişisel veri olabilecek) dosyayı reddeder.

## Eğitim ve eval kapısı

- **Eşik** (spec §9, `train.py` yazılmadan önce commit'lendi): test **AUC ≥ 0.70**, doğruluk ≥ çoğunluk tabanı + 0.05, ONNX farkı ≤ 1e-4.
- **Sonuç:** AUC **0.7125**, doğruluk 0.66 (taban 0.47), ONNX farkı 7.7e-8; 5 katlı çapraz doğrulama AUC 0.74 ± 0.05.
- Eşik altında `train.py` hata ile durur ve **hiçbir dosya yazmaz** (testle doğrulanır: `tests/test_egitim.py`).
- Aynı veri + aynı tohum → **bayt bayt aynı** `model.onnx` (testle doğrulanır).
- **Kapı gerçekten çalıştı:** ilk tasarım (model her sahnede) AUC 0.6589 ile **elendi**. Eşik değiştirilmedi; model yalnızca geçmiş davranışı olan 2. ve 3. sahnelere daraltıldı. Kayıt: `spec.md` §12 ve model kartı.

## Testler

| Süit | Sayı | Ne kanıtlıyor |
|---|---|---|
| Node birim | 24 | durum makinesi, tutor, **özellik hesabının Python ile aynı olması**, model kopyası ile yayın arasında kayma yok |
| Python (pytest) | 6 | tekrarlanabilir eğitim, eşik kapısı, sözleşme, veri üretici ve birleştirme |
| **Cypress parite** | 7 | tarayıcı ↔ Python: 5 referans girdide `|Δp| < 1e-4` (kayıt: `tests/parite_sonuc.json`) |
| **Cypress model davranışı** | 6 | iki oyuncu iki davranış (K6), model yokken v1'e düşme, bozuk sözleşme reddi, Veri Toplama Modu |
| **Cypress regresyon** | 18 | geçen haftanın 8 yolu ve kabul örnekleri yeni model devredeyken de geçiyor |

## Sürüm ve yayın

Modelin kendi sürümü `config.json` içinde **2.1.0** (SHA-256, veri özeti, kütüphane sürümleri, katsayılar). Model Hugging Face üzerinde yayında: [osmnalnda/primer-risk](https://huggingface.co/osmnalnda/primer-risk) (uygulama commit `db8a267`’ye sabitlenmiş URL’den indirir; yükleme: `scripts/hf_push.py`). Sürüm ve geri alma planı: [RELEASE.md](RELEASE.md).
Ödünleşim matrisi (tarayıcı / cihaz içi mobil / sunucu), rollback ve güvenli devreye alma adımları: [`RELEASE.md`](RELEASE.md).

## Araçlar ve süreç

- **Claude** (Sonnet 5.5, Claude desktop app / Claude Code): spec bölümü, veri üreticisi, `train.py`, uygulama entegrasyonu, testler ve belgeler bu araçla yazıldı. Yönlendirme: eşik önce, kod sonra.
- **Ajan çıktısında bulunup düzeltilenler:** (1) ilk model tasarımı eşiği geçemedi, kapsam daraltıldı; (2) spec'teki K6 örneği modelin öğrendiği yönün tersini varsayıyordu, ölçümden sonra spec düzeltildi; (3) tarayıcıda wasm yolu göreli yazıldığı için model hiç yüklenmiyordu (yedek davranış testi bunu gizliyordu, parite testi yakaladı); (4) ONNX dosyası her eğitimde farklıydı (rastgele grafik adı), sabitlendi; (5) uydurma bir destek modu oranı yazılmıştı, ölçülen %49 ile değiştirildi.
- **Orijinal kaynaklar:** Amershi vd. (2019); Shankar vd. (2022); Mitchell vd. (2019); Breck vd. (2017); Sommerville Bl. 8, 17, 18, 25; Hugging Face Hub ve ONNX Runtime belgeleri.

Tüm hikaye ve veri kurgusaldır, gerçek hasta verisi yoktur. 6698 sayılı kanun atıfları eğitim amaçlı özetlerdir.
