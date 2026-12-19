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
