'use strict';

/**
 * Runner Module
 * Chỉ chịu trách nhiệm: chạy 1 lệnh build (spawn child process)
 * Không biết gì về cache, fingerprint, hay report
 * Giữ nguyên logic spawn từ script gốc
 */

const { spawn } = require('child_process');

class NpmScriptRunner {
  run(task) {
    return new Promise((resolve) => {
      const child = spawn(task.command, task.args, {
        stdio: 'inherit',
        shell: true,
        cwd: process.cwd(),
      });

      let errorOutput = '';

      child.on('error', (error) => {
        errorOutput = error.message;
      });

      child.on('close', (code) => {
        if (code === 0) {
          resolve({ success: true, error: null });
        } else {
          resolve({
            success: false,
            error: errorOutput || `Exit code: ${code}`,
          });
        }
      });
    });
  }
}

module.exports = { NpmScriptRunner };
