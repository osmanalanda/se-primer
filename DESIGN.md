# DESIGN.md: SE Primer

Tasarım dili, 3 mobil ekranın (giriş, sahne, son) Stitch prompt'unda ve referans uygulamada aynıdır.
Stitch çıktılarının ekran görüntüleri `design/` klasörüne konur (bkz. `design/README.md`).

## İlkeler
1. **Tek karar, tek ekran.** Bir ekranda tek ana eylem.
2. **Sonuç görünür.** Her seçimden sonra "ne oldu / neden oldu" iki ayrı blok.
3. **Telefon önce.** 390 × 844 dikey; dokunma hedefi en az 48 px; metin en az 16 px (iOS'ta yakınlaştırma olmasın).
4. **Sakin ton.** Kriz hissi renkle değil metinle verilir; kırmızı yalnızca KVKK ihlali ve geri sayımın son 10 saniyesinde.

## Renkler

| Rol | Değer | Kullanım |
|---|---|---|
| Arka plan | `#0f172a` | tüm ekranlar |
| Yüzey | `#1e293b` | kartlar, tutor kutusu |
| Metin | `#f1f5f9` | ana metin |
| Soluk metin | `#94a3b8` | ikincil metin (kontrast 7:1) |
| Vurgu | `#2dd4bf` | ana düğme, ilerleme |
| İyi | `#4ade80` | iyi son, güvenli seçim notu |
| Uyarı | `#fbbf24` | riskli seçim notu |
| Tehlike | `#f87171` | KVKK ihlali, süre bitmek üzere |

## Tipografi
`system-ui`, 16 px gövde, 1.5 satır aralığı. Başlık 24 px / 700. Saat göstergesi 32 px / 700, tabular rakam.

## Boşluk ve şekil
8 px ızgara. Kart iç boşluğu 16 px, köşe 16 px. Düğme yüksekliği 52 px, tam genişlik.

## Ekranlar

### 1. Giriş
Başlık "SE Primer", tek cümle açıklama. 3 soru, her biri 2 ila 3 büyük seçenek düğmesi (seviye, rol, hedef).
Üç cevap da seçilince "Başla" düğmesi etkinleşir.

### 2. Sahne (karar)
Üstte saat ("08:00") ve karar sayacı ("Karar 1/3"). Altında anlatı kartı, iki seçenek düğmesi (A, B).
Yeni başlayana ipucu kartı açık; deneyimliye geri sayım çubuğu. Altta tutor kutusu: mesaj alanı + "İpucu" düğmesi.
Seçimden sonra aynı ekranda "Ne oldu" ve "Neden oldu" kartları ve "Devam" düğmesi.

### 3. Son
Büyük sonuç başlığı (iyi: yeşil, kötü: kırmızı), son saat, 3 kararın özeti (her biri güvenli/riskli rozetiyle),
hedefe göre tek cümlelik özet, "Yeniden oyna".

## Erişilebilirlik
Tüm düğmelerde görünür odak halkası, `aria-live` ile sonuç ve tutor yanıtı duyurulur, renk tek başına anlam taşımaz (rozet metni de var).

## Stitch ile ilişki
`prompts/stitch-prompt.md` bu belgeden üretilmiştir. Stitch'ten çıkan ekranlar bu belgeyle çelişirse **bu belge** kazanır
ve çelişki `design/README.md`'ye yazılır.
