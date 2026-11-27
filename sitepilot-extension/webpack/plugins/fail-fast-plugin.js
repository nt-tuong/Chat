// plugins/fail-fast-plugin.js
class FailFastPlugin {
  apply(compiler) {
    const fail = (err) => {
      console.error('Build failed:', err.message);
      process.exit(1);
    };

    if (compiler.compilers) {
      compiler.compilers.forEach((c) =>
        c.hooks.failed.tap('FailFastPlugin', fail)
      );
    } else {
      compiler.hooks.failed.tap('FailFastPlugin', fail);
    }
  }
}

module.exports = FailFastPlugin;
