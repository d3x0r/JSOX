const nodeResolve = require('@rollup/plugin-node-resolve')
const resolve = ("function" === typeof nodeResolve )?nodeResolve:nodeResolve.nodeResolve;
const commonjs = require('@rollup/plugin-commonjs')
const terser = require('@rollup/plugin-terser')
const pkg = require('./package.json')

// Output names are written out here rather than derived from the package fields.
// They used to be computed as pkg.browser.replace(/\.js$/,'.mjs') and
// pkg.browser.replace(/\.js$/,'.min.mjs'), which worked while `browser` ended in
// `.js`.  Once it was changed to `lib/jsox.es6.js.gz` neither pattern matched, so
// both replacements returned the field unchanged and the two bundles -- one
// minified, one not -- were written to that one path, last one winning.  What
// shipped as the browser build was therefore a plain, uncompressed file wearing a
// `.gz` name, which a static server hands over with no Content-Encoding and a
// bundler cannot resolve.
//
// Compression is a separate step (lib-gzip.mjs): the package fields point at the
// plain files, and each `.gz` sits beside its source for a server that knows to
// offer it.

// Only identifiers are mangled, never property names.  The CJS bundle used to
// mangle properties too, with a list of names held back by hand; the list could
// not be right, because a parser's whole protocol is property names -- the ones
// it reads off the documents and objects it is given, and the ones it hands back.
// `registerToJSOX`, `registerFromJSOX`, `registerToFrom` and `updateContext` were
// all renamed off the public object, `__esModule` was renamed out from under
// rollup's own interop helper, and `JSOX.stringify` returned undefined for every
// input.  Mangling identifiers alone costs about 300 compressed bytes.
const publicNames = [ "exports", "JSOX", "version", "stringifier", "DateNS", "toJSOX"
                    , "fromJSOX", "addType", "escape", "begin", "parse", "defineClass"
                    , "reset" ];

module.exports = [
    // ES6 Modules Non-minified (the browser build)
    {
        input: 'lib/index.js',
        output: {
            file: 'lib/jsox.es6.mjs',
            format: 'esm',
        },
        plugins: [
            resolve(),
            commonjs(),
        ],
    },
    // ES6 Modules Minified (the browser build)
    {
        input: 'lib/index.js',
        output: {
            file: 'lib/jsox.es6.min.mjs',
            format: 'esm',
        },
        plugins: [
            resolve(),
            commonjs(),
            terser( ),
        ],
    },
    // ES6 Modules Minified
    {
        input: pkg.module,
        output: {
            file: pkg.module.replace(/\.mjs$/, '.min.mjs'),
				exports : 'named',
            format: 'esm',
        },
        plugins: [
            commonjs(),
            terser(),
        ],
    },
    // ES6 NonModule Minified
    {
        input: pkg.main,
        output: {
            file: pkg.main.replace(/\.js$/, '.min.js'),
            format: 'cjs',
        },
        plugins: [
            commonjs(),
            terser( {toplevel:false,mangle:{reserved :publicNames}} ),
        ],
    },
]
