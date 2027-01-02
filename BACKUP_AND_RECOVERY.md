# BACKUP_AND_RECOVERY.md — Backup, Disaster Recovery & Rollback Plan

## 1. Critical Data Assets
1. **PocketBase (`pb_data/`):** SQLite database (`data.db` + WAL `-wal`/`-shm` files) + uploaded media files.
2. **Persistent App Data (`DATA_DIR`):** `cms-state.json`, `fan-members.json`, `site-analytics.json`, `giveaways.json`, `uploads/`.
3. **GiveAway Binaries (`DATA_DIR/giveaways/`):** Large downloadable files (~495 MB total across `DICECalendarJournal2027/` and `2026DICEis10/`). **Never delete or overwrite during deploys.**
4. **Optional Hostinger MySQL (`DATABASE_URL`):** Only applicable once `MYSQL_ENABLED=true`.

## 2. Backup Procedures
- **PocketBase (WAL-Consistent):** Use PocketBase's built-in Admin UI backup (`Settings → Backups`) or `sqlite3 data.db ".backup '/backups/pb-YYYYMMDD.db'"`. **Never** copy an active SQLite file with plain `cp` while writes are running without SQLite `.backup` or stopping PocketBase briefly.
- **`DATA_DIR` & GiveAway Files:** Run incremental sync/archive (`rsync -a --backup` or dated tarball) to a directory **outside** the deploy target (and ideally encrypted off-host).
- **Optional MySQL:** Schedule `mysqldump --single-transaction --routines --triggers --databases <DB_NAME> | gzip > backup-YYYYMMDD.sql.gz` and encrypt at rest.

## 3. Suggested Targets & Retention
- **Retention:** Daily backups for 14 days, weekly snapshots for 8 weeks (do not delete old backups without explicit approval).
- **Estimated RPO / RTO (Manual Hostinger Plan):** RPO ~24h (daily backup schedule); RTO ~15–60 min depending on ~500 MB GiveAway file restore speed.

## 4. Restore & Rollback Procedure
1. **Application Rollback:** Redeploy the previous Git commit / `server.bundle.mjs` + `dist/` build without touching `DATA_DIR` or `pb_data/`.
2. **Disable Optional MySQL Immediately (Zero-Data-Loss Flag Rollback):** Set `MYSQL_ENABLED=false` and restart Node.js — all traffic immediately falls back to PocketBase + `DATA_DIR` stores.
3. **Test Restores Separately:** Always verify backup restoration on an isolated staging directory/database before relying on it for production.
