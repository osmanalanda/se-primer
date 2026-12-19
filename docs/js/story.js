/**
 * Story data: one health scenario, three decisions, two endings. All data is fictional.
 * Plain script (works in the browser and in Node tests): attaches to globalThis.PRIMER.
 */
(function (root) {
  "use strict";

  const LEVELS = { new: "Yeni başladım", exp: "Deneyimliyim" };
  const ROLES = {
    backend: { label: "Backend", intro: "Loglara ve veritabanına ilk sen bakıyorsun." },
    frontend: { label: "Frontend", intro: "Kullanıcı ekranında “Bir hata oluştu” yazıyor, bunu ilk sen görüyorsun." },
    test: { label: "Test", intro: "Yeni sürümün testlerini senin ekibin yapmıştı, gözler sende." },
  };
  const GOALS = {
    interview: { label: "Mülakat", line: "Mülakatta şöyle anlat: her kararı gerekçesiyle, “şunu seçtim çünkü şu riski azaltıyor” kalıbıyla söyle." },
    job: { label: "İş", line: "İşte ilk 15 dakikada şunlara bak: son değişiklik ne, geri dönüş yolu var mı, kişisel veri nerede akıyor." },
    curious: { label: "Merak", line: "Merak ettiysen: durum makineleri ve doğrulama/geçerleme konuları bu kararların kuramsal çerçevesidir (Sommerville, Bölüm 5)." },
  };

  const START = {
    minutes: 0, // clock = 08:00 + minutes
    text: "08:00, randevu sistemi çöktü. Nöbetçi sensin. Dün gece yeni sürüm çıktı. 300 hasta bekliyor.",
  };

  const DECISIONS = [
    {
      id: "arch",
      title: "Karar 1 · Mimari",
      prompt: "Sistem açılmıyor. Nasıl ilerlersin?",
      options: {
        A: { label: "Eski sürüme geri dön", minutes: 14, safe: true,
          what: "Geri dönüş 14 dakika sürdü. Randevu ekranı yeniden açıldı, dün geceki sürümün hataları kayboldu.",
          why: "Geri dönüş, bilinen iyi duruma dönmektir; süreyi ve belirsizliği azaltır. Ama yeni sürüm veritabanı şemasını değiştirdiyse eski sürüm o veriyle çalışmayabilir; bunu önce kontrol etmek gerekir.",
          deep: "Geri dönüş güvenli olsun diye veritabanı değişiklikleri çoğunlukla iki aşamada yapılır: önce eski ve yeni sürümün ikisinin de çalışabileceği şekilde ekle, sonra eskisini kaldır (geriye dönük uyumlu şema). Böylece geri dönüş veriyi bozmadan yapılabilir.",
          redo: "Geri dönmeden önce şema değişikliğini kontrol et." },
        B: { label: "Canlıda yama yap", minutes: 25, safe: false,
          what: "Yama 25 dakika sürdü ve bir hatayı düzeltti, ama başka bir ekran bozuldu.",
          why: "Canlıda test edilmemiş değişiklik yeni hata riskini artırır. Hızlı görünür ama geri dönüş yolunu da kapatır.",
          deep: "Canlıda yama, geri dönüş planı olmadan yapılan bir deneydir. Bir sonraki hatada dönecek bilinen iyi sürüm kalmaz; bu yüzden olay yönetiminde önce hizmeti kurtarmak, sonra kök nedeni çözmek tercih edilir.",
          redo: "Bilinen iyi sürüme geri dön, yamayı test ortamında dene." },
      },
      hints: [
        "Şu an en çok neyi kaybediyorsun: zamanı mı, güvenilirliği mi? İki seçenek bunu nasıl etkiler?",
        "Yeni sürümde veritabanı şeması değiştiyse eski sürüm o veriyle çalışır mı? Bunu nasıl anlarsın?",
        "Canlıda yaptığın bir değişikliği test ortamında hiç görmediysen, hangi riski kabul etmiş olursun?",
      ],
      keywords: ["sema", "schema", "migration", "veritaban", "rollback", "geri", "surum", "canli"],
    },
    {
      id: "test",
      title: "Karar 2 · Test",
      prompt: "Çözüm hazır. Yayına nasıl çıkarsın?",
      options: {
        A: { label: "Önce kısa test koş", minutes: 8, safe: true,
          what: "8 dakikalık duman testi (smoke test) randevu iptal ekranında bir hata buldu; yayından önce düzelttiniz.",
          why: "Kısa testler en pahalı hataları ucuza yakalar. Yayın hızı ile doğrulama hızı aynı şey değildir.",
          deep: "Duman testi (smoke test) birkaç kritik akışı dakikalar içinde dener: giriş, randevu alma, iptal. Tam test setinin yerine geçmez; amaç, yayını durdurması gereken büyük kırılmaları ucuza yakalamaktır.",
          redo: "Doğru yoldaydın: kısa test, kısa sürede büyük risk azaltır." },
        B: { label: "Hemen yayına al", minutes: 22, safe: false,
          what: "Yayın hemen çıktı, ama 5 dakika sonra aynı hastaya iki randevu verilmeye başlandı; toparlamak 22 dakika sürdü.",
          why: "Doğrulamadan yayına almak hatayı hastalara gösterir. Toparlama maliyeti testin süresinden büyüktür.",
          deep: "Doğrulamayı (ürünü doğru mu yapıyoruz?) atlamak hatayı kullanıcıda ortaya çıkarır. Aşamalı yayın (önce küçük bir kullanıcı grubu) ve hızlı geri alma, test yapamadığın durumlarda riski sınırlar.",
          redo: "Yayından önce kısa bir duman testi koş." },
      },
      hints: [
        "Hızlı yayın ile hızlı doğrulama aynı şey mi?",
        "Kısa bir testin yakalayabileceği en pahalı hata ne olurdu?",
        "Yayından sonra hata çıkarsa hastalar bunu kaç dakikada hisseder?",
      ],
      keywords: ["test", "smoke", "duman", "dogrul", "kalite", "yayin"],
    },
    {
      id: "kvkk",
      title: "Karar 3 · KVKK",
      prompt: "Hata kaydında (logda) hasta adları ve telefonlar var. Ekibe nasıl iletirsin?",
      options: {
        A: { label: "Maskele", minutes: 3, safe: true,
          what: "Hasta adları ve telefonlar ****'lerle değiştirildi. Ekip hatayı yine de buldu.",
          why: "Hata ayıklamak için kimliğe gerek yoktur. Kişisel veriyi gereksiz paylaşmamak, 6698 sayılı kanunun veri güvenliği yükümlülüğüdür.",
          deep: "Veri minimizasyonu: bir amaç için gerekenden fazla kişisel veri işlenmez. Hata ayıklamada kimlik yerine rastgele bir takma kimlik kullanmak, olayı yine izlenebilir kılar.",
          redo: "Aynı şekilde devam et." },
        B: { label: "Ekibe olduğu gibi at", minutes: 1, safe: false,
          what: "Hasta adları ve telefonlar ekip kanalına düştü; kanalda dış tedarikçiler de vardı.",
          why: "Kişisel verinin yetkisiz kişilere ulaşması bir veri ihlalidir. 6698 md. 12 uyarınca veri sorumlusunun bunu en kısa sürede ilgililere ve Kurula bildirmesi gerekebilir.",
          deep: "Kişisel veriyi yetkisiz kişilere açmak, olay çözülse bile ayrı bir olaydır. Kaydı paylaşmadan önce kimin göreceğini ve verinin neden gerektiğini sormak ihlali baştan engeller.",
          redo: "Kaydı paylaşmadan önce kişisel verileri maskele." },
      },
      hints: [
        "Logda adı geçen kişi, bu logu kimlerin okuyacağını biliyor mu?",
        "Ekibin hepsi bu veriyi görmeye yetkili mi? Buna neye göre karar verirsin?",
        "Sorunu çözmek için hastanın adına gerçekten ihtiyacın var mı?",
      ],
      keywords: ["kvkk", "kisisel", "maskele", "log", "yetki", "gizlilik", "veri"],
    },
  ];

  const api = { LEVELS, ROLES, GOALS, START, DECISIONS };
  root.PRIMER = Object.assign(root.PRIMER || {}, api);
  if (typeof module !== "undefined" && module.exports) module.exports = root.PRIMER;
})(typeof globalThis !== "undefined" ? globalThis : self);
