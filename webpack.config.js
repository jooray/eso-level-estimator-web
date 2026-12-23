const path = require('path');
const webpack = require('webpack');
const { version } = require('./package.json');

// The page compares dist/version.json with the version it was built as, and
// reloads when a newer one was deployed.
class VersionFile {
  apply(compiler) {
    compiler.hooks.thisCompilation.tap('VersionFile', (compilation) => {
      compilation.hooks.processAssets.tap('VersionFile', () => {
        compilation.emitAsset('version.json', new webpack.sources.RawSource(JSON.stringify({ version })));
      });
    });
  }
}

module.exports = {
  mode: 'production',
  entry: './src/index.js',
  output: {
    filename: 'bundle.js',
    path: path.resolve(__dirname, 'dist'),
  },
  plugins: [new webpack.DefinePlugin({ VERSION: JSON.stringify(version) }), new VersionFile()],
  module: {
    rules: [
      {
        test: /\.js$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: [['@babel/preset-env', { targets: 'defaults' }]]
          }
        }
      }
    ]
  }
};
