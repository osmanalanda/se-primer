# Stitch prompt (yapıştırılacak)

Google Stitch'e (stitch.withgoogle.com) mobil uygulama olarak yapıştırın. Her ekran ayrı üretilebilir.

---

Design a mobile app (390x844, portrait, dark theme) called "SE Primer": a short interactive story where a software
engineer makes 3 technical decisions during a hospital appointment-system outage and sees the consequence of each.
Language of all text: Turkish. Style: calm, minimal, high contrast.

Design system: background #0f172a, surface cards #1e293b with 16px radius and 16px padding, text #f1f5f9, muted text #94a3b8,
accent teal #2dd4bf, good #4ade80, warning #fbbf24, danger #f87171. System sans-serif font, body 16px, title 24px bold,
clock 32px bold. 8px spacing grid. Full-width buttons 52px high. Touch targets at least 48px.

Screen 1, "Giriş" (onboarding): title "SE Primer", one-sentence subtitle. Three questions stacked, each with large option buttons:
"Seviyen" (Yeni başladım / Deneyimliyim), "Rolün" (Backend / Frontend / Test), "Hedefin" (Mülakat / İş / Merak).
A primary button "Başla" at the bottom, disabled until all three are chosen.

Screen 2, "Sahne" (decision): top bar with a clock "08:00" and "Karar 1/3". A story card: "08:00, randevu sistemi çöktü.
Nöbetçi sensin. Dün gece yeni sürüm çıktı. 300 hasta bekliyor." Two large option buttons "A) Eski sürüme geri dön" and
"B) Canlıda yama yap". A hint card (teal border) with a Socratic question. A countdown bar variant for experienced players.
At the bottom a tutor box: text input "Tutor'a sor" and a button "İpucu".
Variant after choosing: two cards "Ne oldu" and "Neden oldu" and a button "Devam".

Screen 3, "Son" (ending): a large result title (green variant: "08:25 sistem ayakta, veri güvende"; red variant:
"Sistem ayakta ama KVKK ihlali"), the final clock, a list of the three decisions each with a badge "Güvenli" or "Riskli",
one summary sentence, and a button "Yeniden oyna".
