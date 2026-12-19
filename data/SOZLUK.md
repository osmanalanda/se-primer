# Veri sözlüğü: `data/oturumlar.csv`

Her satır **bir karar ekranı**dır (bir oturum 3 satırdır). Kodlama: UTF-8, virgül ayracı, ondalık ayracı nokta.

| Sütun | Tür | Birim / değerler | Anlamı |
|---|---|---|---|
| `oturum_id` | metin | rastgele | Bir oyunun kimliği. Gerçek oturumlarda tarayıcıda rastgele üretilir (`crypto.getRandomValues`); kişiyle bağlantısı yoktur. Sentetikte `s00000` biçimi |
| `kaynak` | metin | `gercek` \| `sentetik` | Satırın nereden geldiği. **Zorunlu.** |
| `sahne_no` | tamsayı | 1, 2, 3 | Karar sırası (1 mimari, 2 test, 3 KVKK) |
| `seviye` | tamsayı | 0, 1 | Girişte seçilen seviye: 0 Yeni başladım, 1 Deneyimliyim |
| `karar_suresi_sn` | ondalık | saniye, 1 ile 60 | Karar ekranı açıldığı andan seçim yapılana kadar geçen süre. Süre dolduysa 60 |
| `secim_degistirme` | tamsayı | adet | Bu ekranda A ve B seçenekleri arasında imleç/odak gidip gelme sayısı (tereddüt göstergesi) |
| `ipucu_sayisi` | tamsayı | adet | Bu ekranda "İpucu" düğmesine basma sayısı |
| `tutor_mesaj_sayisi` | tamsayı | adet | Bu ekranda tutor'a yazılan serbest mesaj sayısı (mesaj **metni saklanmaz**) |
| `riskli` | tamsayı | 0, 1 | **Etiket.** Seçilen seçenek riskli mi (B)? Süre dolunca zorunlu B de 1 |
| `zaman_asimi` | tamsayı | 0, 1 | Süre dolduğu için B zorla uygulandı mı |

## Modelin girdileri bu sütunlardan nasıl türetilir?

Satır `sahne_no = s` için girdiler, **aynı oturumun s'den önceki** satırlarından hesaplanır (s = 1 ise hepsi 0). Bu, uygulamanın karar ekranı açılmadan önce bildiği şeydir; satırın kendi davranışı etiketle birlikte sızıntı olurdu.

| Model girdisi | Hesap |
|---|---|
| `seviye` | satırın `seviye` değeri |
| `sahne_no` | satırın `sahne_no` değeri |
| `onceki_riskli_sayisi` | önceki satırlarda `riskli` toplamı |
| `onceki_ort_karar_suresi_sn` | önceki satırların `karar_suresi_sn` ortalaması (yoksa 0) |
| `onceki_secim_degistirme` | önceki satırlarda toplam |
| `onceki_ipucu_sayisi` | önceki satırlarda toplam |
| `onceki_tutor_mesaj_sayisi` | önceki satırlarda toplam |

Aynı hesap iki yerde yapılır ve test edilir: `train.py` (Python) ve `docs/js/engine.js` (`features`); bkz. `tests/ozellik_parite.json`.

## Toplanmayanlar (KVKK ve veri gizliliği)

Ad, e-posta, telefon, cihaz kimliği, IP, konum, tarayıcı parmak izi, zaman damgası, tutor'a yazılan **metin**. Oturum kimliği rastgeledir ve hiçbir kişiyle eşleştirilmez.
Gerçek veri yalnızca "Veri Toplama Modu"nda (`?topla=1`) ve kullanıcının indirdiği dosyayla oluşur; uygulama kendiliğinden hiçbir yere veri göndermez.

## Sentetik veri

`kaynak = sentetik` satırlar `data/uret_sentetik.py` ile üretilir (tohum **42**, 400 oturum = 1200 satır). Üretici kuralı dosyanın başında yazılıdır:
gizli bir "acelecilik" değişkeni hem davranış sayılarını hem riskli seçme olasılığını etkiler. Bu kurallar yazarın varsayımıdır; sentetik veride ölçülen başarı
gerçek oyuncular için bir şey **kanıtlamaz**.

## Gerçek veri ekleme

1. Arkadaşlarınız uygulamayı `…/?topla=1` adresinde oynar, oyun sonunda "Oturum verisini indir (CSV)" düğmesine basar (oturum başına 3 satırlık dosya).
2. Dosyalar `data/gercek/` klasörüne konur.
3. `python data/birlestir.py` dosyaları denetler (kişisel sütun varsa reddeder) ve `oturumlar.csv`'ye ekler.
