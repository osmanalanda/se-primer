# RELEASE.md: v2.0 (model artefaktı 2.1.0)

## 1. Ne değişti?

| | v1 (geçen hafta) | **v2.0** |
|---|---|---|
| Uyum | girişteki seviyeye göre sabit kural | + **davranıştan öğrenen model**, 2. ve 3. kararda |
| Model | yok | `primer-risk` 2.1.0 (ölçekleme + lojistik regresyon, ONNX, 570 bayt) |
| Davranış | yeni başlayana ipucu, deneyimliye süre | `P(riskli) ≥ 0.60` ise: ipucu açık, süre baskısı yok, derin açıklama |
| Yeni | | Veri Toplama Modu (`?topla=1`), şeffaf `P(riskli)` satırı, model sözleşmesi (`config.json`) |
| Dokunulmayan | | 1. karar ekranı, 8 yolun hepsi, iki son (geçen haftanın 18 E2E testi aynen geçiyor) |

"v2.0" ödevin sürüm adıdır; yayınlanan model dosyası `config.json` içinde **2.1.0**'dır, çünkü ilk tasarım eşik kapısını geçemedi ve yayınlanmadı (`model/README.md`).

## 2. Sürüm sabitleme ve yayın kaydı

Tüketiciler modeli `main` dalından değil, **commit'e sabitlenmiş** adresten indirir:

```
https://huggingface.co/osmnalnda/primer-risk/resolve/db8a267bd278c110429a115d55134b42d8ccc6df/model.onnx
https://huggingface.co/osmnalnda/primer-risk/resolve/db8a267bd278c110429a115d55134b42d8ccc6df/config.json
```

| Alan | Değer |
|---|---|
| Hugging Face repo | `osmnalnda/primer-risk` (public) |
| Commit (sabitlenen sürüm) | `db8a267bd278c110429a115d55134b42d8ccc6df` |
| `model.onnx` SHA-256 | `a613d83b036bf04d…` (tamamı `model/config.json` → `model_sha256`) |
| Veri SHA-256 | `4c4a6b3697c7b160…` (`config.json` → `veri.sha256`) |
| Önceki sürüm | v1: model yok (sabit kurallar) |

**Nasıl yayınlanır** (kendi Hugging Face hesabınla; token'ı bu repoya koyma):
```bash
hf auth login
python scripts/hf_push.py <kullanici>/<repo>     # yükler, commit kimliğini ve sabit URL'yi yazdırır
```
Sonra `docs/js/config.js` içindeki `modelBase` değerini yazdırılan `…/resolve/<COMMIT>/` adresine çevirin ve bu tabloyu doldurun.
Uygulama model dosyasını indirir, `config.json` sözleşmesinin özellik adlarını ve sırasını kendi beklediğiyle karşılaştırır; uyuşmazsa modeli **reddeder** ve v1 kurallarıyla devam eder (E2E testi var).

## 3. Rollback (geri alma)

Sorun çıkarsa, kod dağıtımı gerekmeden, üç kademede:

1. **Önceki model sürümüne dön:** `docs/js/config.js` içindeki `modelBase`'i bir önceki sabit commit adresine çevir (tek satır, tek commit).
2. **Modeli kapat:** `modelBase: null` yapılır; oyun v1 kurallarıyla çalışır. (Model yüklenemediğinde de aynı yedek davranış otomatik devreye girer: Cypress `K8`.)
3. **Uygulamayı geri al:** `git revert` ve GitHub Pages yeniden yayınlar.

Geri alma ölçütleri (aşağıdaki aşamalarda herhangi biri): `p-hata` oranı > %1, destek modu oranının referanstan (sentetik veride ölçülen **%49**; yeni başlayanda %39, deneyimlide %60) 15 puandan fazla sapması, süre aşımı oranının v1'e göre artması, parite testinin kırılması.

## 4. Yeni sürümü güvenle devreye alma

Bu proje bir sunucu değil, statik bir sayfadır; aşamalar **kullanıcı grubuna göre istemcide** uygulanır. (Planlanan süreç; bu sürümde yalnızca yukarıdaki yapılandırma anahtarı ve sabit commit kodlanmıştır.)

| Aşama | Bu senaryoda nasıl işler | Geçiş ölçütü |
|---|---|---|
| **Shadow (gölge)** | Model gerçek oturumlarda **sessizce** çalışır: `p` hesaplanır ve kaydedilir ama oyun davranışı değişmez (v1 kuralları uygulanır). `p` ile oyuncunun gerçekten riskli seçip seçmediği karşılaştırılır. Sentetik veride destek modundakilerin %71'i, diğerlerinin %38'i riskli seçti; gerçek veride bu ayrımın korunup korunmadığına bakılır | Gerçek veride AUC ≥ 0.70 ve `p-hata` ≈ 0 |
| **Canary (%5)** | Oturumların %5'i (oturum başına rastgele, `Math.random() < 0.05`) destek moduna *gerçekten* alınır; kalan %95 v1. | Canary grubunda kötü son oranı v1 grubundan kötü değil; şikâyet yok |
| **Progressive rollout** | %25 → %50 → %100; her adım en az N oturum (ör. 100) sonrası | Her adımda yukarıdaki geri alma ölçütleri tetiklenmez |

Bu yaklaşımın bu projedeki sınırı: oyun kullanıcı hesabı tutmadığı için "oturum" geçicidir; aynı kişi iki kez farklı gruba düşebilir.

## 5. Mimari dağıtım kararı ve ödünleşim matrisi

**Seçilen: tarayıcıda çıkarım (`onnxruntime-web`, GitHub Pages).**

| Soru | **Tarayıcı** (seçilen) | Cihaz içi mobil (React Native/Expo, gömülü ONNX) | Kendi sunucum (Render.com / Rails API / FastAPI) |
|---|---|---|---|
| **1. Ağ zorunlu mu, gecikme?** | Sayfa ve model bir kez iner (wasm çalışma zamanı ≈ 15 MB, model 570 bayt); sonra çevrimdışı çalışır, tahmin yerelde. **İlk yükleme gecikmesi** var, ölçülmedi | Mağazadan kurulumdan sonra internetsiz, ilk indirme gecikmesi yok; en düşük çıkarım gecikmesi | Her karar için **ağ gidiş-dönüşü**; ücretsiz katmanda uyuyan sunucunun soğuk başlangıcı saniyeler sürebilir; ağ yoksa çalışmaz |
| **2. Veri cihazdan çıkar mı?** | **Hayır.** Davranış sayıları cihazda kalır; KVKK açısından en güvenlisi (veri minimizasyonu) | **Hayır** | **Evet.** Davranış sayıları sunucuya gider; kimliğe bağlanabiliyorsa kişisel veri sayılabilir: aydınlatma, saklama süresi, işleme şartı gerekir |
| **3. Model gizli kalır mı?** | **Hayır.** `model.onnx` indirilebilir; katsayılar 570 baytta okunur. Bu modelin gizli olması gerekmiyor | **Hayır** (paketin içinde, çıkarılabilir) | **Kısmen.** Dosya açık değil ama olasılık çıktısı doğrusal modelde `logit` olarak ters çevrilebilir: **8 sorguyla** (7 girdi + kesim) bütün ağırlıklar geri kazanılır. Gizlilik yalnızca sorgu sınırlaması ve oran sınırıyla sağlanır |
| Sürümleme / geri alma | Yapılandırma satırı (commit sabitli URL) | Yeni uygulama sürümü ve mağaza onayı gerekir; kullanıcı güncellemezse eski model kalır | Sunucuda anında değiştirilir; tüm kullanıcılar aynı anda etkilenir |
| Maliyet | Ücretsiz (statik barındırma) | Ücretsiz katman ama kurulum/yayın emeği | Ücretsiz katmanda uyku, kota; veri sorumluluğu |

**Karar gerekçesi:** (2) davranış sayıları cihazda kalsın istiyoruz ve (3) model zaten sır değil; bu ikisi tarayıcıyı sunucudan üstün kılıyor.
Sunucunun tek avantajı (anında sürüm değiştirme) bu proje için yapılandırma satırıyla da sağlanabiliyor.

**Dürüst eleştiri:** 570 baytlık bir lojistik regresyon için 15 MB'lık bir wasm çalışma zamanı taşımak orantısızdır; katsayılar `config.json`'da olduğundan modeli 10 satır JavaScript ile de çalıştırabilirdik.
ONNX burada bilinçli bir seçimdir: model-çalışma zamanı ayrımını, sözleşmeyi ve **iki bağımsız tüketicide parite testini** (Python ↔ tarayıcı) uçtan uca göstermek için.
Gerçek bir üründe bu boyutta bir modeli ONNX ile paketlemek gerekçelendirilmelidir.

## 6. Sürümleme (3V: Velocity, Validation, Versioning)

- **Versioning:** model SHA-256, veri SHA-256, kütüphane sürümleri ve tohum `config.json`'da; kod git'te; model dosyası commit'e sabit.
- **Validation:** eşik kapısı (`train.py`), ONNX parite (`train.py`), tarayıcı ↔ Python parite (Cypress), regresyon (18 E2E), model sözleşme denetimi (çalışma zamanında).
- **Velocity:** tek komutla yeniden eğitim (`python train.py`, saniyeler) ve tek satırla sürüm değişikliği (`config.js`).

## Kaynaklar
Sommerville, *Software Engineering* (10. baskı): Bl. 8 (V&V), Bl. 17-18 (dağıtık sistemler, servis odaklı mimariler), Bl. 25 (konfigürasyon yönetimi) · Amershi vd. (2019) ·
Shankar vd. (2022) *Operationalizing Machine Learning* (3V) · Mitchell vd. (2019) · Breck vd. (2017) · Hugging Face Hub belgeleri (`resolve` URL, `revision`).
