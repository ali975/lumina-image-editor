# Technical / Architecture Risks

## Risk Register

### R1 - Snapshot History Blowup (High)
- Belirti: her committe buyuk state clone.
- Sonuc: RAM artis, action latency, undo/redo yavaslamasi.
- Azaltim: delta-temelli history, buyuk obje clone azaltma.

### R2 - Main-Thread Composite Pressure (High)
- Belirti: canvas compositing + image decode ana threadde.
- Sonuc: interaksiyon jank.
- Azaltim: worker/invalidasyon tabanli kompozit ayrimi.

### R3 - DataURL Agir Piksel Akisi (Medium-High)
- Belirti: tekrarli encode/decode.
- Sonuc: gecikme ve kalite/bellek maliyeti.
- Azaltim: blob/image bitmap/typed buffer tabanli ara format.

### R4 - Daginik Command Surface (Medium)
- Belirti: ayni islev farkli yerlerden farkli davranabiliyor.
- Sonuc: regression riski.
- Azaltim: command registry + tek dispatch protokolu.

### R5 - Format Semantics Mismatch (High)
- Belirti: import/export adlari gercek kapasiteyi asmali ifade ediyor.
- Sonuc: kullanici guven kaybi.
- Azaltim: semantik acikligi, capability matrix, UI guardrails.
