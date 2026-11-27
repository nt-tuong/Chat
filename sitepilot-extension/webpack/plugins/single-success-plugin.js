// plugins/single-success-plugin.js
class SingleSuccessPlugin {
  constructor(options = {}) {
    this.message = options.message || 'Webpack compiled successfully';
    this.logged = false; // prevent multiple logs in watch mode
  }

  apply(compiler) {
    // The case of MultiCompiler
    if (compiler.compilers) {
      let doneCount = 0;
      const total = compiler.compilers.length;

      compiler.hooks.done.tap('single-success-plugin', (stats) => {
        doneCount++;
        const hasError = stats.stats?.some((s) => s.hasErrors());
        if (doneCount === total && !hasError && !this.logged) {
          this.logged = true;
          console.log(this.message);
        }
      });
    } else {
      // Single compiler
      compiler.hooks.done.tap('single-success-plugin', (stats) => {
        if (!stats.hasErrors() && !this.logged) {
          this.logged = true;
          console.log(this.message);
        }
      });
    }
  }
}

module.exports = SingleSuccessPlugin;
