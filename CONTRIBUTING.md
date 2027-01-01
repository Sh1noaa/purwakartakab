# Panduan Kontribusi

## Alur Kerja Branch & PR
1. Buka Issue terlebih dahulu atau pilih Issue yang tersedia.
2. Buat branch baru dari `main` dengan prefix: `feat/`, `fix/`, `docs/`, `test/`, atau `ci/`.
3. Gunakan format **Conventional Commits** (`feat(scope): ...`, `fix(scope): ...`).
4. Pastikan test dan build lulus sebelum membuka Pull Request:
   ```bash
   cd server && npm test
   cd ../client && npm run build
   ```
5. Tautkan Issue terkait (`Closes #<nomor>`) dan tinjau diff pada tab *Files changed* sebelum merge.

## Aturan Keamanan
- Jangan pernah commit `.env`, `server/.env`, kredensial database, token API, atau arsip `.sql.gz`.
