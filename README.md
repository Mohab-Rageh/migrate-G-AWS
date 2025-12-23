# Database Migration: Google Cloud SQL → AWS RDS

This project migrates a PostgreSQL database from Google Cloud SQL to AWS RDS.

## Prerequisites

Before running the migration, ensure you have:

1. **PostgreSQL client tools installed** (`pg_dump` and `pg_restore`)
   - **Windows**: Install PostgreSQL from [https://www.postgresql.org/download/windows/](https://www.postgresql.org/download/windows/)
   - Make sure PostgreSQL `bin` directory is in your PATH
   - Verify installation: `pg_dump --version` and `pg_restore --version`

2. **Node.js** (v14 or higher)
   - Verify: `node --version`

3. **Database Access**
   - ✅ **Access to Google Cloud SQL database** (source)
   - ✅ **Access to AWS RDS database** (target)
   - **⚠️ IMPORTANT: Whitelist your IP address** in both databases:
     - **Google Cloud SQL**: Add your public IP to authorized networks in Cloud SQL settings
     - **AWS RDS**: Add your IP to the security group inbound rules (PostgreSQL port 5432)
   - Verify you can connect to both databases using `psql` or a database client

4. **Environment Variables**
   - Create a `.env` file in the project root (see below)

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file in the project root:
   ```env
   GOOGLE_DATABASE_URL=postgresql://user:password@IP_ADDRESS:port/database
   AWS_DATABASE_URL=postgresql://user:password@IP_ADDRESS:port/database
   DUMP_FILE=db.dump
   ```

   **Connection String Format**: `postgresql://username:password@IP_ADDRESS:PORT/database_name`
   
   **Examples**:
   ```env
   # Google Cloud SQL (use the public IP from Cloud SQL instance)
   GOOGLE_DATABASE_URL=postgresql://myuser:mypassword@34.123.45.67:5432/mydb
   
   # AWS RDS (use the RDS endpoint IP or hostname)
   AWS_DATABASE_URL=postgresql://admin:secretpass@mydb.abc123.us-east-1.rds.amazonaws.com:5432/production
   ```

   **⚠️ Before running migration**:
   - Make sure your **public IP address** is whitelisted in both databases
   - Test connection: `psql "postgresql://user:password@IP:port/database" -c "SELECT 1;"`

## Running the Migration

1. **Verify access to both databases** before running:
   ```bash
   # Test Google Cloud SQL connection (replace with your actual connection string)
   psql "postgresql://user:password@GOOGLE_IP:5432/database" -c "SELECT version();"
   
   # Test AWS RDS connection (replace with your actual connection string)
   psql "postgresql://user:password@AWS_IP:5432/database" -c "SELECT version();"
   
   # Or using environment variables (after creating .env file)
   psql $GOOGLE_DATABASE_URL -c "SELECT version();"
   psql $AWS_DATABASE_URL -c "SELECT version();"
   ```
   
   **If connection fails**, check:
   - Your IP address is whitelisted in both databases
   - Firewall/security group rules allow PostgreSQL (port 5432)
   - Connection string uses correct IP address/hostname

2. Run the migration:
   ```bash
   node migrate.js
   ```

## What the Script Does

1. **Dumps** the Google Cloud SQL database to a `.dump` file (using `pg_dump`)
2. **Restores** the dump file into the AWS RDS database (using `pg_restore`)
   - Uses `--clean` to drop existing objects
   - Uses `--no-owner` and `--no-privileges` to avoid permission issues
   - Uses 4 parallel jobs for faster restoration

## Important Notes

- ⚠️ **The migration will DROP existing data** in the AWS database (due to `--clean` flag)
- ⚠️ **Make sure you have backups** before running
- The dump file will be automatically renamed with a timestamp if `db.dump` already exists
- Database dump files (`.dump`) are ignored by git (see `.gitignore`)

## Troubleshooting

- **"Command not found"**: Install PostgreSQL client tools and ensure they're in PATH
- **Connection errors**: 
  - Verify your **public IP address** is whitelisted in both databases
  - Check firewall rules allow PostgreSQL port 5432
  - Verify connection strings use correct IP addresses/hostnames
  - Test with: `psql "postgresql://user:password@IP:port/db" -c "SELECT 1;"`
- **Permission errors**: Ensure your database user has necessary privileges on both databases
- **"Connection timeout"**: Your IP might not be whitelisted - add it to authorized networks/security groups

