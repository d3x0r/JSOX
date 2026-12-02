'use strict';
const { expect } = require( 'chai' );
const FS = require( 'fs' );
const ZLIB = require( 'zlib' );
const PATH = require( 'path' );

const root = PATH.join( __dirname, '..' );
const pkg = JSON.parse( FS.readFileSync( PATH.join( root, 'package.json' ), 'utf8' ) );
const at = file => PATH.join( root, file );

// What shipped for several versions: `browser` named lib/jsox.es6.js.gz, the
// rollup config derived two output names from that field with /\.js$/ patterns
// that no longer matched it, so the minified and non-minified browser bundles
// were both written to that one path; what came out was a plain uncompressed
// file with a .gz name, which no bundler resolves and no static server serves
// correctly.  Meanwhile the two genuinely gzipped files were left behind by a
// plugin that had stopped running, so they described an older library, and
// require('lib/jsox.min.js') returned {} because a `var exports` declaration in
// the CJS source stopped rollup rewiring the module's exports.
describe( 'Added in 1.2.131 - what the package points at is there and usable', function () {
	it( 'ships every file it lists', function () {
		for( const file of pkg.files )
			expect( FS.existsSync( at( file ) ), file + ' is listed in package.json files' )
				.to.equal( true );
	} );

	it( 'names a real file in every entry point', function () {
		const entries = [ pkg.main, pkg.module, pkg.browser, pkg.bin ];
		for( const cond of Object.values( pkg.exports ) )
			for( const target of Object.values( cond ) ) entries.push( target );
		for( const entry of entries ) {
			expect( entry, 'an entry point is missing' ).to.be.a( 'string' );
			expect( FS.existsSync( at( entry ) ), entry + ' is named as an entry point' )
				.to.equal( true );
		}
	} );

	it( 'never names a .gz as an entry point', function () {
		// a bundler resolving one reads compressed bytes as source, and a plain
		// file server sends them with no Content-Encoding
		const entries = [ pkg.main, pkg.module, pkg.browser, pkg.bin ];
		for( const cond of Object.values( pkg.exports ) )
			for( const target of Object.values( cond ) ) entries.push( target );
		for( const entry of entries )
			expect( entry.endsWith( '.gz' ), entry + ' is an entry point' ).to.equal( false );
	} );

	it( 'has a real gzip stream in every .gz, holding exactly its sibling', function () {
		const gzs = FS.readdirSync( at( 'lib' ) ).filter( f => f.endsWith( '.gz' ) );
		expect( gzs.length, 'there are compressed bundles to check' ).to.be.above( 0 );
		for( const gz of gzs ) {
			const bytes = FS.readFileSync( at( 'lib/' + gz ) );
			expect( bytes[0], gz + ' starts with the gzip magic' ).to.equal( 0x1f );
			expect( bytes[1], gz + ' starts with the gzip magic' ).to.equal( 0x8b );
			const sibling = at( 'lib/' + gz.slice( 0, -3 ) );
			expect( FS.existsSync( sibling ), gz + ' sits beside the file it compresses' )
				.to.equal( true );
			expect( ZLIB.gunzipSync( bytes ).equals( FS.readFileSync( sibling ) ),
				gz + ' is in step with ' + gz.slice( 0, -3 ) ).to.equal( true );
		}
	} );
} );

describe( 'Added in 1.2.131 - the minified CJS bundle is the library', function () {
	const plain = require( '../lib/jsox.js' );
	const min = require( '../lib/jsox.min.js' );

	it( 'exports something at all', function () {
		expect( Object.keys( min ).length ).to.be.above( 0 );
	} );

	it( 'exports the same names as the unminified build', function () {
		// property mangling used to rename registerToJSOX, registerFromJSOX,
		// registerToFrom and updateContext off the public object
		expect( Object.keys( min ).sort() ).to.deep.equal( Object.keys( plain ).sort() );
	} );

	it( 'reports the same version', function () {
		expect( min.version ).to.equal( plain.version );
		expect( min.version ).to.equal( pkg.version );
	} );

	it( 'parses and stringifies', function () {
		// JSOX.stringify returned undefined for every input while properties
		// were mangled: the stringifier's own method had been renamed
		expect( min.parse( '{a:1,true:2}' ) ).to.deep.equal( { a:1, true:2 } );
		expect( min.stringify( { a:[ 1, 2 ] } ) ).to.equal( plain.stringify( { a:[ 1, 2 ] } ) );
		expect( min.parse( min.stringify( { a:[ 1, 2 ], b:'x' } ) ) )
			.to.deep.equal( { a:[ 1, 2 ], b:'x' } );
	} );

	it( 'still reads what the unminified build writes, and the other way about', function () {
		const value = { a:1, b:[ 1, 2, 3 ], c:'two', d:-5n, e:new Map( [ [ 'k', 1 ] ] ) };
		expect( min.parse( plain.stringify( value ) ) ).to.deep.equal( value );
		expect( plain.parse( min.stringify( value ) ) ).to.deep.equal( value );
	} );
} );
