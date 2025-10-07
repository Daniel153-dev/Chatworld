const { exec } = require('child_process');
const util = require('util');
const fs = require('fs');
const path = require('path');
const execAsync = util.promisify(exec);

class PsqlWrapper {
  constructor() {
    this.prodConnString = 'postgresql://doadmin:AVNS_cu3LdokVP2Do3_p3fUR@chatworld-do-user-27051606-0.k.db.ondigitalocean.com:25060/defaultdb?sslmode=require';
  }

  async query(sql) {
    const connString = this.prodConnString;

    try {
      let command;
      let tempFile = null;

      // If SQL is too long or contains complex quotes, use a temp file
      if (sql.length > 1000 || sql.includes('"') || sql.includes("'")) {
        tempFile = path.join('/tmp', `query_${Date.now()}_${Math.random().toString(36).substring(2, 11)}.sql`);
        fs.writeFileSync(tempFile, sql);
        command = `psql "${connString}" -A -F "|" -f "${tempFile}"`;
      } else {
        command = `psql "${connString}" -A -F "|" -c "${sql.replace(/"/g, '\\"')}"`;
      }

      const { stdout, stderr } = await execAsync(command, { maxBuffer: 1024 * 1024 });

      // Clean up temp file
      if (tempFile && fs.existsSync(tempFile)) {
        fs.unlinkSync(tempFile);
      }

      if (stderr && !stderr.includes('NOTE:')) {
        throw new Error(stderr);
      }

      // Parse the result with column names
      const lines = stdout.trim().split('\n')
        .filter(line => line.trim())
        .filter(line => !line.match(/^\(\d+ rows?\)$/)); // Filtrer les lignes comme "(1 row)" ou "(5 rows)"

      if (lines.length === 0) {
        return { rows: [] };
      }

      // First line contains column names
      const columnNames = lines[0].split('|').map(col => col.trim());

      // Remaining lines contain data (skip first line which is headers)
      const rows = lines.slice(1).map(line => {
        const values = line.split('|').map(col => col.trim());
        const row = {};
        columnNames.forEach((colName, idx) => {
          row[colName] = values[idx] === '' ? null : values[idx];
        });
        return row;
      });

      return { rows, rowCount: rows.length };
    } catch (error) {
      throw new Error(`Database query failed: ${error.message}`);
    }
  }

  async connect() {
    // Test connection
    await this.query('SELECT 1');
    return true;
  }

  async end() {
    // Nothing to do for psql wrapper
    return true;
  }
}

module.exports = PsqlWrapper;