// Pre-compress the bundles rollup just wrote.
//
// A `.gz` is only ever a sibling of a real file here: `lib/jsox.min.js.gz` sits
// beside `lib/jsox.min.js`, and nothing in the package points at the compressed
// copy.  That is the arrangement a static server understands -- it serves the
// plain file, or, if it knows the trick, the `.gz` with `Content-Encoding: gzip`
// and the content type taken from the name with that suffix removed.  A package
// field naming a `.js.gz` directly cannot work: a bundler resolving it reads
// compressed bytes as source, and a plain file server sends them with no
// Content-Encoding at all, so the browser sees gibberish.
//
// These used to be written by rollup-plugin-gzip, which stopped producing them;
// the stale `.gz` files then shipped for several versions, describing whatever
// the library was when the plugin last worked.  Doing it here keeps them in step
// with the build that just ran.
//
//   node lib-gzip.mjs           compress the list below
//   node lib-gzip.mjs --check   exit 1 if any .gz is missing or out of date

import FS from "fs";
import ZLIB from "zlib";

const targets = [
	"lib/jsox.es6.mjs",
	"lib/jsox.es6.min.mjs",
	"lib/jsox.min.js",
	"lib/jsox.min.mjs",
];

// level 9 and no timestamp, so the same input always gives the same bytes and a
// rebuild that changed nothing does not show up as a diff.
const squeeze = buf => ZLIB.gzipSync( buf, { level:9, mtime:0 } );

let stale = 0;
for( const file of targets ) {
	if( !FS.existsSync( file ) ) {
		console.error( `${file} is missing -- run the build first.` );
		process.exitCode = 1;
		continue;
	}
	const out = file + ".gz";
	const want = squeeze( FS.readFileSync( file ) );

	if( process.argv.includes( "--check" ) ) {
		const cur = FS.existsSync( out ) ? FS.readFileSync( out ) : null;
		if( cur && cur.equals( want ) ) continue;
		console.error( `${out} is ${cur ? "STALE" : "missing"} -- run: node lib-gzip.mjs` );
		stale++;
		continue;
	}

	FS.writeFileSync( out, want );
	console.log( `wrote ${out} (${FS.statSync( file ).size} -> ${want.length} bytes)` );
}

if( process.argv.includes( "--check" ) ) {
	if( stale ) process.exit( 1 );
	console.log( "every .gz is up to date." );
}
