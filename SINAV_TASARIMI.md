# Sizinle uyumlanan sınav: "Bu sınavı ben tasarlasam"

**İlke.** Ezber bir şeyin *adını* sorar; mühendislik *neden yetmediğini* sorar. The Primer kullanıcının davranışına göre derinleşiyordu; sınav da öğrencinin ilk cevabındaki varsayıma göre derinleşmeli. Herkese aynı gerçekçi senaryo, sonra cevaba göre değişen tek bir kanıt sorusu. Ölçtüğüm şey "bunu biliyor mu" değil, "bunu kanıtlamak için ne yapar".

## Soru (tek sayfa, 30 dakika)

> Bir ekip, oyuncunun riskli seçenek seçme olasılığını tahmin eden küçük bir lojistik regresyon modelini Python'da eğitti, ONNX'e çevirdi ve tarayıcıya koydu.
> `p ≥ 0.60` ise oyun "destek moduna" geçiyor. Ekip 5 referans girdiyi hem Python'da hem tarayıcıda çalıştırdı:
>
> | girdi | Python (oracle) | tarayıcı |
> |---|---|---|
> | 1 | 0.828188 | 0.828190 |
> | 2 | 0.175816 | 0.175800 |
> | 3 | 0.600020 | 0.599990 |
>
> Tolerans `1e-4`. Ekip "parite testi geçti, model doğru" diyor ve %100 kullanıcıya açmak istiyor.
>
> **(a)** Üç girdi toleransı geçer mi? Üçüncü girdide asıl sorun nedir?
> **(b)** Parite testi hangi soruyu yanıtlar, hangisini yanıtlamaz? Doğrulama (verification) mı geçerleme (validation) mı yaptı?
> **(c)** "Python'daki değer doğrudur" varsayımı neden bir *oracle varsayımıdır*? Python yanlışsa test neden yine yeşil kalır?
> **(d)** Bu sürümü kullanıcıya nasıl açarsınız? Hangi ölçüt görünce geri alırsınız?

## Beklenen temel kavramlar
- **Hata toleransı:** kayan noktada birebir eşitlik istenmez; toleransın seçimi de bir karardır (a: üçü de geçer: farklar 2e-6, 1.6e-5, 3e-5).
- **Karar sınırı:** 3. girdide fark toleransın altında, ama `0.60020` ile `0.59999` eşiğin iki yanındadır: olasılık aynı, **davranış farklı**. Test çıktıyı değil, *çıktıdan doğan kararı* da karşılaştırmalı.
- **Oracle problemi:** iki sistem *birbiriyle* tutarlı olabilir ve ikisi de yanlış olabilir; parite tutarlılığı kanıtlar, doğruluğu değil (b, c).
- **Doğrulama ≠ geçerleme:** "modeli doğru mu uyguladık?" (verification) ile "doğru modeli mi yaptık?" (validation: gerçek kullanıcıda işe yarıyor mu) ayrı sorulardır; parite yalnızca ilkidir.
- **Regresyon ve karakterizasyon testi:** eski davranışın (8 yolun, iki sonun) bozulmadığı ayrıca gösterilir; modelin bugünkü çıktıları "karakterize edilip" sabitlenir.
- **Güvenli devreye alma:** shadow → canary (%5) → aşamalı; geri alma ölçütü önceden yazılı olmalı (d).

## Çeldiriciler (yanlış ama cazip cevaplar)
- "Tolerans 0 olmalı, aksi hâlde test anlamsız." (kayan nokta gerçeğini yok sayar)
- "Parite geçti, yani model doğru." (tutarlılık ≠ doğruluk)
- "Python referanstır, tarayıcı yanlıştır." (oracle'a kör güven; ikisi de sınanmalı)
- "Test geçtiği için canary gerekmez." (doğrulama, geçerlemenin yerini tutmaz)

## Puanlama ve uyumlanma
(a) 20 · (b) 25 · (c) 25 · (d) 30. Tam puan kavramın adını değil **gerekçesini** ister. (a)'yı yanlış yapana ikinci bir sayısal örnek (tolerans 1e-7 olsaydı?), (c)'yi doğru yapana "oracle'ı nasıl bağımsızlaştırırsın?" sorulur.
