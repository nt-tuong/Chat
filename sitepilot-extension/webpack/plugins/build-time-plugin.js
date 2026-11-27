const chalk = require('chalk'); // npm install chalk@4

class BuildTimePlugin {
  constructor(options = {}) {
    this.options = {
      showDetails: true,
      showTable: true,
      ...options,
    };

    this.compilations = new Map();
    this.overallStartTime = null;
    this.completedCompilers = 0;
    this.totalCompilers = 0;
  }

  apply(compiler) {
    // Check if this is a multi-compiler
    if (compiler.compilers) {
      this.setupMultiCompiler(compiler);
    } else {
      this.setupSingleCompiler(compiler);
    }
  }

  setupMultiCompiler(multiCompiler) {
    this.totalCompilers = multiCompiler.compilers.length;

    // ✅ Hook vào ĐÚNG thời điểm - khi webpack BẮT ĐẦU
    multiCompiler.hooks.run.tap('BuildTimePlugin', () => {
      this.overallStartTime = Date.now();
      this.completedCompilers = 0;
      this.compilations.clear();
      console.log(chalk.blue.bold('\n⏱️  Build Timer Started\n'));
      console.log(
        chalk.blue(`🔨 Building ${this.totalCompilers} bundles...\n`),
      );
    });

    multiCompiler.hooks.watchRun.tap('BuildTimePlugin', () => {
      this.overallStartTime = Date.now();
      this.completedCompilers = 0;
      this.compilations.clear();
      console.log(chalk.blue.bold('\n⏱️  Rebuild Timer Started\n'));
      console.log(
        chalk.blue(`🔨 Rebuilding ${this.totalCompilers} bundles...\n`),
      );
    });

    // Track từng compiler
    multiCompiler.compilers.forEach((compiler) => {
      const name =
        compiler.options.name || compiler.options.output?.filename || 'Unknown';

      compiler.hooks.compile.tap('BuildTimePlugin', () => {
        this.compilations.set(name, {
          startTime: Date.now(),
          status: 'compiling',
        });
        if (this.options.showDetails) {
          console.log(chalk.gray(`  ⚙️  ${name}...`));
        }
      });

      compiler.hooks.done.tap('BuildTimePlugin', (stats) => {
        const compilation = this.compilations.get(name);
        if (compilation) {
          compilation.endTime = Date.now();
          compilation.duration =
            (compilation.endTime - compilation.startTime) / 1000;
          compilation.hasErrors = stats.hasErrors();
          compilation.hasWarnings = stats.hasWarnings();
          compilation.status = 'done';

          if (this.options.showDetails) {
            this.logCompilerResult(name, compilation);
          }
        }

        this.completedCompilers++;

        // ✅ Check nếu TẤT CẢ compilers đã xong
        if (this.completedCompilers === this.totalCompilers) {
          this.printFinalSummary();
        }
      });
    });
  }

  setupSingleCompiler(compiler) {
    let startTime;
    const name = compiler.options.name || 'Build';

    compiler.hooks.compile.tap('BuildTimePlugin', () => {
      startTime = Date.now();
      console.log(chalk.blue.bold('\n⏱️  Build Timer Started\n'));
      console.log(chalk.blue(`🔨 Building ${name}...\n`));
    });

    compiler.hooks.done.tap('BuildTimePlugin', (stats) => {
      const duration = (Date.now() - startTime) / 1000;
      const hasErrors = stats.hasErrors();
      const hasWarnings = stats.hasWarnings();

      console.log(chalk.blue.bold(`\n⏱️  Build Timer Stopped\n`));

      if (hasErrors) {
        console.log(
          chalk.red.bold(`❌ Build failed in ${duration.toFixed(2)}s\n`),
        );
      } else if (hasWarnings) {
        console.log(
          chalk.yellow.bold(
            `⚠️  Build completed with warnings in ${duration.toFixed(2)}s\n`,
          ),
        );
      } else {
        console.log(
          chalk.green.bold(`✅ Build completed in ${duration.toFixed(2)}s\n`),
        );
      }
    });
  }

  logCompilerResult(name, compilation) {
    const icon = compilation.hasErrors
      ? '❌'
      : compilation.hasWarnings
        ? '⚠️ '
        : '✅';
    const color = compilation.hasErrors
      ? chalk.red
      : compilation.hasWarnings
        ? chalk.yellow
        : chalk.green;

    console.log(
      color(`  ${icon} ${name.padEnd(20)} ${compilation.duration.toFixed(2)}s`),
    );
  }

  printFinalSummary() {
    const totalTime = (Date.now() - this.overallStartTime) / 1000;

    console.log(chalk.blue.bold('\n⏱️  Build Timer Stopped\n'));

    if (this.options.showTable) {
      this.printSummaryTable(totalTime);
    } else {
      console.log(
        chalk.green.bold(
          `✅ All builds completed in ${totalTime.toFixed(2)}s\n`,
        ),
      );
    }
  }

  printSummaryTable(totalTime) {
    console.log(chalk.bold('═'.repeat(70)));
    console.log(
      chalk.bold.cyan(
        '                         BUILD SUMMARY                              ',
      ),
    );
    console.log(chalk.bold('═'.repeat(70)));

    // Sort by duration (slowest first)
    const sorted = Array.from(this.compilations.entries()).sort(
      (a, b) => b[1].duration - a[1].duration,
    );

    // Calculate longest bundle name for padding
    const maxNameLength = Math.max(...sorted.map(([name]) => name.length), 10);

    // Print header
    console.log(
      chalk.gray('  Status    ') +
        chalk.gray('Bundle'.padEnd(maxNameLength + 2)) +
        chalk.gray('Time'.padStart(10)) +
        chalk.gray('  Progress'),
    );
    console.log(chalk.gray('  ' + '─'.repeat(68)));

    // Print each bundle
    sorted.forEach(([name, data]) => {
      const statusText = data.hasErrors
        ? 'FAILED'
        : data.hasWarnings
          ? 'WARN'
          : 'OK';

      const statusColor = data.hasErrors
        ? chalk.red
        : data.hasWarnings
          ? chalk.yellow
          : chalk.green;

      const duration = data.duration.toFixed(2) + 's';
      const bar = this.createProgressBar(data.duration, totalTime, 20);
      const percentage = ((data.duration / totalTime) * 100).toFixed(0) + '%';

      console.log(
        '  ' +
          statusColor(statusText.padEnd(8)) +
          '  ' +
          chalk.white(name.padEnd(maxNameLength)) +
          chalk.cyan(duration.padStart(10)) +
          '  ' +
          bar +
          ' ' +
          chalk.gray(percentage.padStart(4)),
      );
    });

    console.log(chalk.bold('─'.repeat(70)));

    // Calculate statistics
    const allSuccess = Array.from(this.compilations.values()).every(
      (c) => !c.hasErrors && !c.hasWarnings,
    );

    const totalIcon = allSuccess ? '✅' : '⚠️ ';
    const totalColor = allSuccess ? chalk.green.bold : chalk.yellow.bold;

    const avgTime = (
      Array.from(this.compilations.values()).reduce(
        (sum, c) => sum + c.duration,
        0,
      ) / this.compilations.size
    ).toFixed(2);

    const slowest = sorted[0];

    console.log(
      totalColor(`  ${totalIcon} Total Time:    ${totalTime.toFixed(2)}s`),
    );
    console.log(chalk.gray(`     Average Time:  ${avgTime}s`));
    console.log(
      chalk.gray(
        `     Slowest:       ${slowest[0]} (${slowest[1].duration.toFixed(2)}s)`,
      ),
    );
    console.log(chalk.bold('═'.repeat(70)) + '\n');
  }

  createProgressBar(duration, total, width = 20) {
    const percentage = Math.min(duration / total, 1);
    const filled = Math.round(width * percentage);
    const empty = width - filled;

    return chalk.cyan('█'.repeat(filled)) + chalk.gray('░'.repeat(empty));
  }
}

module.exports = BuildTimePlugin;
