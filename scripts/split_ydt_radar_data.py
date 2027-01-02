"""
Prodil ÖSYM Kelime Radarı Veri Bölücü (Adım 1)
---------------------------------------------
data/ydt_radar_data.js dosyasını bozmadan iki parçaya ayırır:
1. data/ydt_radar_free.js     -> Herkese açık ilk 300 B2+ kelime (P1-P3) + önizleme
2. data/ydt_radar_premium.json -> Sadece yetkili öğrencilerin Supabase'den indireceği kalan veriler
"""

import json
import os
import re

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_PATH = os.path.join(BASE_DIR, "data", "ydt_radar_data.js")
FREE_OUT = os.path.join(BASE_DIR, "data", "ydt_radar_free.js")
PREM_OUT = os.path.join(BASE_DIR, "data", "ydt_radar_premium.json")

FREE_WORD_LIMIT = 300   # Varsayılan B2+ görünümde tam 3 paket (P1, P2, P3)
FREE_LIST_LIMIT = 15    # mw, conj, prep, pv için ücretsiz önizleme adedi


def main():
    with open(SRC_PATH, "r", encoding="utf-8") as f:
        raw = f.read().strip()

    m = re.match(r"^window\.YDT_RADAR\s*=\s*(.*?);?\s*$", raw, re.S)
    if not m:
        raise ValueError("ydt_radar_data.js beklenen formatta değil (window.YDT_RADAR = ...)")

    data = json.loads(m.group(1))
    all_words = data["words"]

    # Varsayılan paket sıralamasına göre (b2s: !sw && b2, s desc, t desc, l asc) ilk 300 kelimeyi seç
    b2_candidates = [w for w in all_words if not w.get("sw") and w.get("b2") and (w.get("s") or 0) > 0]
    b2_candidates.sort(key=lambda w: (-(w.get("s") or 0), -(w.get("t") or 0), w.get("l", "")))

    free_lemmas = {w["l"] for w in b2_candidates[:FREE_WORD_LIMIT]}

    free_words = [w for w in all_words if w["l"] in free_lemmas]
    prem_words = [w for w in all_words if w["l"] not in free_lemmas]

    # Her (mode, pos) kombinasyonu için gerçek toplam paket sayısını hesapla (kilitli paketleri göstermek için)
    pack_modes = ["q4", "b2s", "s", "t", "o", "c"]
    pack_pos = ["all", "Fiil", "Isim", "Sifat", "Zarf", "Baglac / Edat"]
    total_pack_counts = {}
    for mode in pack_modes:
        sort_key = "s" if mode in ("q4", "b2s") else mode
        chunk_size = 50 if mode == "q4" else 100
        for pos in pack_pos:
            cnt = sum(
                1 for w in all_words
                if not w.get("sw")
                and (pos == "all" or w.get("p") == pos)
                and (mode != "q4" or w.get("q4"))
                and (mode != "b2s" or w.get("b2"))
                and (w.get(sort_key) or 0) > 0
            )
            total_pack_counts[f"{mode}:{pos}"] = max(1, (cnt + chunk_size - 1) // chunk_size) if cnt > 0 else 0

    free_payload = {
        "title": data["title"],
        "years": data["years"],
        "exams": data["exams"],
        "scoring": data["scoring"],
        "isFreePreview": True,
        "freeLimit": FREE_WORD_LIMIT,
        "totalPackCounts": total_pack_counts,
        "totalCounts": {
            "words": len(all_words),
            "mw": len(data.get("mw", [])),
            "conj": len(data.get("conj", [])),
            "prep": len(data.get("prep", [])),
            "pv": len(data.get("pv", [])),
        },
        "words": free_words,
        "mw": data.get("mw", [])[:FREE_LIST_LIMIT],
        "conj": data.get("conj", [])[:FREE_LIST_LIMIT],
        "prep": data.get("prep", [])[:FREE_LIST_LIMIT],
        "pv": data.get("pv", [])[:FREE_LIST_LIMIT],
        "miniTest": data.get("miniTest", []),
    }

    prem_payload = {
        "version": 1,
        "words": prem_words,
        "mw": data.get("mw", [])[FREE_LIST_LIMIT:],
        "conj": data.get("conj", [])[FREE_LIST_LIMIT:],
        "prep": data.get("prep", [])[FREE_LIST_LIMIT:],
        "pv": data.get("pv", [])[FREE_LIST_LIMIT:],
    }

    with open(FREE_OUT, "w", encoding="utf-8") as f:
        f.write("window.YDT_RADAR = ")
        json.dump(free_payload, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")

    with open(PREM_OUT, "w", encoding="utf-8") as f:
        json.dump(prem_payload, f, ensure_ascii=False, separators=(",", ":"))

    free_kb = os.path.getsize(FREE_OUT) / 1024
    prem_kb = os.path.getsize(PREM_OUT) / 1024

    print(f"Tamamlandi!")
    print(f"  Ucretsiz havuz : {len(free_words)} kelime -> {FREE_OUT} ({free_kb:.1f} KB)")
    print(f"  Kilitli havuz  : {len(prem_words)} kelime -> {PREM_OUT} ({prem_kb:.1f} KB)")
    print(f"  Toplam kontrol : {len(free_words) + len(prem_words)} == {len(all_words)}")


if __name__ == "__main__":
    main()
