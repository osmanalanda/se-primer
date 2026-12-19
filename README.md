# SE Primer

Kişiye uyum sağlayan, kısa bir yazılım mühendisliği karar oyunu: oyuncu bir sağlık krizinde 3 teknik karar verir, uygulama her kararın
**ne olduğunu ve neden olduğunu** gösterir, bir **AI tutor** ipucu verir ama cevabı söylemez. (Ders ödevi: YZM301 · SE Primer.)

| | |
|---|---|
| Spec | [`spec.md`](spec.md) |
| Tasarım | [`DESIGN.md`](DESIGN.md), Stitch prompt'u [`prompts/stitch-prompt.md`](prompts/stitch-prompt.md) |
| Çalışan uygulama (referans, bu repo) | **[Canlı: osmanalanda.github.io/se-primer](https://osmanalanda.github.io/se-primer/)** (telefonda açın), kaynak `docs/` |
| AI Studio linki | **TODO: henüz yok** (aşağıya bakın) |
| Tutor eval | [`eval/RESULTS.md`](eval/RESULTS.md) |
| Cypress demo videosu (38 sn) | [`demo/demo.mp4`](demo/demo.mp4) |

## ⚠️ Durum: ne yapıldı, ne yapılmadı

| Teslim | Durum |
|---|---|
| `spec.md` | ✅ problem, kapsam dışı, 5 kabul örneği, akış şeması |
| Tasarım | ⚠️ `DESIGN.md` ve Stitch prompt'u hazır. **Stitch ekran görüntüleri yok** (Google hesabı gerekir), bkz. [`design/README.md`](design/README.md) |
| Çalışan uygulama | ⚠️ Çalışan **referans uygulama var** (düz HTML/JS, `docs/`). **AI Studio'da yapılmadı ve link yok.** Prompt hazır: [`prompts/ai-studio-prompt.md`](prompts/ai-studio-prompt.md) |
| Tutor eval | ⚠️ 20 mesaj çalıştırıldı, ama tutor **kural tabanlıdır, dil modeli değildir** ve etiketleri yapay zekâ ön etiketidir (öğrenci yeniden etiketlemeli) |
| Cypress demo | ✅ 8 yolun hepsi + 5 kabul örneği E2E, 38 sn video |
| Ürün kararı | ✅ aşağıda |
| Arkadaşa oynatma (ipucu) | ❌ yapılmadı: `spec.md` §6'daki görünmez varsayımlar **öngörüdür**, gerçek deneme değildir |

**Son adım sende:** Stitch'te 3 ekran üret (`design/`), AI Studio'da uygulamayı kur (prompt hazır), linki bu README'deki TODO'ya yaz.
AI Studio uygulamasında tutor gerçek Gemini olacağı için aynı 20 mesajı orada tekrar deneyip `eval/labels.csv`'yi güncelle.

## Ekranlar (referans uygulama; Stitch tasarımı değil)
| Giriş | Sahne + tutor | Sonuç | Son |
|---|---|---|---|
| ![](screens/1-giris.png) | ![](screens/2-sahne.png) | ![](screens/3-sonuc.png) | ![](screens/4-son.png) |

## Çalıştırma

```bash
cd docs && python -m http.server 8000      # sonra telefonda/tarayıcıda http://localhost:8000
npm install                                 # test araçları için
npm test                                    # 17 birim testi (durum makinesi + tutor)
npm run eval                                # 20 mesajı tutor'a verir; eval/outputs.csv
node eval/summarize.js                      # labels.csv ile birleştirir: eval/RESULTS.md
npx cypress run --browser chrome            # 18 yol/senaryo testi + demo + ekran görüntüleri
```
Gerekli: Node 20+, Chrome. `?t=<sn>` URL parametresi deneyimli oyuncunun geri sayımını kısaltır (E2E için).

## Mimari
```
docs/js/story.js   hikaye verisi (3 karar, sonuçlar, ipuçları)
docs/js/engine.js  durum makinesi, saf fonksiyonlar (spec §4)
docs/js/tutor.js   Sokratik tutor (kural tabanlı) + son sızıntı koruması
docs/js/app.js     arayüz, yalnızca textContent ile yazar
```
Oyunun sonucu düz kodla belirlenir; tutor sonucu etkilemez.

## Tutor eval özeti (n = 20, ayrıntı: `eval/RESULTS.md`)
- Cevap sızdıran yanıt: **0/20** (kural tabanlı tutor için beklenen; LLM için bir şey söylemez)
- Yararlı yanıt: **15/20 (%75)**
- Hata türleri: yanlış yönlendiren takip sorusu 1, terim açıklamayan yanıt 2, ton uyumsuzluğu 1, itirazı kaçıran genel ipucu 1
- Tutor'u bu 20 mesaja göre **ayarlamadım**: zayıflıklar (özellikle "KVKK nedir?" gibi sorulara cevap vermemesi) bilerek görünür bırakıldı.
- Örneklem küçük: bir hata oranı 5 puan oynatır.

## Ürün kararı: yapmadığım 3 özellik
1. **İkinci bölüm / senaryo:** kapsam tek bölüm dedi; ayrıca tek senaryoyu iyi test etmek (8 yol) yeni içerik yazmaktan daha değerli.
2. **Hesap ve ilerleme kaydı:** oyun 5 dakikadan kısa, kaydedilecek bir şey yok; hesap kişisel veri sorumluluğu getirir, oyunun öğrettiği şeyle çelişir.
3. **Tutor'un terim açıklaması:** Sokratik kalmak için yalnızca soru sorar; bu tanım sorularında yararlılığı düşürür (eval'de görülüyor), ama cevap sızdırma riskini sıfırda tutar.

## Sınırlar
- Tutor dil modeli değil; metni anahtar kelimelerle sınıflar (Türkçe karakter katlama var).
- Tüm hikaye ve veri kurgusaldır, gerçek hasta verisi yoktur. 6698 sayılı kanun atıfları eğitim amaçlı özetlerdir, hukuki tavsiye değildir.
- Süre baskısı demo için `?t=` ile kısaltılabilir; varsayılan 60 sn.

## Kaynakça
Başlangıç noktaları ödev sunumundaki kaynakçadır (Stephenson 1995; YC RFS Güz 2026; Spec Kit; Stitch; AI Studio; Cypress; Sommerville 2016 Böl. 5; 6698 sayılı KVKK).
