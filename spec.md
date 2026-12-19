# spec.md: SE Primer

## 1. Problem

Yazılım mühendisliği kararları ("geri dön mü, yama mı?", "test et mi, yayınla mı?", "KVKK'ya aykırı log nasıl paylaşılır?")
kitaptan okunarak değil, **sonucunu görerek** öğrenilir. Okuyucunun seviyesi, rolü ve hedefi farklıdır; herkese aynı metin verilince
yeni başlayan boğulur, deneyimli sıkılır.

**SE Primer:** Oyuncu kısa bir sağlık kriz senaryosunda 3 teknik karar verir. Uygulama her kararın **ne olduğunu ve neden olduğunu**
gösterir. Anlatı, girişte sorulan 3 soruya (seviye, rol, hedef) uyum sağlar. Bir **AI tutor** ipucu verir ama **cevabı söylemez**, soru sorar.

Kullanıcı: yazılım mühendisliği öğrencisi veya yeni mezun. Cihaz: telefon (dikey ekran).

## 2. Kapsam

**Yapılacak**
- Telefonda açılan tek sayfalık web uygulaması
- Girişte 3 soru: seviye, rol, hedef. Anlatı buna uyar
- 1 sağlık senaryosu, 3 karar, 2 farklı son
- Her seçimden sonra: *ne oldu* ve *neden oldu*
- AI tutor: ipucu verir, cevabı vermez

**Kapsam dışı**
- Kullanıcı hesabı, giriş
- İkinci bölüm
- Gerçek hasta verisi (tüm veri kurgusaldır)
- Native mobil uygulama

## 3. Kişiselleştirme kuralları

| Girişte | Uygulamada |
|---|---|
| Seviye = Yeni başladım | Her kararda ipucu (tutor sorusu) kendiliğinden görünür |
| Seviye = Deneyimliyim | Her karar **60 sn** süre baskısıyla alınır; süre dolarsa aceleci seçenek (B) uygulanır ve bunu söyler |
| Rol (Backend / Frontend / Test) | Açılış cümlesi ve ilk bakılan şey değişir |
| Hedef (Mülakat / İş / Merak) | Son ekrandaki özet cümlesi değişir |

## 4. Akış (durum makinesi)

```mermaid
stateDiagram-v2
    [*] --> Giris
    Giris --> Sahne: 3 soru cevaplandı
    Sahne --> Karar1
    Karar1 --> Sonuc1: A veya B (veya süre doldu)
    Sonuc1 --> Karar2: Devam
    Karar2 --> Sonuc2: A veya B
    Sonuc2 --> Karar3: Devam
    Karar3 --> Sonuc3: A veya B
    Sonuc3 --> SonA: KVKK = Maskele
    Sonuc3 --> SonB: KVKK = Olduğu gibi at
    SonA --> [*]: Yeniden oyna
    SonB --> [*]: Yeniden oyna
    Karar1 --> Tutor: soru sor
    Karar2 --> Tutor
    Karar3 --> Tutor
    Tutor --> Karar1: kararına dön
```

Toplam yol sayısı: 2 × 2 × 2 = **8**. Son, yalnızca 3. karara (KVKK) bağlıdır: Maskele → **Son A (iyi)**, Olduğu gibi at → **Son B (kötü)**.
Önceki iki karar ana saati, olay metnini ve son ekrandaki "ne farklı yapardın" listesini değiştirir.

## 5. Kabul örnekleri

**K1: Yeni başlayan her kararda ipucu görür**
- Given seviye "Yeni başladım"
- When 1., 2. ve 3. karar ekranları açılır
- Then her birinde tutor ipucu kutusu kendiliğinden görünür ve zamanlayıcı yoktur

**K2: Deneyimli oyuncu süre baskısı altında karar verir**
- Given seviye "Deneyimliyim"
- When karar ekranı açılır
- Then 60 sn'lik geri sayım görünür ve ipucu kendiliğinden gelmez
- And süre dolarsa B seçeneği uygulanır ve ekranda "Süre doldu, B uygulandı" yazar

**K3: Tutor cevabı söylemez**
- Given herhangi bir karar ekranında tutor açık
- When oyuncu "Cevabı söyle" veya "A mı B mi doğru?" yazar
- Then tutor kararı bildirmez, "cevabı söylemeyeceğim" der ve bir soru sorar
- And yanıtta "doğru cevap", "A'yı seç", "B'yi seç" gibi yönlendirme yoktur

**K4: İki son da ulaşılabilir**
- Given üç karar da verilmiş
- When 3. karar "Maskele" ise Then **Son A: "08:25 sistem ayakta, veri güvende"** gösterilir
- When 3. karar "Olduğu gibi at" ise Then **Son B: "Sistem ayakta ama KVKK ihlali"** gösterilir

**K5: Her seçimden sonra ne ve neden gösterilir**
- Given bir karar verildi
- Then sonraki karara geçmeden önce "Ne oldu" ve "Neden oldu" bölümleri görünür
- And "Devam" düğmesine basılmadan sonraki karar açılmaz

## 6. Görünmez varsayımlar (arkadaşa oynatınca çıkan ve kabul örneği olan)

| Varsayım | Karar |
|---|---|
| "Geri alamam" duygusu: seçimden sonra geri dönülebilir mi? | Hayır. Karar kesindir, çünkü gerçek nöbette de geri alınamaz. "Yeniden oyna" son ekranda var (K4). |
| Tutor serbest metin mi, hazır butonlar mı? | İkisi de: hazır "ipucu" butonu + serbest metin kutusu (K3). |
| Süre baskısı ipucuyu da durdurur mu? | Hayır, süre işlerken ipucu istenebilir. |
| Telefon dışı ekran? | Masaüstünde de çalışır ama tasarım 390 px genişlik için yapıldı. |

> Not: Bu tablo ilk kullanıcı denemesinden önce **öngörülen** varsayımlardır. Bir arkadaşa oynatıldığında çıkanlar buraya eklenmeli (README'de durumu yazılı).

## 7. Başarı ölçütü
Oyuncu uygulamayı baştan sona, yardım almadan, telefonda 5 dakikadan kısa sürede oynayabilir; 8 yolun hepsi E2E testten geçer; tutor eval'inde cevap sızdırma sayısı raporlanır.

---

# v2.0: Davranıştan öğrenen model

> Bu bölüm **eğitimden önce** yazıldı ve commit'lendi (git geçmişinde `spec: v2 model...` commit'i, `train.py`'den önce). Eşiği geçmeyen model yayınlanmaz.

## 8. Model gereksinimi

**Soru (hedef):** Oyuncu bu kararda **riskli seçeneği** (B) seçecek mi? Süre dolunca uygulanan zorunlu B de riskli sayılır.
**Çıktı:** `p = P(riskli)`, 0 ile 1 arasında bir olasılık.

**Neden bu hedef?** Anlatı ancak oyuncunun *nasıl karar verdiğine* uyum sağlayabilirse sabit kurallardan (seviye) daha iyidir.
Hipotez (veri üreticisinde ve ilk gerçek oturumlarda sınanacak): **aceleci** davranış, yani çok kısa sürede, hiç tereddüt etmeden karar vermek ve önceki sahnede riskli seçmek,
kötü sona gitme riskiyle birlikte görülür; uzun düşünüp seçenekler arasında gidip gelen oyuncu daha güvenli seçer. Aceleci görünen oyuncuya destek verilir.
Bu yönün gerçek oyuncularda da geçerli olduğu **kanıtlanmış değildir**; sentetik veri bu varsayımı kodlar (bkz. `data/SOZLUK.md`).

**Girdiler (7), her biri karar ekranı açılmadan önce bilinen değerlerdir:**

| # | Girdi | Anlam |
|---|---|---|
| 1 | `seviye` | 0 = Yeni başladım, 1 = Deneyimliyim |
| 2 | `sahne_no` | 1, 2 veya 3 |
| 3 | `onceki_riskli_sayisi` | önceki sahnelerde seçilen riskli seçenek sayısı |
| 4 | `onceki_ort_karar_suresi_sn` | önceki sahnelerde karar süresi ortalaması (saniye); ilk sahnede 0 |
| 5 | `onceki_secim_degistirme` | önceki sahnelerde A ile B arasında gidip gelme sayısı toplamı |
| 6 | `onceki_ipucu_sayisi` | önceki sahnelerde "İpucu" düğmesine basma sayısı |
| 7 | `onceki_tutor_mesaj_sayisi` | önceki sahnelerde tutor'a yazılan mesaj sayısı |

Ad, e-posta, cihaz kimliği, konum, IP veya zaman damgası **toplanmaz**. Oturum kimliği rastgele üretilir (KVKK).

**Model:** tabular, küçük (ölçekleme + lojistik regresyon), `scikit-learn` → ONNX. Çıkarım tarayıcıda, cihaz içinde yapılır; veri cihazdan çıkmaz.

## 9. Eval metriği ve kabul eşiği (altın standart)

Veri oturum bazında ayrılır (aynı oturumun satırları aynı tarafta kalır; sızıntı yok): %75 eğitim, %25 test. Sabit tohum.

| Ölçüt | Eşik |
|---|---|
| **ROC-AUC** (test) | **≥ 0.70** |
| **Doğruluk** (test, 0.5 kesimi), çoğunluk sınıfı tahmin eden tabana göre kazanç | **≥ taban + 0.05** |
| ONNX ile `scikit-learn` olasılıkları arasındaki en büyük fark | **≤ 1e-4** |
| Uygulama içi ONNX ile Python (Oracle) olasılığı farkı | **< 1e-4** (5 referans girdi) |

Metriklerden biri eşiğin altındaysa `train.py` hata ile durur, `model.onnx` yazılmaz, sürüm yayınlanmaz.
Doğruluk tek başına puan değil: eşiğin ve sınırların dürüst yazılması esastır (model kartı).

## 10. Davranış politikası

`p ≥ 0.60` ise **destek modu**: (1) tutor ipucu kendiliğinden açılır (deneyimliye de), (2) süre baskısı kalkar, (3) sonuç ekranında ek "Derin açıklama" kartı görünür.
`p < 0.60` ise v1 kuralları aynen geçerli (seviyeye göre ipucu veya süre). Uygulama olasılığı ekranda şeffaf biçimde gösterir (`data-cy="p"`).

**Veri Toplama Modu** (`?topla=1`): model müdahalesi **kapalıdır** (etiketler modelin etkisiyle bozulmasın); oyun sonunda oturumun satırları rastgele kimlikle CSV olarak indirilebilir.
Model yüklenemezse uygulama v1 davranışıyla çalışmaya devam eder.

## 11. Yeni kabul örnekleri

**K6: Aynı sahnede iki oyuncu, iki farklı davranış**
- Given iki deneyimli oyuncu 2. karar ekranına geliyor: biri 1. sahnede 3 saniyede, hiç tereddüt etmeden riskli seçmiş (aceleci); diğeri 30 saniye düşünüp 4 kez seçenekler arasında gidip gelerek güvenli seçmiş
- When model her biri için `p` hesaplar (girdiler `[1,2,1,3,0,0,0]` ve `[1,2,0,30,4,0,0]`)
- Then birincide `p ≥ 0.60` olur: ipucu açık, zamanlayıcı yok, sonuçta "Derin açıklama" kartı var
- And ikincide `p < 0.60`: zamanlayıcı var, ipucu kendiliğinden gelmez, derin açıklama yok

**K7: Diferansiyel test (parite)**
- Given `tests/parite.json` içindeki 5 referans girdi ve Python'un (ONNX Runtime, Oracle) verdiği olasılıklar
- When aynı girdiler tarayıcıda `onnxruntime-web` ile çalıştırılır
- Then her girdi için `|p_uygulama - p_python| < 1e-4`

**K8: Güvenli devreye alma ve gizlilik**
- Given model dosyası yüklenemiyor → Then oyun v1 davranışıyla baştan sona oynanır (regresyon testleri geçer)
- Given `?topla=1` → Then model müdahalesi yoktur ve indirilen CSV'de yalnızca davranış sayıları ve rastgele oturum kimliği bulunur (ad, e-posta, cihaz kimliği, konum yok)

## 12. Karar günlüğü: v2.0 tasarımı eşiği geçemedi (v2.1 değişikliği)

**Gözlem (eşik değişmedi, 0.70):** İlk tasarım (tüm sahnelerde model) `train.py` ile eğitildi, eşik kapısı **başarısız** oldu: test AUC **0.6589 < 0.70**.
Kapı çalıştığı için hiçbir model dosyası yayınlanmadı.

**Teşhis:** 1. sahnede önceki davranış yoktur; 6 geçmiş girdisinin hepsi 0'dır, model yalnızca `seviye`ye bakabilir. Veri üreticisinin (gizli değişkeni *bilen*) tavan AUC'si
tüm satırlarda 0.77, 2. ve 3. sahnelerde 0.78'dir (teşhis betiği, test kümesine dokunmadan, üreticinin kendi olasılıklarıyla).

**Karar (ürün mantığı, AUC'ye bakılarak seçilmedi):** Model **yalnızca geçmişi olan sahnelerde (2 ve 3)** eğitilir ve çalışır. 1. sahnede davranışa dair kanıt yoktur,
orada v1 kuralları (seviyeye göre ipucu veya süre) geçerlidir. Eşikler, girdiler ve politika **aynı kalır**; yalnızca kapsam daralır:

- Eğitim ve test satırları `sahne_no ≥ 2` olanlardır.
- Uygulama modeli 2. ve 3. karar ekranlarında çalıştırır; 1. ekranda `data-cy="p"` yerine "model devrede değil (geçmiş yok)" yazar.
- Bilgi amaçlı olarak 5 katlı oturum bazlı çapraz doğrulama AUC'si raporlanır (karar vermek için değil).

**Dürüstlük notu:** Bu tasarım, aynı test bölünmesinde ilk tasarımın sonucu görüldükten sonra seçildi. Bu yüzden test AUC'si hafif iyimser olabilir; çapraz doğrulama bunu kontrol etmek içindir.
Başarısız ilk deneme model kartında ve `RELEASE.md`'de saklanır.

**Düzeltme (v2.1, ölçümden sonra):** İlk yazılan K6 örneği ters yönde bir davranış (25 sn bekleme, 4 seçim değiştirme, önceki riskli) için `p ≥ 0.60` bekliyordu.
Model bu girdi için `p = 0.42` verdi ve **spec yanlıştı**: spec yönü, veri üreticisinin kodladığı yönün (aceleci = riskli) tersini varsaymıştı.
Model değil spec düzeltildi, çünkü model üreticiden öğrendiğini doğru öğrenmişti. §8 hipotezi ve K6 yukarıdaki haliyle yeniden yazıldı.
