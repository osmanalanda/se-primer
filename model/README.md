---
license: mit
library_name: onnx
tags:
  - tabular-classification
  - onnx
  - scikit-learn
  - education
---

# Model kartı: `primer-risk` 2.1.0

SE Primer oyununda, oyuncunun **bir sonraki kararda riskli seçeneği seçme olasılığını** tahmin eden küçük bir model.
(Biçim: Mitchell vd. 2019, *Model Cards for Model Reporting*.)

## Amaç ve kullanım
- **Ne yapar:** 7 davranış sayısından `P(riskli)` üretir. `P ≥ 0.60` ise oyun **destek moduna** geçer (ipucu açılır, süre baskısı kalkar, derin açıklama gösterilir).
- **Kimin için:** yalnızca SE Primer eğitim oyunu içinde, oyuncuya yardım amacıyla.
- **Nerede çalışır:** oyuncunun tarayıcısında (`onnxruntime-web`). Veri cihazdan çıkmaz.
- **Kapsam:** yalnızca geçmişi olan sahneler (2. ve 3. karar). 1. sahnede davranış kanıtı olmadığı için model çalıştırılmaz.

## Girdi ve çıktı (sözleşme: `config.json`)
7 girdi, `float32`, bu sırayla: `seviye`, `sahne_no`, `onceki_riskli_sayisi`, `onceki_ort_karar_suresi_sn`, `onceki_secim_degistirme`, `onceki_ipucu_sayisi`, `onceki_tutor_mesaj_sayisi`.
Çıktı `probabilities` (`[N, 2]`); kullanılan değer `probabilities[:,1]`. Her girdinin anlamı ve birimi: `data/SOZLUK.md`.

## Model
`StandardScaler` + `LogisticRegression(C=1.0)`, `scikit-learn` 1.9.0 → ONNX (`skl2onnx` 1.21.0). Dosya boyutu 570 bayt. Eğitim tohumu 42.
Standartlaştırılmış girdiler üzerindeki katsayılar: seviye −0.12, sahne_no −0.18, **önceki_riskli +0.69**, **önceki_ort_karar_süresi −0.44**, seçim_değiştirme −0.29, ipucu −0.09, tutor_mesaj −0.09.
Yorum: önceki sahnelerde riskli seçmek ve **çok hızlı** karar vermek riski artırır; uzun düşünmek ve seçenekler arasında gidip gelmek azaltır.

## Veri
| | |
|---|---|
| Kaynak | **yalnızca sentetik** (400 oturum, 1200 satır; ilk sahne çıkarılınca 800 satır), `data/uret_sentetik.py`, tohum 42 |
| Gerçek oturum | **0** (Veri Toplama Modu hazır, `?topla=1`) |
| Etiket | `riskli` (B seçildi veya süre dolunca zorunlu B) |
| Kişisel veri | yok: ad, e-posta, cihaz kimliği, konum, yazılan metin toplanmaz; oturum kimliği rastgele |

Sentetik veriyi üreten kural, gizli bir "acelecilik" değişkeninin hem davranışı hem riskli seçmeyi etkilemesidir. **Model bu varsayımı öğrenmiştir; gerçek oyuncular hakkında bir şey kanıtlamaz.**

## Metrikler (test: oturum bazlı %25 ayrılmış küme, 200 satır)
| Ölçüt | Değer | Eşik (spec §9, eğitimden önce yazıldı) |
|---|---|---|
| ROC-AUC | **0.7125** | ≥ 0.70 |
| Doğruluk | 0.66 | taban (çoğunluk sınıfı) 0.47; kazanç **+0.19** (eşik ≥ +0.05) |
| ONNX ile sklearn arasındaki en büyük fark | 7.7e-8 | ≤ 1e-4 |
| Tarayıcı ile Python (oracle) arasındaki en büyük fark | < 1e-8 (8 ondalık gösterimle sınırlı; iki taraf aynı sayıyı verdi) | < 1e-4 |
| 5 katlı oturum bazlı çapraz doğrulama AUC | 0.74 ± 0.05 | bilgi amaçlı |

### Eşiğe nasıl ulaşıldı (dürüst kayıt)
1. **İlk tasarım** (modelin tüm sahnelerde çalışması) eşiği **geçemedi**: AUC **0.6589 < 0.70**. Kapı çalıştı, hiçbir dosya yayınlanmadı.
2. Teşhis: 1. sahnede geçmiş davranış yoktur. Üreticinin gizli değişkeni *bilen* en iyi modelin tavan AUC'si bile tüm satırlarda 0.77'dir.
3. Eşik **değiştirilmedi**; model yalnızca geçmişi olan sahnelerde çalışacak şekilde daraltıldı (spec §12, sonuç görülmeden commit'lendi).
4. Bu seçim, ilk tasarımın sonucu aynı test bölünmesinde görüldükten sonra yapıldı; bu yüzden test AUC'si (0.7125, eşiğin 0.0125 üstünde) **hafif iyimser olabilir**. Çapraz doğrulama (0.74 ± 0.05) bunu kontrol etmek içindir.

## Sınırlar ve kullanılmaması gereken durumlar
- **Gerçek oyuncu doğruluğu bilinmiyor.** Eşiği geçen tek şey sentetik veridir.
- Eşiğe yakın bir test sonucu var; küçük bir veri değişikliği eşiğin altına düşürebilir (bu durumda `train.py` yayını durdurur).
- Bir kişiyi **değerlendirmek, notlandırmak, elemek veya hakkında karar vermek için kullanılmaz.** Yalnızca oyun içi yardım davranışını ayarlar.
- Davranış sayıları kültüre, cihaza (dokunmatik/fare), okuma hızına ve engelliliğe göre değişir; model bu farkları ölçmemiştir. Yavaş okuyan ya da fare kullanamayan oyuncular yanlış sınıflanabilir.
- Yalnızca bu oyunun 3 sahnesi ve iki seviyesi için eğitildi; başka bir oyuna ya da senaryoya taşınmaz.
- Olasılık kalibrasyonu ölçülmedi; `0.83` "yüzde 83 riskli" anlamına gelmez, bir sıralama sinyalidir.
- Adalet/ayrımcılık analizi yapılmadı (gerçek demografik veri yok, toplanması KVKK gereği istenmedi).

## Yanlış tahminin maliyeti
Yanlış "destek modu" oyuncuya gereksiz ipucu verir ve süre baskısını kaldırır; yanlış "normal mod" yardımın gelmemesi demektir. İkisi de oyunun içinde kalır, gerçek bir sonuç doğurmaz.

## Sürüm ve tekrarlanabilirlik
`config.json` içinde: model ve veri dosyalarının SHA-256 özeti, kütüphane sürümleri, tohum, katsayılar. `python train.py` aynı veriyle aynı model dosyasını (bayt bayt) üretir (testle doğrulanır).
Kaynaklar: Mitchell vd. (2019); Breck vd. (2017) *The ML Test Score*.
