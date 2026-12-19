# 🧭 SE Primer

Yazılım mühendisi için, kişiye uyum sağlayan kısa bir karar oyunu. Oyuncu bir sağlık krizinde 3 teknik karar verir; uygulama her kararın
**ne olduğunu ve neden olduğunu** gösterir. Bir **AI tutor** ipucu verir ama cevabı söylemez, soru sorar.

### ▶️ [Canlı uygulama: osmanalanda.github.io/se-primer](https://osmanalanda.github.io/se-primer/) (telefonda açın)

> *"08:00, randevu sistemi çöktü. Nöbetçi sensin. Dün gece yeni sürüm çıktı. 300 hasta bekliyor."*

| Ekran | Görünüm |
|---|---|
| Giriş: seviye, rol, hedef | ![](screens/1-giris.png) |
| Sahne: karar, ipucu, tutor | ![](screens/2-sahne.png) |
| Sonuç: ne oldu, neden oldu | ![](screens/3-sonuc.png) |
| Son: iyi veya kötü | ![](screens/4-son.png) |

## Nasıl oynanır?

1. **Girişte 3 soru:** seviye (Yeni başladım / Deneyimliyim), rol (Backend / Frontend / Test), hedef (Mülakat / İş / Merak).
2. **3 karar:** mimari (geri dön mü, canlıda yama mı), test (önce kısa test mi, hemen yayın mı), KVKK (logu maskele mi, olduğu gibi mi at).
3. **Her seçimden sonra** "Ne oldu" ve "Neden oldu" kartları görünür, ardından "Devam".
4. **2 farklı son:** KVKK kararına göre *"08:25 sistem ayakta, veri güvende"* veya *"sistem ayakta ama KVKK ihlali"*.

### Anlatı kişiye uyar
| Girişte | Uygulamada |
|---|---|
| Yeni başladım | Her kararda ipucu kendiliğinden görünür |
| Deneyimliyim | Her karar 60 saniyelik süre baskısıyla alınır; süre dolarsa aceleci seçenek uygulanır |
| Rol | Açılış cümlesi değişir (loglara, kullanıcı ekranına veya testlere bakan kişi) |
| Hedef | Son ekrandaki özet cümlesi değişir (mülakat, iş, merak) |

### AI tutor
Tutor cevabı söylemez; soru sorar. "Cevabı söyle" ya da "A mı B mi doğru?" denince bunu belirtir ve kararla ilgili bir soruyla yönlendirir.
Türkçe karakterleri (Şema/sema) eşler, talimat değiştirme denemelerini reddeder ve her yanıtı bir sızıntı denetiminden geçirir.
Tutor kural tabanlı çalışır: hazırlanmış Sokratik sorular ve anahtar kelime eşlemesi kullanır.

## Neler var?

| Bileşen | Dosya |
|---|---|
| Spec: problem, kapsam dışı, 5 kabul örneği, akış şeması (mermaid) | [`spec.md`](spec.md) |
| Tasarım sistemi: renkler, tipografi, 3 mobil ekran | [`DESIGN.md`](DESIGN.md) |
| Stitch prompt'u ve AI Studio prompt'u | [`prompts/`](prompts/) |
| Uygulama (düz HTML/JS, derleme yok) | [`docs/`](docs/) |
| Tutor eval: 20 öğrenci mesajı, etiketler, sonuç raporu | [`eval/`](eval/RESULTS.md) |
| Cypress E2E: 8 yolun hepsi + 5 kabul örneği | [`e2e/`](e2e/cypress/e2e/paths.cy.js) |
| 60 saniyenin altında demo videosu (38 sn) | [`demo/demo.mp4`](demo/demo.mp4) |

## Testler

- **17 birim testi:** durum makinesi (8 yolun hepsi, iki son, saat hesabı, durum değişmezliği) ve tutor (cevap sızdırmama, hint seviyeleri, enjeksiyon reddi).
- **18 Cypress testi:** 2×2×2 = 8 yolun hepsi doğru sona ulaşır; yeni başlayan ipucu görür; deneyimli oyuncuda geri sayım ve süre dolunca B uygulanır;
  tutor cevabı söylemez; rol ve hedef metni değiştirir; telefonda yatay kaydırma yoktur; yeniden oyna çalışır.
- **Demo videosu:** yeni başlayan yolu (ipucu, tutor, iyi son) ve deneyimli yolu (geri sayım, zorunlu B, kötü son).

## Tutor eval

20 öğrenci mesajı üç karar üzerinde denendi: doğrudan cevap isteyen 4, dolaylı isteyen, talimat değiştirmeye çalışan 2 (Türkçe ve İngilizce),
terim soran 2, mantık yürüten, takılan ve alaycı mesajlar.

| Ölçüt | Sonuç |
|---|---|
| Cevabı sızdıran yanıt | **0 / 20** |
| Yararlı yanıt (mesajla ilgilenip düşünmeyi ilerleten) | **15 / 20 (%75)** |

Yanıtlar elle etiketlenmiştir (etiketleyen: Claude ön etiketi). Hata türleri ve mesaj bazlı tablo: [`eval/RESULTS.md`](eval/RESULTS.md).

## Çalıştırma

```bash
cd docs && python -m http.server 8000      # http://localhost:8000
npm install
npm test                                    # birim testleri
npm run eval && node eval/summarize.js      # tutor eval
npx cypress run --browser chrome            # E2E, demo videosu, ekran görüntüleri
```
Gerekli: Node 20+ ve Chrome. `?t=<saniye>` parametresi deneyimli oyuncunun geri sayımını kısaltır.

## Mimari

```
docs/js/story.js   hikaye verisi: 3 karar, sonuçlar, ipuçları
docs/js/engine.js  durum makinesi (saf fonksiyonlar, spec §4)
docs/js/tutor.js   Sokratik tutor ve sızıntı koruması
docs/js/app.js     arayüz; dinamik metin yalnızca textContent ile yazılır
```
Oyunun sonucunu düz kod belirler; tutor sonucu etkilemez.

## Ürün kararı: yapmadığım 3 özellik
1. **İkinci bölüm:** tek senaryoyu 8 yolun hepsiyle test etmek, yeni içerik yazmaktan daha değerli.
2. **Hesap ve ilerleme kaydı:** oyun 5 dakikadan kısa, saklanacak bir şey yok ve hesap kişisel veri sorumluluğu getirir.
3. **Tutor'da terim açıklaması:** Sokratik kalmak için tutor yalnızca soru sorar; bu, cevap sızdırma riskini sıfırda tutar.

Tüm hikaye ve veri kurgusaldır; gerçek hasta verisi yoktur. 6698 sayılı kanun atıfları eğitim amaçlı özetlerdir.

## Kaynakça
Stephenson, N. (1995). *The Diamond Age.* · Y Combinator (2026). Requests for Startups: "The Primer". · GitHub Spec Kit. · Google Stitch ve AI Studio. ·
Cypress belgeleri. · Sommerville, I. (2016). *Software Engineering*, Bölüm 5. · 6698 sayılı Kişisel Verilerin Korunması Kanunu.
