# PostgreSQL Infrastructure Runbook
**System:** ByteHubble PostgreSQL 17 on AWS EC2  
**Maintained by:** DBA Team  
**Last Updated:** 2024-01-01

---

## 1. Checking PostgreSQL Service Status

### Via systemctl (EC2 instance)
```bash
# Check if PostgreSQL is running
sudo systemctl status postgresql-17

# Start PostgreSQL
sudo systemctl start postgresql-17

# Restart PostgreSQL gracefully
sudo systemctl reload postgresql-17
```

### Via psql
```sql
-- Check database connectivity
SELECT version();

-- Check running backends
SELECT pid, usename, application_name, state, query
FROM pg_stat_activity
WHERE state != 'idle'
ORDER BY query_start DESC;

-- Check database size
SELECT pg_database.datname,
       pg_size_pretty(pg_database_size(pg_database.datname)) AS size
FROM pg_database
ORDER BY pg_database_size(pg_database.datname) DESC;
```

---

## 2. pgBackRest Backup Operations

### Manual Full Backup
```bash
# Run a full backup (takes time, ensures complete point-in-time recovery)
sudo -u postgres pgbackrest --stanza=appdb --type=full backup

# Run an incremental backup (faster, backs up only changes since last backup)
sudo -u postgres pgbackrest --stanza=appdb --type=incr backup

# Run a differential backup
sudo -u postgres pgbackrest --stanza=appdb --type=diff backup
```

### Check Backup Status
```bash
# List all backups with details
sudo -u postgres pgbackrest --stanza=appdb info

# Verify backup integrity
sudo -u postgres pgbackrest --stanza=appdb check

# List WAL segments in the repository
sudo -u postgres pgbackrest --stanza=appdb ls
```

### pgBackRest Configuration Reference
Location: `/etc/pgbackrest/pgbackrest.conf`
```ini
[global]
repo1-path=/var/lib/pgbackrest
repo1-retention-full=2
repo1-retention-diff=7
start-fast=y
log-level-console=info
log-level-file=detail

[appdb]
pg1-path=/var/lib/pgsql/17/data
pg1-user=postgres
```

---

## 3. Prometheus Monitoring Alerts

### Critical Alerts to Monitor

| Alert | Severity | Threshold | Action |
|-------|----------|-----------|--------|
| PostgreSQL Down | Critical | Service unavailable | Restart service, check logs |
| High Connection Count | Warning | > 80% of max_connections | Investigate connection pooling |
| Replication Lag | Warning | > 30 seconds | Check standby, network |
| Disk Space Low | Critical | < 10% free | Archive WAL, expand volume |
| Long Running Query | Warning | > 5 minutes | EXPLAIN ANALYZE, check locks |
| Dead Tuples High | Warning | > 10% | Run VACUUM ANALYZE |

### Useful PromQL Queries
```promql
# PostgreSQL connection utilization
pg_stat_database_numbackends / pg_settings_max_connections * 100

# Database transaction rate
rate(pg_stat_database_xact_commit[5m]) + rate(pg_stat_database_xact_rollback[5m])

# Replication lag in seconds
pg_replication_lag

# Cache hit ratio (should be > 99%)
pg_stat_database_blks_hit / (pg_stat_database_blks_hit + pg_stat_database_blks_read) * 100

# Table bloat estimate
pg_stat_user_tables_n_dead_tup / pg_stat_user_tables_n_live_tup * 100
```

---

## 4. Common PostgreSQL Performance Queries

### Top 5 Slowest Queries (requires pg_stat_statements)
```sql
SELECT
  query,
  calls,
  round(total_exec_time::numeric, 2) AS total_ms,
  round(mean_exec_time::numeric, 2) AS avg_ms,
  rows
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 5;
```

### Table Sizes
```sql
SELECT
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS total_size,
  pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) AS table_size,
  pg_size_pretty(pg_indexes_size(schemaname||'.'||tablename)) AS index_size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
LIMIT 20;
```

### Check Locks and Blocking Queries
```sql
SELECT
  blocked.pid AS blocked_pid,
  blocked.usename AS blocked_user,
  blocking.pid AS blocking_pid,
  blocking.usename AS blocking_user,
  blocked.query AS blocked_query,
  blocking.query AS blocking_query
FROM pg_stat_activity blocked
JOIN pg_stat_activity blocking
  ON blocking.pid = ANY(pg_blocking_pids(blocked.pid))
WHERE cardinality(pg_blocking_pids(blocked.pid)) > 0;
```

### Index Usage Statistics
```sql
SELECT
  schemaname,
  tablename,
  indexname,
  idx_scan AS index_scans,
  idx_tup_read AS tuples_read,
  pg_size_pretty(pg_relation_size(indexname::regclass)) AS index_size
FROM pg_stat_user_indexes
ORDER BY idx_scan ASC
LIMIT 20;
```

### Unused Indexes (candidates for removal)
```sql
SELECT
  schemaname || '.' || tablename AS table,
  indexname,
  pg_size_pretty(pg_relation_size(indexname::regclass)) AS size,
  idx_scan AS scans
FROM pg_stat_user_indexes
WHERE idx_scan = 0
  AND indexname NOT LIKE 'pg_%'
ORDER BY pg_relation_size(indexname::regclass) DESC;
```

### Dead Tuples (VACUUM candidates)
```sql
SELECT
  schemaname,
  relname AS tablename,
  n_dead_tup AS dead_tuples,
  n_live_tup AS live_tuples,
  round(n_dead_tup * 100.0 / NULLIF(n_live_tup + n_dead_tup, 0), 2) AS dead_pct,
  last_vacuum,
  last_autovacuum
FROM pg_stat_user_tables
WHERE n_dead_tup > 0
ORDER BY n_dead_tup DESC
LIMIT 20;
```

---

## 5. Terraform Deployment Steps (ByteHubble Guide)

### Architecture Overview
```
AWS Region: us-east-1
├── VPC (10.0.0.0/16)
│   ├── Public Subnet (10.0.1.0/24) — Bastion, NAT
│   └── Private Subnet (10.0.2.0/24) — PostgreSQL EC2
├── EC2 Instance (r6g.xlarge) — PostgreSQL 17 Primary
├── EBS Volume (500GB gp3, 3000 IOPS) — PostgreSQL data
├── S3 Bucket — pgBackRest repository
├── CloudWatch — Logs and metrics
└── IAM Role — EC2 to S3 access
```

### Deployment Commands
```bash
# 1. Initialise Terraform
cd infrastructure/
terraform init

# 2. Plan the deployment (review before applying)
terraform plan -out=tfplan

# 3. Apply (creates all resources)
terraform apply tfplan

# 4. Retrieve outputs
terraform output postgresql_endpoint
terraform output ec2_instance_id

# 5. Destroy (cleanup)
terraform destroy  # CAUTION: deletes everything
```

### Important Terraform Variables
```hcl
# terraform.tfvars
region              = "us-east-1"
instance_type       = "r6g.xlarge"
db_name             = "appdb"
db_user             = "appuser"
ebs_volume_size_gb  = 500
pgbackrest_s3_bucket = "bytehubble-pgbackrest-prod"
```

---

## 6. Emergency Procedures

### Database Recovery from pgBackRest
```bash
# Stop PostgreSQL
sudo systemctl stop postgresql-17

# Restore from latest backup
sudo -u postgres pgbackrest --stanza=appdb restore

# Or restore to a specific point in time
sudo -u postgres pgbackrest --stanza=appdb \
  --target-action=promote \
  --target="2024-01-15 14:30:00" \
  restore

# Start PostgreSQL
sudo systemctl start postgresql-17
```

### High CPU / Memory Investigation
```bash
# Check OS process list
ps aux --sort=-%cpu | head -20

# Check PostgreSQL process details
ps aux | grep postgres

# Check disk I/O
iostat -x 5

# Check memory usage
free -h
```
